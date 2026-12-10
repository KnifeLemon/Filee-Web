// The blog ("Blogs & News"), rendered by the Worker from the D1 database filee-blog (binding BLOG_DB) at request time,
// inside the site's own frame (the per-language shells the build writes, src/blog-shell.mjs). The private admin app
// (KnifeLemon/Filee-Admin) owns the schema and writes the posts; this side only reads them and adds to blog_stats.
//
// Routes (src/blog-paths.mjs): the list, a post, its Markdown copy, the Markdown index, the RSS feed per language, the
// sitemap and llms.txt of every language, and the reading beacon. Pages are cached at the edge for a minute
// (s-maxage 60, stale-while-revalidate 600), so a post scheduled for 10:00 shows up by 10:01 by itself.
//
// Visibility: status 'published', visible 1 and publish_at in the past. Anything else is the site's 404 page.
// Languages: a post's text is the page's language, else English, else the post's source language (see SHOWN). Lists and
// pages show such a fallback with its language marked (lang/dir, a badge, a notice); a fallback page is noindex, its
// canonical is the shown language's page and its hreflang lists real translations only. The feeds, the sitemap and
// llms.txt list real translations only. Missing tables (a database before its first migration) or no binding at all
// (local preview) give an empty blog; a failing database gives a 503 page, never a cached 404 ("couldn't fetch" is not
// "doesn't exist").
//
// Counting (daily aggregates in blog_stats, no IP, no cookie, no user agent stored): people through the page's beacon
// (src/blog.js: view, read with the visible time, click), bots on the HTML or Markdown request of a post (they don't run
// scripts), Markdown reads of people as views with target 'md'. Each Worker instance counts at most LIMIT events per
// post and kind per minute, like the presets' download counter.

import { SECURITY_HEADERS, SHELLS, TEXTS, ICONS } from './generated/blog-shells.mjs';
import { LANGUAGES } from '../src/languages.mjs';
import { BEACON_PATH, blogPaths, parseBlogPath } from '../src/blog-paths.mjs';
import { classifyAgent, cleanHost, deviceOf, fromAi } from './blog-agents.mjs';
import { frontMatter, toMarkdown } from './blog-markdown.mjs';
import { MEDIA_ORIGIN, plainText, sanitize } from './blog-sanitize.mjs';

const SITE = 'https://filee.sh';
const PAGE_SIZE = 12;
const FEED_SIZE = 20;
/** At most this many events per post and kind per minute in one Worker instance. */
export const LIMIT = 60;
const LANGUAGE = Object.fromEntries(LANGUAGES.map(l => [l.lang, l]));
const ORGANIZATION = { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'Filee', url: `${SITE}/`, logo: `${SITE}/icon-512.png` };
const CACHE_CONTROL = 'public, max-age=60, s-maxage=60, stale-while-revalidate=600';
const PUBLIC = "p.status = 'published' AND p.visible = 1 AND p.publish_at IS NOT NULL AND julianday(p.publish_at) <= julianday(?1)";

/* ───────── Small helpers ───────── */

const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const xml = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
/** A text of i18n/<lang>.json (blog) with its {placeholders} filled. */
const fillText = (template, values = {}) => String(template).replace(/\{(\w+)\}/g, (whole, key) => (key in values ? values[key] : whole));
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');
export const mediaUrl = key => `${MEDIA_ORIGIN}/${String(key).split('/').map(encodeURIComponent).join('/')}`;
const iso = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};
const later = (a, b) => ((iso(a) ?? '') > (iso(b) ?? '') ? a : b);
const formatDate = (value, t) => {
  try { return new Intl.DateTimeFormat(t.htmlLang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(value)); } catch { return String(value).slice(0, 10); }
};
const formatNumber = (n, t) => new Intl.NumberFormat(t.htmlLang).format(n);
function formatSize(bytes, t) {
  const [value, unit] = bytes >= 1_000_000 ? [bytes / 1_000_000, 'megabyte'] : [Math.max(bytes, 1) / 1000, 'kilobyte'];
  try { return new Intl.NumberFormat(t.htmlLang, { style: 'unit', unit, unitDisplay: 'short', maximumFractionDigits: 1 }).format(value); } catch { return `${value.toFixed(1)} ${unit === 'megabyte' ? 'MB' : 'kB'}`; }
}
const hostOf = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
const truncate = (text, max) => ([...text].length > max ? `${[...text].slice(0, max - 1).join('').trimEnd()}…` : text);

/** Whether an Accept header prefers text/markdown to text/html (equal weights: HTML). */
export function prefersMarkdown(accept) {
  const weights = {};
  for (const part of String(accept ?? '').split(',')) {
    const [type, ...params] = part.trim().toLowerCase().split(';');
    const q = Number(params.map(p => p.trim()).find(p => p.startsWith('q='))?.slice(2) ?? 1);
    weights[type.trim()] = Number.isFinite(q) ? q : 0;
  }
  const md = weights['text/markdown'] ?? weights['text/x-markdown'] ?? 0;
  const html = weights['text/html'] ?? weights['text/*'] ?? weights['*/*'] ?? 0;
  return md > 0 && md > html;
}

/** Events counted in this instance: key → { minute, n }. */
const recent = new Map();
/** Whether one more event of this key may be counted (at most LIMIT per minute in this instance). */
export function allow(key, now = Date.now(), seen = recent) {
  const minute = Math.floor(now / 60_000);
  if (seen.size > 5_000) for (const [k, value] of seen) if (value.minute !== minute) seen.delete(k);
  const entry = seen.get(key);
  if (!entry || entry.minute !== minute) { seen.set(key, { minute, n: 1 }); return true; }
  if (entry.n >= LIMIT) return false;
  entry.n++;
  return true;
}

/* ───────── Database ───────── */

const missingTable = error => /no such table/i.test(String(error?.message ?? error));

/** Rows of a query; none when there is no database or its tables don't exist yet. */
async function rows(db, sql, params = []) {
  if (!db) return [];
  try {
    return (await db.prepare(sql).bind(...params).all()).results ?? [];
  } catch (error) {
    if (missingTable(error)) return [];
    throw error;
  }
}

/** Categories by id, each with its name in the page's language (else English, else any, else its slug). */
async function categories(db, lang) {
  const byId = new Map();
  for (const r of await rows(db, 'SELECT c.id, c.slug, c.sort, ci.lang, ci.name FROM categories c LEFT JOIN category_i18n ci ON ci.category_id = c.id')) {
    const c = byId.get(r.id) ?? { id: r.id, slug: r.slug, sort: r.sort ?? 0, names: {} };
    if (r.lang && r.name) c.names[r.lang] = r.name;
    byId.set(r.id, c);
  }
  for (const c of byId.values()) {
    const nameLang = c.names[lang] ? lang : c.names.en ? 'en' : Object.keys(c.names)[0];
    c.name = nameLang ? c.names[nameLang] : c.slug;
    c.nameLang = nameLang && nameLang !== lang ? nameLang : null;
  }
  return byId;
}

