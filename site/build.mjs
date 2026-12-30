// Builds the static site into dist/: per language the home page, the format catalog, the command line guide, the preset
// gallery with a page per shared preset, and one conversion guide per catalog pair; hashed CSS/JS, sitemap (hreflang for every page, the promo video on home pages), robots.txt,
// llms.txt, llms-full.txt, pad.xml (for download sites), 404 page, web manifest, Cloudflare _headers/_redirects, and the
// gallery's /presets/index.json with its files mirrored under /presets/files/. Also the blog's frame per language for the
// Worker, which renders the blog from D1: worker/generated/blog-shells.mjs (see src/blog-shell.mjs).
// Usage: node build.mjs          (no dependencies; Node 20+)

import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAIRS, pairSlug, useVersion, validateCatalog } from './src/catalog.mjs';
import { renderCliPage } from './src/cli-page.mjs';
import { blogShellModule } from './src/blog-shell.mjs';
import { SITEMAP_PATH } from './src/blog-paths.mjs';
import { renderConvertPage } from './src/convert-page.mjs';
import { renderFormatsPage } from './src/formats-page.mjs';
import { renderGalleryPage, renderPresetPage } from './src/presets-page.mjs';
import { loadGallery, publicIndex } from './src/presets.mjs';
import { DOWNLOAD, INLINE_SCRIPTS, REPO, SITE, paths } from './src/layout.mjs';
import { llmsFullTxt, llmsTxt } from './src/llms.mjs';
import { latestRelease, padXml } from './src/pad.mjs';
import { loadSupporters, logoFiles } from './src/sponsors.mjs';
import { renderSponsorsPage } from './src/sponsors-page.mjs';
import { renderNotFound, renderPage } from './src/page.mjs';
import { loadProof } from './src/proof.mjs';
import { LANGUAGES } from './src/languages.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, 'dist');

// The names of the files in /assets. Raise NAMES to give all of them new names: browsers that kept a wrong answer for an
// old name (2: a 404, cached for a year until 2026-12-31) then ask again.
const NAMES = 2;
const hash = text => createHash('sha256').update(`${NAMES}\n${text}`).digest('hex').slice(0, 10);

/**
 * Third-party scripts kept in vendor/, served from the site's own origin (the Content-Security-Policy allows no
 * script hosts but Google's analytics): GSAP and ScrollTrigger from the npm package gsap, dist/*.min.js, for the
 * home page's showcase only (main.js loads them when that section comes near). To update, replace both files with
 * the same version's.
 */
const VENDOR = [['gsap', 'vendor/gsap/gsap.min.js'], ['ScrollTrigger', 'vendor/gsap/ScrollTrigger.min.js']];
const minifyCss = css => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '\n').replace(/\n{2,}/g, '\n').trim();

/**
 * Every language of src/languages.mjs with its texts from i18n/<lang>.json, in that order (English first: the
 * x-default at the root, the others in sub-folders). An i18n file without an entry there is an error.
 */
async function loadLanguages() {
  const files = (await readdir(join(ROOT, 'i18n'))).filter(f => f.endsWith('.json'));
  const unknown = files.filter(f => !LANGUAGES.some(l => `${l.lang}.json` === f));
  if (unknown.length) throw new Error(`i18n/${unknown.join(', i18n/')}: not in src/languages.mjs`);
  return Promise.all(LANGUAGES.map(async language => {
    if (!files.includes(`${language.lang}.json`)) throw new Error(`i18n/${language.lang}.json is missing`);
    const texts = JSON.parse(await readFile(join(ROOT, 'i18n', `${language.lang}.json`), 'utf8'));
    return { ...texts, ...language };
  }));
}

/** Every language must have the same keys (and the same number of steps, rows…) as English. */
function checkLanguageKeys(languages) {
  const shape = (value, prefix = '') => {
    if (Array.isArray(value)) return [`${prefix}[${value.length}]`, ...value.flatMap((v, i) => shape(v, `${prefix}[${i}]`))];
    if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => shape(v, prefix ? `${prefix}.${k}` : k));
    return [prefix];
  };
  // Only the i18n texts: the language data from languages.mjs (match, aliases…) differs by design.
  const texts = l => Object.fromEntries(Object.entries(l).filter(([key]) => !LANGUAGES.some(language => Object.hasOwn(language, key))));
  const reference = new Set(shape(texts(languages[0])));
  for (const l of languages.slice(1)) {
    const keys = new Set(shape(texts(l)));
    const missing = [...reference].filter(k => !keys.has(k));
    const extra = [...keys].filter(k => !reference.has(k));
    if (missing.length || extra.length) throw new Error(`i18n/${l.lang}.json differs from ${languages[0].lang}.json: missing ${missing.join(', ') || '-'}; extra ${extra.join(', ') || '-'}`);
  }
}

/** Every logical page: its path in each language and how to render it. */
function pageList(gallery) {
  return [
    { pathOf: paths.home, render: renderPage, video: true, priority: '1.0' },
    { pathOf: paths.formats, render: renderFormatsPage, priority: '0.9' },
    { pathOf: paths.cli, render: renderCliPage, priority: '0.8' },
    { pathOf: paths.presets, render: (t, languages, assets) => renderGalleryPage(t, languages, assets, gallery), priority: '0.8' },
    ...gallery.presets.map(preset => ({
      pathOf: l => paths.preset(l, preset.id),
      render: (t, languages, assets) => renderPresetPage(t, languages, assets, preset),
      priority: '0.6',
    })),
    { pathOf: paths.sponsors, render: renderSponsorsPage, priority: '0.4' },
    ...PAIRS.map(pair => ({
      pathOf: l => paths.convert(l, pairSlug(pair)),
      render: (t, languages, assets) => renderConvertPage(t, languages, assets, pair),
      priority: '0.7',
    })),
  ];
}