/** The language a post is shown in on pages of language ?2: that one, else English, else the post's source language. */
const SHOWN = `(SELECT x.lang FROM post_i18n x WHERE x.post_id = p.id AND x.lang IN (?2, 'en', p.source_lang)
  ORDER BY CASE x.lang WHEN ?2 THEN 0 WHEN 'en' THEN 1 ELSE 2 END LIMIT 1)`;
const CARD = `p.id, p.slug, p.category_id, p.publish_at, p.updated_at AS post_updated, i.updated_at AS text_updated, i.lang AS text_lang,
  i.title, i.summary, i.reading_minutes, m.r2_key AS cover_key, m.width AS cover_w, m.height AS cover_h`;
/** Every public post, each in the language it is shown in (lists, neighbours, the Markdown index). */
const CARD_FROM = `posts p JOIN post_i18n i ON i.post_id = p.id AND i.lang = ${SHOWN} LEFT JOIN media m ON m.id = p.cover_media_id`;
/** Only the posts translated to ?2 (the feeds). */
const TRANSLATED_FROM = 'posts p JOIN post_i18n i ON i.post_id = p.id AND i.lang = ?2 LEFT JOIN media m ON m.id = p.cover_media_id';
const NEWEST = 'ORDER BY julianday(p.publish_at) DESC, p.id DESC';

/* ───────── Responses ───────── */

const textResponse = (body, type, status = 200, extra = {}) => new Response(body, {
  status, headers: { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': status === 200 ? CACHE_CONTROL : 'no-store', ...extra },
});
const htmlResponse = (body, status = 200, extra = {}) => new Response(body, {
  status, headers: { 'Content-Type': 'text/html; charset=utf-8', ...SECURITY_HEADERS, 'Cache-Control': status === 200 ? CACHE_CONTROL : 'no-store', ...extra },
});
const redirect = (location, status = 301) => new Response(null, { status, headers: { Location: location, 'Cache-Control': 'public, max-age=300' } });

/** The site's 404 page (dist/404.html, through the static assets), with status 404. */
async function notFound(env, url) {
  if (env.ASSETS) {
    const page = await env.ASSETS.fetch(new Request(new URL('/__blog-not-found__/', url)));
    return new Response(page.body, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', ...SECURITY_HEADERS, 'Cache-Control': 'no-store' } });
  }
  return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

/** A shell filled in: values are HTML already escaped; @@ALT_<lang>@@ from alternates. One pass, so text can't inject. */
function fillShell(lang, values, alternates) {
  return SHELLS[lang].replace(/@@([A-Za-z_-]+)@@/g, (whole, key) => {
    if (key.startsWith('ALT_')) return esc(alternates[key.slice(4)] ?? blogPaths.list(LANGUAGE[key.slice(4)] ?? LANGUAGE.en));
    return values[key] ?? '';
  });
}

function page(t, { title, description, main, head = '', hreflang, alternates, canonical, image, imageAlt, ogType = 'website' }) {
  return fillShell(t.lang, {
    TITLE: esc(title), DESCRIPTION: esc(description), MAIN: main, HEAD: head, HREFLANG: hreflang,
    CANONICAL: esc(SITE + (canonical ?? alternates[t.lang])),
    IMAGE: esc(image ?? `${SITE}/media/og-${t.media}.jpg`), IMAGE_ALT: esc(imageAlt ?? t.ogAlt), OG_TYPE: ogType,
  }, alternates);
}

const hreflangLinks = (entries, xDefault) => entries.map(([l, path]) => `<link rel="alternate" hreflang="${l.htmlLang}" href="${SITE}${path}">`).join('')
  + (xDefault ? `<link rel="alternate" hreflang="x-default" href="${SITE}${xDefault}">` : '');

/** Breadcrumbs (HTML and JSON-LD). attrs: extra attributes of the <nav>; an item's attrs go on its last-item <span>. */
function crumbs(t, items, attrs = '') {
  const html = `<nav class="crumbs" aria-label="${esc(t.breadcrumb)}"${attrs}><ol>${items.map((item, i) => (i === items.length - 1
    ? `<li><span aria-current="page"${item.attrs ?? ''}>${esc(item.name)}</span></li>`
    : `<li><a href="${esc(item.path)}">${esc(item.name)}</a>${ICONS.chevron}</li>`)).join('')}</ol></nav>`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: SITE + item.path })),
  };
  return { html, ld };
}

/* ───────── Pieces of pages ───────── */

const categoryPath = (t, c) => `${blogPaths.list(t)}?category=${encodeURIComponent(c.slug)}`;
const langAttr = code => (code ? ` lang="${esc(LANGUAGE[code]?.htmlLang ?? code)}"` : '');
/** lang and dir of a text in another language than the page's ('' when it is the page's). */
const textAttrs = (t, code) => (code && code !== t.lang ? `${langAttr(code)} dir="${esc(LANGUAGE[code]?.dir ?? 'ltr')}"` : '');
/** A language's name in the page's language ("영어" on Korean pages), else its own name. */
function languageName(t, code) {
  const own = LANGUAGE[code]?.name ?? code;
  try { return new Intl.DisplayNames([t.htmlLang], { type: 'language' }).of(LANGUAGE[code]?.htmlLang ?? code) ?? own; } catch { return own; }
}
/** The badge on a card shown in another language than the page's. */
const languageBadge = (t, code) => (code && code !== t.lang ? `<span class="blog-card-lang">${esc(fillText(t.fallbackBadge, { language: languageName(t, code) }))}</span>` : '');

function meta(t, post, category, { updated, badge = '', attrs = '' } = {}) {
  const parts = [];
  if (category) parts.push(`<a class="blog-category" href="${esc(categoryPath(t, category))}"${langAttr(category.nameLang)}>${esc(category.name)}</a>`);
  if (badge) parts.push(badge);
  parts.push(`<time datetime="${esc(iso(post.publish_at) ?? '')}">${esc(formatDate(post.publish_at, t))}</time>`);
  if (post.reading_minutes) parts.push(`<span>${esc(fillText(t.readingTime, { n: formatNumber(Math.max(1, post.reading_minutes), t) }))}</span>`);
  if (updated) parts.push(`<span>${esc(fillText(t.updated, { date: formatDate(updated, t) }))}</span>`);
  return `<p class="blog-meta"${attrs}>${parts.join('')}</p>`;
}