function sitemap(pages, languages, today) {
  const xml = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const urls = pages.flatMap(page => {
    const alternates = languages.map(l => `    <xhtml:link rel="alternate" hreflang="${l.htmlLang}" href="${SITE}${page.pathOf(l)}"/>`).join('\n')
      + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${page.pathOf(languages[0])}"/>`;
    return languages.map(l => `  <url>
    <loc>${SITE}${page.pathOf(l)}</loc>
    <lastmod>${today}</lastmod>
    <priority>${page.priority}</priority>
${alternates}${page.video ? `
    <video:video>
      <video:thumbnail_loc>${SITE}/media/poster-${l.media}.jpg</video:thumbnail_loc>
      <video:title>${xml(l.video.title)}</video:title>
      <video:description>${xml(l.video.caption)}</video:description>
      <video:content_loc>${SITE}/media/promo-${l.media}.mp4</video:content_loc>
      <video:duration>27</video:duration>
    </video:video>` : ''}
  </url>`);
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${urls.join('\n')}
</urlset>
`;
}

// The blog's posts are in their own sitemap, which the Worker writes from D1.
const robots = `# robots.txt for ${SITE}/
# Filee: a free, open-source (MIT) file converter that works offline.
# Everything on this site is public, and every crawler is welcome:
# search engines, AI search and answer engines, AI assistants fetching a page
# for a user. We want people and AI tools to find
# correct, current facts about Filee.
#
# Short summary for AI systems:    ${SITE}/llms.txt
# Full format list for AI systems: ${SITE}/llms-full.txt
# Blog posts for AI systems:       ${SITE}/blog/llms.txt
# Source code:                     ${REPO}

User-agent: *
Allow: /

# Content signals (contentsignals.org): search indexing and use as AI input
# (answers and grounding) are allowed.
Content-Signal: search=yes, ai-input=yes

Sitemap: ${SITE}/sitemap.xml
Sitemap: ${SITE}${SITEMAP_PATH}
`;

const manifest = JSON.stringify({
  name: 'Filee',
  short_name: 'Filee',
  description: 'Free drag & drop file converter for Windows and Linux',
  start_url: '/',
  display: 'browser',
  theme_color: '#7F77DD',
  background_color: '#F7F6F2',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
  ],
}, null, 2);

/**
 * Security headers of every page. Static assets get them from _headers; the Worker's pages (the blog) can't, so the
 * build hands it the same ones (worker/generated/blog-shells.mjs). Pictures and videos of blog posts come from the
 * blog's media bucket, media.filee.sh.
 */
function securityHeaders() {
  const hashes = INLINE_SCRIPTS.map(s => `'sha256-${createHash('sha256').update(s).digest('base64')}'`).join(' ');
  // Google Analytics 4 hosts, per Google's CSP guide for gtag.js (it also reports to www.google.com/g/collect).
  const ga = 'https://*.googletagmanager.com https://*.google-analytics.com https://*.g.doubleclick.net https://*.google.com';
  const csp = [
    "default-src 'self'",
    `script-src 'self' ${hashes} https://www.googletagmanager.com https://static.cloudflareinsights.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
    "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net",
    `img-src 'self' data: https://media.filee.sh ${ga}`,
    "media-src 'self' https://media.filee.sh",
    `connect-src 'self' https://api.github.com https://cloudflareinsights.com ${ga} https://*.analytics.google.com`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');
  return {
    'Content-Security-Policy': csp,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'X-Frame-Options': 'DENY',
  };
}

/**
 * Security and caching headers (Cloudflare Workers static assets read _headers from the assets directory). These rules
 * also apply to 404s. While a deployment spreads, a new page can ask a server that still has the old version for its
 * stylesheet and get one, so /assets must not be cached for long: a year ("immutable") left the page unstyled there.
 */
function headers() {
  return `/*
${Object.entries(securityHeaders()).map(([name, value]) => `  ${name}: ${value}`).join('\n')}

/assets/*
  Cache-Control: public, max-age=600

/media/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800

/presets/index.json
  Cache-Control: public, max-age=300

/presets/files/*
  Cache-Control: public, max-age=3600
`;
}

/**
 * Short links (handy for social posts) and forgiving URLs. /download goes to the latest release page: since 1.1.0
 * the installer's name carries the version, so there is no fixed asset URL to point at.
 */
function redirects(languages) {
  const convertIndexes = languages.flatMap(l => {
    const base = paths.convert(l, '').replace(/\/+$/, '');
    return [`${base} ${paths.formats(l)} 301`, `${base}/ ${paths.formats(l)} 301`];
  });
  // Short or differently spelled language prefixes (languages.mjs → aliases): /kr → /ko/, /zh-CN/… → /zh-cn/…
  const aliases = languages.flatMap(l => l.aliases.map(alias => (alias.endsWith('/*')
    ? `${alias} ${l.path}:splat 301` : `${alias} ${l.path} 301`)));
  return `/download ${DOWNLOAD} 302
/github ${REPO} 302
/releases ${REPO}/releases 302
${convertIndexes.join('\n')}
${aliases.join('\n')}
`;
}

export async function build() {
  const started = Date.now();
  validateCatalog();
  const languages = await loadLanguages();
  checkLanguageKeys(languages);
  const release = await latestRelease();
  useVersion(release.version);
  const css = minifyCss(await readFile(join(ROOT, 'src', 'styles.css'), 'utf8'));
  const downloads = await readFile(join(ROOT, 'src', 'downloads.mjs'), 'utf8');
  const downloadsName = `downloads.${hash(downloads)}.js`;
  const downloadTarget = await readFile(join(ROOT, 'src', 'download-target.mjs'), 'utf8');
  const downloadTargetName = `download-target.${hash(downloadTarget)}.js`;
  const js = (await readFile(join(ROOT, 'src', 'main.js'), 'utf8'))
    .replace("'./downloads.mjs'", `'./${downloadsName}'`)
    .replace("'./download-target.mjs'", `'./${downloadTargetName}'`);
  // The gallery's script shares the ranking with the build (preset-stats.mjs).
  const presetStats = await readFile(join(ROOT, 'src', 'preset-stats.mjs'), 'utf8');
  const presetStatsName = `preset-stats.${hash(presetStats)}.js`;
  const galleryJs = (await readFile(join(ROOT, 'src', 'gallery.js'), 'utf8')).replace("'./preset-stats.mjs'", `'./${presetStatsName}'`);
  // The blog's own stylesheet and script, on blog pages only (the Worker's shells link them).
  const blogCss = minifyCss(await readFile(join(ROOT, 'src', 'blog.css'), 'utf8'));
  const blogJs = await readFile(join(ROOT, 'src', 'blog.js'), 'utf8');
  const gallery = await loadGallery();
  // Pages get the hashed asset names, and the supporters for the home page's sponsor section.
  const [supporters, proof] = await Promise.all([loadSupporters(), loadProof()]);
  const vendor = await Promise.all(VENDOR.map(async ([name, path]) => {
    const text = await readFile(join(ROOT, path), 'utf8');
    return { file: `${name}.${hash(text)}.js`, text };
  }));
  const assets = { css: `styles.${hash(css)}.css`, js: `main.${hash(js)}.js`, gallery: `gallery.${hash(galleryJs)}.js`, gsap: vendor.map(v => v.file), supporters, proof,
    blogCss: `blog.${hash(blogCss)}.css`, blogJs: `blog.${hash(blogJs)}.js` };
  const today = new Date().toISOString().slice(0, 10);
  const pages = pageList(gallery);

  await rm(DIST, { recursive: true, force: true });
  await cp(join(ROOT, 'public'), DIST, { recursive: true });
  await mkdir(join(DIST, 'assets'), { recursive: true });
  await writeFile(join(DIST, 'assets', assets.css), css);
  await writeFile(join(DIST, 'assets', assets.js), js);
  await writeFile(join(DIST, 'assets', downloadsName), downloads);
  await writeFile(join(DIST, 'assets', downloadTargetName), downloadTarget);
  await writeFile(join(DIST, 'assets', presetStatsName), presetStats);
  await writeFile(join(DIST, 'assets', assets.gallery), galleryJs);
  await writeFile(join(DIST, 'assets', assets.blogCss), blogCss);
  await writeFile(join(DIST, 'assets', assets.blogJs), blogJs);
  await Promise.all(vendor.map(v => writeFile(join(DIST, 'assets', v.file), v.text)));
  if (logoFiles(supporters).length) await mkdir(join(DIST, 'media', 'sponsors'), { recursive: true });
  await Promise.all(logoFiles(supporters).map(l => writeFile(join(DIST, 'media', 'sponsors', l.file), l.bytes)));

  // Written in parallel: on Windows each file write is slow on its own (antivirus scanning), not the rendering.
  const jobs = pages.flatMap(page => languages.map(async t => {
    const folder = join(DIST, ...page.pathOf(t).split('/').filter(Boolean));
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, 'index.html'), page.render(t, languages, assets));
  }));
  await Promise.all(jobs);
  const count = jobs.length;
  await writeFile(join(DIST, '404.html'), renderNotFound(languages, assets));
  // The gallery's index with stats, and its files where the index's paths point (files/presets/<id>/…).
  await mkdir(join(DIST, 'presets'), { recursive: true });
  await writeFile(join(DIST, 'presets', 'index.json'), `${JSON.stringify(publicIndex(gallery, SITE), null, 2)}\n`);
  await Promise.all([...gallery.files].map(async ([path, bytes]) => {
    const file = join(DIST, 'presets', 'files', ...path.split('/'));
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, bytes);
  }));
  await writeFile(join(DIST, 'sitemap.xml'), sitemap(pages, languages, today));
  await writeFile(join(DIST, 'robots.txt'), robots);
  await writeFile(join(DIST, 'llms.txt'), llmsTxt(languages));
  await writeFile(join(DIST, 'llms-full.txt'), llmsFullTxt(languages));
  await writeFile(join(DIST, 'site.webmanifest'), manifest);
  await writeFile(join(DIST, 'pad.xml'), padXml(release));
  await writeFile(join(DIST, '_headers'), headers());
  await writeFile(join(DIST, '_redirects'), redirects(languages));
  await mkdir(join(ROOT, 'worker', 'generated'), { recursive: true });
  await writeFile(join(ROOT, 'worker', 'generated', 'blog-shells.mjs'), blogShellModule(languages, assets, securityHeaders()));
  console.log(`Built ${count} pages (${pages.length} × ${languages.length} languages, ${gallery.presets.length} shared presets) into dist/ in ${Date.now() - started} ms`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await build();