function cover(post, { eager = false, sizes = '(min-width: 980px) 33vw, 100vw' } = {}) {
  if (!post.cover_key) return '';
  const size = post.cover_w && post.cover_h ? ` width="${Number(post.cover_w)}" height="${Number(post.cover_h)}"` : '';
  return `<img src="${esc(mediaUrl(post.cover_key))}" alt=""${size} sizes="${sizes}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}

function card(t, post, cats, { featured = false, heading = 'h2' } = {}) {
  const category = cats.get(post.category_id);
  const href = blogPaths.post(t, post.slug);
  const image = cover(post, { eager: featured, sizes: featured ? '(min-width: 980px) 60vw, 100vw' : undefined });
  return `<li class="blog-card${featured ? ' blog-card-featured' : ''}${image ? '' : ' blog-card-plain'}"><article>
      ${image ? `<div class="blog-card-cover">${image}</div>` : ''}
      <div class="blog-card-body">
        <${heading} class="blog-card-title"${textAttrs(t, post.text_lang)}><a href="${esc(href)}">${esc(post.title)}</a></${heading}>
        ${post.summary ? `<p class="blog-card-summary"${textAttrs(t, post.text_lang)}>${esc(post.summary)}</p>` : ''}
        ${meta(t, post, category, { badge: languageBadge(t, post.text_lang) })}
      </div>
    </article></li>`;
}

/** Category chips (wide screens) and the same links in a bottom sheet (phones). */
function filter(t, cats, counts, current) {
  const shown = [...cats.values()].filter(c => counts.get(c.id)).sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
  if (!shown.length) return '';
  const link = (href, text, active, extra = '') => `<li><a href="${esc(href)}"${active ? ' aria-current="page"' : ''}${extra}>${esc(text)}</a></li>`;
  const links = [link(blogPaths.list(t), t.all, !current), ...shown.map(c => link(categoryPath(t, c), c.name, current?.id === c.id, langAttr(c.nameLang)))].join('');
  return `<nav class="blog-filter" aria-label="${esc(t.filterLabel)}">
    <ul class="blog-chips">${links}</ul>
    <button type="button" class="blog-sheet-open" data-sheet-open aria-haspopup="dialog" aria-controls="blog-sheet" hidden>${ICONS.filter}<span>${esc(fillText(t.sheetButton, { category: current ? current.name : t.all }))}</span></button>
  </nav>
  <dialog class="blog-sheet" id="blog-sheet" aria-labelledby="blog-sheet-title">
    <div class="blog-sheet-head"><h2 id="blog-sheet-title">${esc(t.filterLabel)}</h2><button type="button" class="blog-sheet-close" data-sheet-close aria-label="${esc(t.close)}">${ICONS.close}</button></div>
    <ul class="blog-sheet-list">${links}</ul>
  </dialog>`;
}

/* ───────── The list ───────── */

async function listPage(env, url, route, now) {
  const t = TEXTS[route.lang];
  const db = env.BLOG_DB;
  const categorySlug = url.searchParams.get('category');
  const pageParam = url.searchParams.get('page');
  if (pageParam !== null && !/^[1-9]\d{0,4}$/.test(pageParam)) return null;
  const pageNo = Number(pageParam ?? 1);
  const cats = await categories(db, route.lang);
  const category = categorySlug ? [...cats.values()].find(c => c.slug === categorySlug) : null;
  if (categorySlug && !category) return null;
  const counts = new Map((await rows(db, `SELECT p.category_id AS id, COUNT(*) AS n FROM ${CARD_FROM} WHERE ${PUBLIC} GROUP BY p.category_id`, [now, route.lang])).map(r => [r.id, r.n]));
  const total = category ? counts.get(category.id) ?? 0 : [...counts.values()].reduce((a, b) => a + b, 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pageNo > pages) return null;
  const posts = await rows(db, `SELECT ${CARD} FROM ${CARD_FROM} WHERE ${PUBLIC} AND (?3 = 0 OR p.category_id = ?3) ${NEWEST} LIMIT ?4 OFFSET ?5`,
    [now, route.lang, category?.id ?? 0, PAGE_SIZE, (pageNo - 1) * PAGE_SIZE]);

  const query = (p, c = category) => {
    const params = new URLSearchParams();
    if (c) params.set('category', c.slug);
    if (p > 1) params.set('page', String(p));
    const s = params.toString();
    return s ? `?${s}` : '';
  };
  const self = `${blogPaths.list(t)}${query(pageNo)}`;
  const alternates = Object.fromEntries(LANGUAGES.map(l => [l.lang, l.lang === t.lang ? self : `${blogPaths.list(l)}${query(1)}`]));
  const trail = [{ name: t.home, path: t.path }, { name: t.h1, path: blogPaths.list(t) }];
  if (category) trail.push({ name: category.name, path: `${blogPaths.list(t)}${query(1)}` });
  if (pageNo > 1) trail.push({ name: fillText(t.pageOf, { n: formatNumber(pageNo, t), total: formatNumber(pages, t) }), path: self });
  const crumb = crumbs(t, trail);

  let body;
  if (posts.length) {
    const featured = pageNo === 1 && !category;
    body = `<ul class="blog-grid">${posts.map((post, i) => card(t, post, cats, { featured: featured && i === 0 })).join('')}</ul>`;
  } else {
    // Empty: no public post at all (or in this category) yet; untranslated posts are listed in their fallback language.
    body = `<div class="blog-empty">
      <h2>${esc(category ? t.emptyCategory : t.empty)}</h2>
      <p>${esc(t.emptyText)}</p>
      ${category ? `<p><a class="btn btn-ghost" href="${esc(blogPaths.list(t))}">${esc(t.all)}</a></p>` : ''}
    </div>`;
  }
  const nav = pages > 1 ? `<nav class="blog-pages" aria-label="${esc(fillText(t.pageOf, { n: formatNumber(pageNo, t), total: formatNumber(pages, t) }))}">
      ${pageNo > 1 ? `<a class="btn btn-ghost" rel="prev" href="${esc(`${blogPaths.list(t)}${query(pageNo - 1)}`)}">${esc(t.newer)}</a>` : '<span></span>'}
      <span class="blog-pages-at">${esc(fillText(t.pageOf, { n: formatNumber(pageNo, t), total: formatNumber(pages, t) }))}</span>
      ${pageNo < pages ? `<a class="btn btn-ghost" rel="next" href="${esc(`${blogPaths.list(t)}${query(pageNo + 1)}`)}">${esc(t.older)}</a>` : '<span></span>'}
    </nav>` : '';

  const heading = category ? category.name : t.h1;
  const main = `
  <section class="blog-head">
    ${crumb.html}
    <h1${category ? langAttr(category.nameLang) : ''}>${esc(heading)}</h1>
    <p class="blog-lead">${esc(category ? fillText(t.categoryDescription, { category: category.name }) : t.lead)}</p>
    <p class="blog-feeds"><a href="${esc(blogPaths.feed(t))}" type="application/rss+xml">${ICONS.rss}<span>${esc(t.rss)}</span></a></p>
  </section>
  ${filter(t, cats, counts, category)}
  <section class="blog-list" aria-labelledby="blog-list-title">
    <h2 class="sr-only" id="blog-list-title">${esc(heading)}</h2>
    ${body}
    ${nav}
  </section>`;

  const pageSuffix = pageNo > 1 ? ` (${fillText(t.pageOf, { n: pageNo, total: pages })})` : '';
  const title = category ? fillText(t.categoryTitle, { category: category.name }) : pageNo > 1 ? fillText(t.pageTitle, { n: pageNo }) : t.title;
  const description = (category ? fillText(t.categoryDescription, { category: category.name }) : t.description) + pageSuffix;
  const collection = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': `${SITE}${self}#page`, url: `${SITE}${self}`,
    name: heading, description, inLanguage: t.htmlLang, isPartOf: { '@type': 'WebSite', name: 'Filee', url: `${SITE}/` },
    publisher: ORGANIZATION,
    mainEntity: {
      '@type': 'Blog', '@id': `${SITE}${blogPaths.list(t)}#blog`, name: t.h1, url: `${SITE}${blogPaths.list(t)}`, inLanguage: t.htmlLang,
      // A post in a fallback language points at its canonical page (the shown language's), not this language's noindex copy.
      blogPost: posts.map(post => ({
        '@type': 'BlogPosting', headline: post.title, url: `${SITE}${blogPaths.post(LANGUAGE[post.text_lang] ?? t, post.slug)}`,
        ...(post.text_lang !== t.lang ? { inLanguage: LANGUAGE[post.text_lang]?.htmlLang ?? post.text_lang } : {}), datePublished: iso(post.publish_at),
      })),
    },
  };
  // Thin listings (a category or a page with fewer than 3 posts) stay out of the index; the main list is the hub.
  const thin = (category || pageNo > 1) && posts.length < 3;
  const head = `${thin ? '<meta name="robots" content="noindex, follow">\n' : ''}<link rel="alternate" type="application/rss+xml" title="${esc(t.feedTitle)}" href="${SITE}${blogPaths.feed(t)}">
<link rel="alternate" type="text/markdown" href="${SITE}${blogPaths.indexMarkdown(t)}">
<script type="application/ld+json">${json([collection, crumb.ld])}</script>`;
  const hreflang = category || pageNo > 1
    ? hreflangLinks([[t, self]], null)
    : hreflangLinks(LANGUAGES.map(l => [l, blogPaths.list(l)]), blogPaths.list(LANGUAGE.en));
  return { html: page(t, { title, description, main, head, hreflang, alternates }) };
}

/* ───────── A post ───────── */

/** The post of a slug for a language's page: { post, text, langs, xDefault, shown } or a redirect, or null. shown: the
 * language of the text (the page's, else English, else the post's source language, as SHOWN). */
async function findPost(db, route, now) {
  const [post] = await rows(db, `SELECT p.id, p.slug, p.category_id, p.source_lang, p.publish_at, p.updated_at, p.created_at,
    m.r2_key AS cover_key, m.width AS cover_w, m.height AS cover_h FROM posts p LEFT JOIN media m ON m.id = p.cover_media_id
    WHERE p.slug = ?2 AND ${PUBLIC}`, [now, route.slug]);
  const language = LANGUAGE[route.lang];
  if (!post) {
    // A slug changed after publishing keeps working: 301 to the post's slug now.
    const [moved] = await rows(db, `SELECT p.slug FROM slug_redirects r JOIN posts p ON p.id = r.post_id WHERE r.old_slug = ?2 AND ${PUBLIC}`, [now, route.slug]);
    if (!moved) return null;
    return { redirect: route.kind === 'markdown' ? blogPaths.markdown(language, moved.slug) : blogPaths.post(language, moved.slug) };
  }
  const langs = (await rows(db, 'SELECT lang, updated_at FROM post_i18n WHERE post_id = ?1', [post.id])).filter(r => LANGUAGE[r.lang]);
  const xDefault = langs.some(r => r.lang === 'en') ? 'en' : langs.some(r => r.lang === post.source_lang) ? post.source_lang : langs[0]?.lang;
  // Not translated to this language (yet): the page shows the English text, else the source language's.
  const shown = [route.lang, 'en', post.source_lang].find(l => langs.some(r => r.lang === l));
  if (!shown) return null;
  const [text] = await rows(db, `SELECT title, summary, meta_title, meta_description, body_html, reading_minutes, updated_at
    FROM post_i18n WHERE post_id = ?1 AND lang = ?2`, [post.id, shown]);
  if (!text) return null;
  return { post: { ...post, reading_minutes: text.reading_minutes }, text, langs, xDefault, shown };
}

const SIDE_QUERIES = {
  attachments: 'SELECT m.id, m.r2_key, m.name, m.mime, m.size FROM post_attachments a JOIN media m ON m.id = a.media_id WHERE a.post_id = ?1 ORDER BY a.sort',
  citations: 'SELECT url, title FROM post_citations WHERE post_id = ?1 ORDER BY sort',
};

async function citationsOf(db, id) {
  return (await rows(db, SIDE_QUERIES.citations, [id])).filter(c => /^https?:\/\//i.test(c.url) && hostOf(c.url));
}

function fileIcon(mime, name) {
  const type = String(mime);
  if (type === 'application/pdf' || /\.pdf$/i.test(name)) return ICONS.pdf;
  if (type.startsWith('image/')) return ICONS.image;
  if (type.startsWith('video/')) return ICONS.video;
  if (type.startsWith('audio/')) return ICONS.audio;
  if (/zip|rar|7z|tar|gzip|compressed|archive/.test(type) || /\.(zip|rar|7z|tar|gz|tgz|zst|xz)$/i.test(name)) return ICONS.archive;
  return ICONS.document;
}

async function postPage(env, route, found, now) {
  const t = TEXTS[route.lang];
  const db = env.BLOG_DB;
  const { post, text, langs, xDefault, shown } = found;
  // A fallback: the page's chrome in its language, the post in the shown one (lang and dir on the article, a notice).
  const fallback = shown !== t.lang;
  const shownLanguage = LANGUAGE[shown];
  const pageAttrs = fallback ? ` lang="${esc(t.htmlLang)}" dir="${esc(t.dir)}"` : '';
  const after = 'AND (julianday(p.publish_at) > julianday(?3) OR (julianday(p.publish_at) = julianday(?3) AND p.id > ?4))';
  const before = 'AND (julianday(p.publish_at) < julianday(?3) OR (julianday(p.publish_at) = julianday(?3) AND p.id < ?4))';
  const [cats, attachments, citations, [older], [newer], related] = await Promise.all([
    categories(db, route.lang),
    rows(db, SIDE_QUERIES.attachments, [post.id]),
    citationsOf(db, post.id),
    rows(db, `SELECT p.slug, i.title, i.lang AS text_lang FROM ${CARD_FROM} WHERE ${PUBLIC} ${before} ${NEWEST} LIMIT 1`, [now, route.lang, post.publish_at, post.id]),
    rows(db, `SELECT p.slug, i.title, i.lang AS text_lang FROM ${CARD_FROM} WHERE ${PUBLIC} ${after} ORDER BY julianday(p.publish_at), p.id LIMIT 1`, [now, route.lang, post.publish_at, post.id]),
    post.category_id == null ? [] : rows(db, `SELECT ${CARD} FROM ${CARD_FROM} WHERE ${PUBLIC} AND p.category_id = ?3 AND p.id <> ?4 ${NEWEST} LIMIT 3`, [now, route.lang, post.category_id, post.id]),
  ]);
  const category = cats.get(post.category_id) ?? null;
  const self = blogPaths.post(t, post.slug);
  // The canonical page: this one, or for a fallback the shown language's own page.
  const canonical = blogPaths.post(shownLanguage, post.slug);
  const url = SITE + canonical;
  const modified = later(post.updated_at, text.updated_at);
  const showUpdated = iso(modified) && iso(post.publish_at) && iso(modified).slice(0, 10) > iso(post.publish_at).slice(0, 10);
  const title = text.meta_title || text.title;
  const description = truncate(text.meta_description || text.summary || plainText(text.body_html), TEXTS[shown].snippet.description);
  const translated = LANGUAGES.filter(l => langs.some(r => r.lang === l.lang));
  // Every language's page shows the post (translated or a fallback): the language menus stay on it.
  const alternates = Object.fromEntries(LANGUAGES.map(l => [l.lang, blogPaths.post(l, post.slug)]));

  const trail = [{ name: t.home, path: t.path }, { name: t.h1, path: blogPaths.list(t) }];
  if (category) trail.push({ name: category.name, path: categoryPath(t, category) });
  trail.push({ name: text.title, path: self, attrs: textAttrs(t, shown) });
  const crumb = crumbs(t, trail, pageAttrs);

  const notice = fallback ? `<p class="blog-fallback" role="note"${pageAttrs}>${ICONS.globe}<span>${esc(fillText(t.fallbackNotice, { language: languageName(t, shown) }))}</span></p>` : '';
  const otherLangs = translated.filter(l => l.lang !== t.lang && l.lang !== shown);
  const langSwitch = otherLangs.length ? `<p class="blog-langs"${pageAttrs}>${ICONS.globe}<span>${esc(t.translations)}</span> ${otherLangs.map(l => `<a href="${esc(blogPaths.post(l, post.slug))}" lang="${esc(l.htmlLang)}" hreflang="${esc(l.htmlLang)}">${esc(l.name)}</a>`).join(' ')}</p>` : '';
  const files = attachments.length ? `<section class="blog-files" aria-labelledby="blog-files-title"${pageAttrs}>
      <h2 id="blog-files-title">${esc(t.attachments)}</h2>
      <ul>${attachments.map(a => `<li><a class="blog-file" href="${esc(mediaUrl(a.r2_key ?? ''))}" data-attachment="${esc(a.id)}" download>
        <span class="blog-file-icon">${fileIcon(a.mime, a.name)}</span><span class="blog-file-name">${esc(a.name)}</span>
        <span class="blog-file-size">${esc(formatSize(Number(a.size) || 0, t))}</span>${ICONS.download}</a></li>`).join('')}</ul>
    </section>` : '';
  const sources = citations.length ? `<section class="blog-sources" aria-labelledby="blog-sources-title"${pageAttrs}>
      <h2 id="blog-sources-title">${esc(t.sources)}</h2>
      <ol>${citations.map(c => `<li><a href="${esc(c.url)}" rel="nofollow noopener">${esc(c.title || c.url)}</a><span class="blog-source-host">${esc(hostOf(c.url))}</span></li>`).join('')}</ol>
    </section>` : '';
  const adjacent = older || newer ? `<nav class="blog-adjacent" aria-label="${esc(`${t.previous}, ${t.next}`)}">
      ${older ? `<a class="blog-adjacent-prev" rel="prev" href="${esc(blogPaths.post(t, older.slug))}"><span>${esc(t.previous)}</span><strong${textAttrs(t, older.text_lang)}>${esc(older.title)}</strong></a>` : ''}
      ${newer ? `<a class="blog-adjacent-next" rel="next" href="${esc(blogPaths.post(t, newer.slug))}"><span>${esc(t.next)}</span><strong${textAttrs(t, newer.text_lang)}>${esc(newer.title)}</strong></a>` : ''}
    </nav>` : '';
  const more = related.length ? `<section class="blog-related" aria-labelledby="blog-related-title">
      <h2 id="blog-related-title">${esc(fillText(t.related, { category: category?.name ?? '' }))}</h2>
      <ul class="blog-grid blog-grid-small">${related.map(r => card(t, r, cats, { heading: 'h3' })).join('')}</ul>
    </section>` : '';
  const coverImage = post.cover_key ? `<figure class="blog-cover">${cover(post, { eager: true, sizes: '(min-width: 1100px) 1040px, 100vw' })}</figure>` : '';

  const main = `
  <article class="blog-post" data-blog-post="${Number(post.id)}" data-blog-lang="${esc(shown)}"${textAttrs(t, shown)}>
    <header class="blog-post-head">
      ${crumb.html}
      ${notice}
      <h1>${esc(text.title)}</h1>
      ${text.summary ? `<p class="blog-post-summary">${esc(text.summary)}</p>` : ''}
      ${meta(t, post, category, { updated: showUpdated ? modified : null, attrs: pageAttrs })}
      ${langSwitch}
    </header>
    ${coverImage}
    <div class="prose" data-blog-body>${sanitize(text.body_html)}</div>
    ${files}
    ${sources}
  </article>
  ${adjacent}
  ${more}`;

  const image = post.cover_key ? mediaUrl(post.cover_key) : null;
  const posting = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', '@id': `${url}#post`, mainEntityOfPage: url, url,
    headline: truncate(text.title, 110), description,
    ...(image ? { image: [image] } : {}),
    datePublished: iso(post.publish_at), dateModified: iso(modified) ?? iso(post.publish_at),
    inLanguage: shownLanguage.htmlLang, author: ORGANIZATION, publisher: ORGANIZATION,
    ...(category ? { articleSection: category.name } : {}),
    ...(citations.length ? { citation: citations.map(c => ({ '@type': 'CreativeWork', url: c.url, ...(c.title ? { name: c.title } : {}) })) } : {}),
    isPartOf: { '@type': 'Blog', '@id': `${SITE}${blogPaths.list(t)}#blog`, name: t.h1, url: `${SITE}${blogPaths.list(t)}` },
  };
  const head = `${fallback ? '<meta name="robots" content="noindex, follow">\n' : ''}<link rel="alternate" type="text/markdown" href="${SITE}${blogPaths.markdown(shownLanguage, post.slug)}">
<link rel="alternate" type="application/rss+xml" title="${esc(t.feedTitle)}" href="${SITE}${blogPaths.feed(t)}">
<meta property="article:published_time" content="${esc(iso(post.publish_at) ?? '')}">
<meta property="article:modified_time" content="${esc(iso(modified) ?? '')}">
${category ? `<meta property="article:section" content="${esc(category.name)}">\n` : ''}${image && post.cover_w && post.cover_h ? `<meta property="og:image:width" content="${Number(post.cover_w)}">\n<meta property="og:image:height" content="${Number(post.cover_h)}">\n` : ''}<script type="application/ld+json">${json([posting, crumb.ld])}</script>`;
  const hreflang = hreflangLinks(translated.map(l => [l, blogPaths.post(l, post.slug)]), xDefault ? blogPaths.post(LANGUAGE[xDefault], post.slug) : null);
  return page(t, { title: `${title} | Filee`, description, main, head, hreflang, alternates, canonical, image, imageAlt: text.title, ogType: 'article' });
}

/* ───────── Markdown (for AI readers) ───────── */

/** A post in Markdown: the shown language's copy; a fallback starts (after the front matter) with the page's notice. */
async function postMarkdown(env, route, found) {
  const { post, text, shown } = found;
  const t = TEXTS[shown];
  const pageTexts = TEXTS[route.lang];
  const db = env.BLOG_DB;
  const notice = shown === route.lang ? '' : `> ${fillText(pageTexts.fallbackNotice, { language: languageName(pageTexts, shown) })}\n`;
  const [cats, attachments, citations] = await Promise.all([categories(db, shown), rows(db, SIDE_QUERIES.attachments, [post.id]), citationsOf(db, post.id)]);
  const category = cats.get(post.category_id);
  const url = SITE + blogPaths.post(t, post.slug);
  const modified = later(post.updated_at, text.updated_at);
  const body = toMarkdown(sanitize(text.body_html), { base: url, tones: { info: t.note, tip: t.tip, warn: t.warning } });
  const link = (label, href) => `[${label.replace(/([\\[\]])/g, '\\$1')}](${href})`;
  const parts = [
    frontMatter({
      title: text.title,
      description: text.meta_description || text.summary || '',
      language: t.htmlLang,
      url,
      published: iso(post.publish_at),
      updated: iso(modified),
      category: category?.name,
      sources: citations.map(c => ({ title: c.title || hostOf(c.url), url: c.url })),
    }),
    notice,
    `# ${text.title}\n`,
    text.summary ? `${text.summary}\n` : '',
    post.cover_key ? `![${text.title.replace(/([\\[\]])/g, '\\$1')}](${mediaUrl(post.cover_key)})\n` : '',
    body,
    attachments.length ? `## ${t.attachments}\n\n${attachments.map(a => `- ${link(a.name, mediaUrl(a.r2_key ?? ''))} (${formatSize(Number(a.size) || 0, t)})`).join('\n')}\n` : '',
    citations.length ? `## ${t.sources}\n\n${citations.map(c => `- ${link(c.title || hostOf(c.url), c.url)}`).join('\n')}\n` : '',
  ];
  return parts.filter(Boolean).join('\n');
}

async function indexMarkdown(env, route, now) {
  const t = TEXTS[route.lang];
  const posts = await rows(env.BLOG_DB, `SELECT ${CARD} FROM ${CARD_FROM} WHERE ${PUBLIC} ${NEWEST} LIMIT 50`, [now, route.lang]);
  // A post not translated to this language links to the Markdown of the language it is shown in, marked so.
  const lines = posts.map(p => {
    const shown = p.text_lang !== t.lang ? LANGUAGE[p.text_lang] : null;
    const note = shown ? ` (${fillText(t.fallbackBadge, { language: languageName(t, p.text_lang) })})` : '';
    return `- [${p.title.replace(/([\\[\]])/g, '\\$1')}](${SITE}${blogPaths.markdown(shown ?? t, p.slug)}) (${iso(p.publish_at)?.slice(0, 10) ?? ''})${note}${p.summary ? `: ${p.summary}` : ''}`;
  });
  return `# ${t.h1}\n\n> ${t.description}\n\n${lines.length ? lines.join('\n') : t.empty}\n\nHTML: ${SITE}${blogPaths.list(t)}\nRSS: ${SITE}${blogPaths.feed(t)}\n`;
}

/* ───────── Feeds, sitemap, llms.txt ───────── */

const rfc822 = value => new Date(value).toUTCString();
const cdata = value => `<![CDATA[${String(value).replaceAll(']]>', ']]]]><![CDATA[>')}]]>`;
/** Relative links and pictures in a body made absolute, for feed readers. */
const absoluteBody = html => html.replace(/(\s(?:href|src))="\/(?!\/)/g, `$1="${SITE}/`);

async function feed(env, route, now) {
  const t = TEXTS[route.lang];
  const db = env.BLOG_DB;
  const [cats, posts] = await Promise.all([
    categories(db, route.lang),
    rows(db, `SELECT ${CARD}, i.body_html FROM ${TRANSLATED_FROM} WHERE ${PUBLIC} ${NEWEST} LIMIT ${FEED_SIZE}`, [now, route.lang]),
  ]);
  const items = posts.map(p => {
    const link = SITE + blogPaths.post(t, p.slug);
    const category = cats.get(p.category_id);
    return `    <item>
      <title>${xml(p.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${rfc822(p.publish_at)}</pubDate>
${category ? `      <category>${xml(category.name)}</category>\n` : ''}      <description>${xml(p.summary || truncate(plainText(p.body_html), 300))}</description>
      <content:encoded>${cdata(absoluteBody(sanitize(p.body_html)))}</content:encoded>
    </item>`;
  });
  const latest = posts.reduce((max, p) => later(max, later(p.post_updated, p.text_updated)), posts[0]?.publish_at ?? null);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${xml(t.feedTitle)}</title>
    <link>${SITE}${blogPaths.list(t)}</link>
    <description>${xml(t.description)}</description>
    <language>${xml(t.htmlLang)}</language>
    <atom:link href="${SITE}${blogPaths.feed(t)}" rel="self" type="application/rss+xml"/>
${latest ? `    <lastBuildDate>${rfc822(latest)}</lastBuildDate>\n` : ''}${items.join('\n')}${items.length ? '\n' : ''}  </channel>
</rss>
`;
}

async function sitemap(env, now) {
  const list = await rows(env.BLOG_DB, `SELECT p.id, p.slug, p.source_lang, p.updated_at AS post_updated, i.lang, i.updated_at AS text_updated,
    m.r2_key AS cover_key FROM posts p JOIN post_i18n i ON i.post_id = p.id LEFT JOIN media m ON m.id = p.cover_media_id
    WHERE ${PUBLIC} ORDER BY p.id`, [now]);
  const posts = new Map();
  for (const r of list) {
    if (!LANGUAGE[r.lang]) continue;
    const p = posts.get(r.id) ?? { slug: r.slug, source: r.source_lang, cover: r.cover_key, langs: [] };
    p.langs.push({ lang: r.lang, modified: later(r.post_updated, r.text_updated) });
    posts.set(r.id, p);
  }
  const day = value => (iso(value) ?? new Date(now).toISOString()).slice(0, 10);
  const urls = [];
  const newestByLang = {};
  for (const p of posts.values()) {
    const xDefault = p.langs.some(l => l.lang === 'en') ? 'en' : p.langs.some(l => l.lang === p.source) ? p.source : p.langs[0].lang;
    const ordered = LANGUAGES.filter(l => p.langs.some(x => x.lang === l.lang));
    const alternates = ordered.map(l => `    <xhtml:link rel="alternate" hreflang="${l.htmlLang}" href="${SITE}${blogPaths.post(l, p.slug)}"/>`).join('\n')
      + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${blogPaths.post(LANGUAGE[xDefault], p.slug)}"/>`;
    for (const l of ordered) {
      const { modified } = p.langs.find(x => x.lang === l.lang);
      newestByLang[l.lang] = later(newestByLang[l.lang], modified);
      urls.push(`  <url>
    <loc>${SITE}${blogPaths.post(l, p.slug)}</loc>
    <lastmod>${day(modified)}</lastmod>
${alternates}${p.cover ? `\n    <image:image><image:loc>${xml(mediaUrl(p.cover))}</image:loc></image:image>` : ''}
  </url>`);
    }
  }
  const lists = LANGUAGES.filter(l => newestByLang[l.lang]).map(l => `  <url>
    <loc>${SITE}${blogPaths.list(l)}</loc>
    <lastmod>${day(newestByLang[l.lang])}</lastmod>
  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[...lists, ...urls].join('\n')}${lists.length + urls.length ? '\n' : ''}</urlset>
`;
}

async function llms(env, now) {
  const list = await rows(env.BLOG_DB, `SELECT p.id, p.slug, p.source_lang, p.publish_at, i.lang, i.title, i.summary FROM posts p
    JOIN post_i18n i ON i.post_id = p.id WHERE ${PUBLIC} AND (i.lang = 'en' OR i.lang = p.source_lang) ${NEWEST} LIMIT 200`, [now]);
  const posts = new Map();
  for (const r of list) if (!posts.has(r.id) || r.lang === 'en') posts.set(r.id, r);
  const lines = [...posts.values()].slice(0, 100).map(p => {
    const l = LANGUAGE[p.lang] ?? LANGUAGE.en;
    const note = p.lang === 'en' ? '' : ` (in ${l.englishName})`;
    return `- [${p.title.replace(/([\\[\]])/g, '\\$1')}](${SITE}${blogPaths.markdown(l, p.slug)}): ${p.summary ? `${p.summary} ` : ''}Published ${iso(p.publish_at)?.slice(0, 10) ?? ''}${note}. Web page: ${SITE}${blogPaths.post(l, p.slug)}`;
  });
  return `# Filee: Blogs & News

> Posts and release news from the team that builds Filee, the free, open-source file converter for Windows, Linux and macOS (${SITE}/). Each post is written in one language and translated into the others the site has; the links below are the Markdown copies (the English text where there is one).

## Posts

${lines.length ? lines.join('\n') : 'No posts are published yet.'}

## More

- [Blogs & News](${SITE}/blog/): the list of posts on the web
- [Markdown index](${SITE}${blogPaths.indexMarkdown(LANGUAGE.en)}): the latest posts in English, in Markdown
- [RSS feed](${SITE}${blogPaths.feed(LANGUAGE.en)})
- [About Filee](${SITE}/llms.txt)
`;
}

/* ───────── Counting ───────── */

const STATS = `INSERT INTO blog_stats (day, post_id, lang, kind, ref_host, device, agent, agent_name, from_ai, target, n, dwell_ms)
  VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 1, ?11)
  ON CONFLICT (day, post_id, lang, kind, ref_host, device, agent, agent_name, from_ai, target)
  DO UPDATE SET n = n + 1, dwell_ms = dwell_ms + excluded.dwell_ms`;

/** One event into the day's aggregate row. */
export async function countEvent(db, e, now = Date.now()) {
  await db.prepare(STATS).bind(new Date(now).toISOString().slice(0, 10), e.post, e.lang, e.kind, e.refHost ?? '', e.device ?? '',
    e.agent ?? 'human', e.agentName ?? '', e.fromAi ? 1 : 0, e.target ?? '', Math.round(e.dwellMs ?? 0)).run();
}

function track(env, ctx, event) {
  if (!env.BLOG_DB || !allow(`${event.kind}:${event.post}`)) return;
  const work = countEvent(env.BLOG_DB, event).catch(error => console.error(`blog count failed: ${error.message}`));
  if (ctx?.waitUntil) ctx.waitUntil(work);
}

/** A post fetched by a bot (HTML or Markdown), or Markdown fetched by a person. */
function countFetch(env, ctx, request, url, postId, lang, markdown) {
  const ua = request.headers.get('User-Agent');
  const { agent, name } = classifyAgent(ua);
  if (agent !== 'human') {
    track(env, ctx, { post: postId, lang, kind: 'bot', agent, agentName: name, target: markdown ? 'md' : '' });
  } else if (markdown) {
    const refHost = cleanHost(hostOf(request.headers.get('Referer') ?? ''));
    track(env, ctx, { post: postId, lang, kind: 'view', device: deviceOf(ua), refHost, fromAi: fromAi(refHost, url.searchParams.get('utm_source')), target: 'md' });
  }
}

/** Public posts seen by the beacon recently: "id:lang" → expiry, so a beacon costs no query most of the time. */
const known = new Map();
async function isPublic(db, post, lang, now) {
  const key = `${post}:${lang}`;
  const until = known.get(key);
  if (until && until > now) return true;
  const [row] = await rows(db, `SELECT 1 AS ok FROM posts p JOIN post_i18n i ON i.post_id = p.id AND i.lang = ?3 WHERE p.id = ?2 AND ${PUBLIC}`, [new Date(now).toISOString(), post, lang]);
  if (!row) return false;
  if (known.size > 2_000) known.clear();
  known.set(key, now + 300_000);
  return true;
}

const KINDS = new Set(['view', 'read', 'click']);
const MAX_DWELL = 30 * 60_000;

/** Checks a beacon's JSON: { post, lang, kind, dwellMs?, target?, ref?, utm? } → the event to count, or null. */
export function readBeacon(data) {
  if (!data || typeof data !== 'object') return null;
  const post = Number(data.post);
  if (!Number.isSafeInteger(post) || post <= 0 || !LANGUAGE[data.lang] || !KINDS.has(data.kind)) return null;
  const event = { post, lang: data.lang, kind: data.kind };
  if (data.kind === 'view') {
    event.refHost = cleanHost(data.ref);
    event.fromAi = fromAi(event.refHost, typeof data.utm === 'string' ? data.utm.slice(0, 60) : '');
  }
  if (data.kind === 'read') {
    const dwell = Number(data.dwellMs);
    if (!Number.isFinite(dwell) || dwell < 0) return null;
    event.dwellMs = Math.min(Math.round(dwell), MAX_DWELL);
  }
  if (data.kind === 'click') {
    const target = String(data.target ?? '');
    if (/^att:[A-Za-z0-9_-]{1,64}$/.test(target)) event.target = target;
    else event.target = cleanHost(target);
    if (!event.target) return null;
  }
  return event;
}

async function beacon(request, env, ctx, url) {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return new Response(null, { status: 403 });
  const body = await request.text();
  if (body.length > 2048) return new Response(null, { status: 413 });
  let data;
  try { data = JSON.parse(body); } catch { return new Response(null, { status: 400 }); }
  const event = readBeacon(data);
  if (!event) return new Response(null, { status: 400 });
  const ua = request.headers.get('User-Agent');
  const { agent } = classifyAgent(ua);
  // Bots are counted on the server; a bot that runs scripts isn't counted twice.
  if (agent === 'human' && env.BLOG_DB && await isPublic(env.BLOG_DB, event.post, event.lang, Date.now())) {
    event.device = deviceOf(ua);
    track(env, ctx, event);
  }
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

/* ───────── Entry ───────── */

/** The edge cache (production host only: local previews always show the database as it is). */
const edgeCache = url => (url.hostname === 'filee.sh' ? globalThis.caches?.default ?? null : null);

async function withCache(request, url, ctx, variant, render) {
  const cache = request.method === 'GET' ? edgeCache(url) : null;
  const params = new URLSearchParams();
  for (const key of ['category', 'page']) if (url.searchParams.has(key)) params.set(key, url.searchParams.get(key));
  const key = new Request(`${url.origin}${url.pathname}${variant ? `/${variant}` : ''}?${params}`);
  if (cache) {
    const hit = await cache.match(key);
    if (hit) return hit;
  }
  const response = await render();
  if (cache && response.status === 200) ctx?.waitUntil?.(cache.put(key, response.clone()));
  return response;
}

/** The blog's response to a request, or null when the path isn't the blog's. */
export async function handleBlog(request, env, ctx) {
  const url = new URL(request.url);
  if (url.pathname === BEACON_PATH) return beacon(request, env, ctx, url);
  const route = parseBlogPath(url.pathname);
  if (!route) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  const head = request.method === 'HEAD';
  const strip = response => (head ? new Response(null, { status: response.status, headers: response.headers }) : response);
  const now = new Date().toISOString();
  const t = TEXTS[route.lang];
  try {
    if (route.kind === 'redirect') return redirect(`${route.location}${url.search}`);
    if (route.kind === 'list') {
      const response = await withCache(request, url, ctx, '', async () => {
        const result = await listPage(env, url, route, now);
        return result ? htmlResponse(result.html) : notFound(env, url);
      });
      return strip(response);
    }
    if (route.kind === 'feed') return strip(await withCache(request, url, ctx, '', async () => textResponse(await feed(env, route, now), 'application/rss+xml; charset=utf-8')));
    if (route.kind === 'sitemap') return strip(await withCache(request, url, ctx, '', async () => textResponse(await sitemap(env, now), 'application/xml; charset=utf-8')));
    if (route.kind === 'llms') return strip(await withCache(request, url, ctx, '', async () => textResponse(await llms(env, now), 'text/plain; charset=utf-8')));
    if (route.kind === 'index-md') return strip(await withCache(request, url, ctx, '', async () => textResponse(await indexMarkdown(env, route, now), 'text/markdown; charset=utf-8')));

    // A post, as HTML or as Markdown (its .md URL, or its URL with an Accept that prefers Markdown).
    const markdown = route.kind === 'markdown' || prefersMarkdown(request.headers.get('Accept'));
    const vary = route.kind === 'post' ? { Vary: 'Accept' } : {};
    const response = await withCache(request, url, ctx, markdown ? 'md' : '', async () => {
      const found = await findPost(env.BLOG_DB, route, now);
      if (!found) return notFound(env, url);
      if (found.redirect) return redirect(found.redirect, found.status ?? 301);
      // X-Blog-Lang: the language shown (a fallback's English text counts as English), read again below from the cache.
      const headers = { 'X-Blog-Post': String(found.post.id), 'X-Blog-Lang': found.shown, ...vary };
      if (markdown) return textResponse(await postMarkdown(env, route, found), 'text/markdown; charset=utf-8', 200, { ...headers, Link: `<${SITE}${blogPaths.post(LANGUAGE[found.shown], found.post.slug)}>; rel="canonical"` });
      return htmlResponse(await postPage(env, route, found, now), 200, headers);
    });
    const postId = Number(response.headers.get('X-Blog-Post'));
    const shownLang = response.headers.get('X-Blog-Lang');
    if (response.status === 200 && postId && !head) countFetch(env, ctx, request, url, postId, LANGUAGE[shownLang] ? shownLang : route.lang, markdown);
    return strip(response);
  } catch (error) {
    console.error(`blog: ${error.stack ?? error}`);
    if (route.kind === 'list' || route.kind === 'post') {
      const main = `<section class="blog-head blog-error"><h1>${esc(t.error)}</h1><p class="blog-lead">${esc(t.errorText)}</p></section>`;
      const alternates = Object.fromEntries(LANGUAGES.map(l => [l.lang, blogPaths.list(l)]));
      return strip(htmlResponse(page(t, { title: `${t.error} | Filee`, description: t.errorText, main, head: '<meta name="robots" content="noindex">', hreflang: '', alternates }), 503, { 'Retry-After': '60' }));
    }
    return new Response('Service unavailable', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '60', 'Cache-Control': 'no-store' } });
  }
}
