// Home page: one static page per language (SEO: real URLs, hreflang, structured data, no client-side rendering).
// Texts come from i18n/<lang>.json, every format fact and count from catalog.mjs.

import {
  CATEGORIES, DEMO_DONUTS, ENGINES, FAQ, MARQUEE, PAIRS, VERSION, L, countFormats, enginesOf, fill, label, pairSlug, vars,
} from './catalog.mjs';
import {
  DOWNLOAD, REPO, SITE, alternatesOf, brandLogo, downloadCard, engineBadge, escape, icon, pairLinks, paths, renderDocument,
} from './layout.mjs';
import { NOBODY, heroSponsors, supportersSection } from './sponsors.mjs';
import { LANGUAGE, LANGUAGES } from './languages.mjs';
import { proofStrip } from './proof.mjs';
import { md, terminal } from './cli-page.mjs';

export { DOWNLOAD, INLINE_SCRIPTS, REPO, SITE } from './layout.mjs';

/** Date the promo video was published (VideoObject.uploadDate); bump when the video is re-rendered. */
const VIDEO_DATE = '2026-10-04';

/** Pixel sizes of the screenshots in public/media/screens (for width/height attributes: no layout shift). */
const SCREEN_SIZES = {
  'engine-setup-en': [560, 953], 'engine-setup-ko': [560, 945], 'preset-popup-ko': [560, 680],
};
const screenSize = name => SCREEN_SIZES[name] ?? [1080, 820];

/**
 * The feature showcase: one clip per t.showcase.items entry, in that order, from public/media/demos
 * (marketing/export.py demos: <clip>.mp4 and its poster <clip>.webp, 720 px square). dark: a <clip>-dark version
 * exists for dark pages.
 */
const SHOWCASE = [{ clip: 'expand', dark: true }, { clip: 'flip' }, { clip: 'browser' }, { clip: 'crop' }];
const CLIP_SIZE = 720;

/**
 * Feature videos: short clips of what Filee can do, kept from release to release, newest release first, each card
 * tagged with the release its feature arrived in (t.featureVideos.since). A release's clips are the app's What's new
 * slides of that release (src/Filee.App/Assets/WhatsNew/latest/slides.json in the app at its tag), in slide order, from
 * public/media/whats-new/<release> (marketing/export.py whats-new latest: <clip>.mp4 and its poster <clip>.webp,
 * 768 × 432, light theme only); their texts are the app's (whats_new.latest.<clip>.title/.text), in
 * t.featureVideos.items[release][clip]. Catch-all slides ("And a little more") are left out.
 * Next release: export its slides, add its entry at the top here and its texts to every i18n/<lang>.json.
 */
const FEATURE_VIDEOS = [
  { release: '2.8', clips: ['shift', 'circle', 'pdf', 'embroidery', 'formats'] },
  { release: '2.7', clips: ['sign', 'raw', 'clean', 'slides', 'formats'] },
  { release: '2.6', clips: ['password', 'dvd', 'captions', 'frames', 'updates', 'formats'] },
  { release: '2.5', clips: ['gallery', 'share', 'trash', 'formats', 'mongolian'] },
  { release: '2.3', clips: ['annotate', 'crop_video', 'sheets', 'fields', 'translate'] },
];
const WIDE_CLIP = [768, 432];

/** The terminal on the home page's automation section (output as the filee command prints it). */
const AUTO_SESSION = [
  '> filee watch . --to pdf --move-originals',
  'Watching D:\\Inbox → PDF, saving to D:\\Inbox\\converted. Press Ctrl+C to stop.',
  'ok    scan-0412.jpg -> converted\\scan-0412.pdf',
  'ok    receipt.heic -> converted\\receipt.pdf',
  'ok    contract.docx -> converted\\contract.pdf',
];

/** One endless marquee row: the chips repeated twice so the CSS loop is seamless. */
function marqueeRow(ids, lang, reverse = false) {
  const chips = ids.map(id => `<span class="chip">${escape(label(id, lang))}</span>`).join('');
  return `<div class="marquee-row${reverse ? ' reverse' : ''}"><div class="marquee-track">${chips}${chips}</div></div>`;
}

/** Plain text of an FAQ answer (placeholders filled). */
const faqAnswer = (item, lang) => fill(L(item.a, lang), vars(lang));

function structuredData(t, languages) {
  const url = SITE + t.path;
  const v = vars(t.lang);
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      '@id': `${SITE}/#app`,
      name: 'Filee',
      alternateName: fill(t.meta.appAlternateName, v),
      url,
      description: fill(t.meta.description, v),
      applicationCategory: 'UtilitiesApplication',
      applicationSubCategory: 'File converter',
      operatingSystem: 'Windows 10, Windows 11, Linux (Ubuntu 22.04+), macOS 13+ (preview)',
      processorRequirements: 'x64, ARM64',
      softwareVersion: VERSION,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      isAccessibleForFree: true,
      license: 'https://opensource.org/licenses/MIT',
      downloadUrl: DOWNLOAD,
      installUrl: DOWNLOAD,
      releaseNotes: `${REPO}/releases`,
      codeRepository: REPO,
      image: `${SITE}/media/og-${t.media}.jpg`,
      screenshot: t.gallery.shots.map(s => `${SITE}/media/screens/${s.src}.webp`),
      // What Filee converts, from the catalog (schema.org has no "supported formats" property for software).
      featureList: [
        ...t.features.items.map(f => fill(f.title, v)),
        ...CATEGORIES.map(c => `${L(c.name, t.lang)}: ${c.formats.slice(0, 12).map(f => f.display ?? f.label).join(', ')}${c.formats.length > 12 ? ', …' : ''}`),
      ],
      keywords: t.meta.keywords,
      inLanguage: languages.map(l => l.htmlLang),
      author: { '@type': 'Person', name: 'KnifeLemon', url: 'https://github.com/KnifeLemon' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: t.video.title,
      description: t.video.caption,
      thumbnailUrl: `${SITE}/media/poster-${t.media}.jpg`,
      contentUrl: `${SITE}/media/promo-${t.media}.mp4`,
      uploadDate: VIDEO_DATE,
      duration: 'PT27S',
      inLanguage: LANGUAGE[t.media].htmlLang, // the video is in this language
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: t.htmlLang,
      mainEntity: FAQ.map(item => ({
        '@type': 'Question',
        name: L(item.q, t.lang),
        acceptedAnswer: { '@type': 'Answer', text: faqAnswer(item, t.lang) },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Filee',
      url: SITE + '/',
      inLanguage: t.htmlLang,
    },
  ];
}

function demoFiles(t) {
  return t.demo.files.map((file, i) => {
    const kind = { image: 'image', video: 'video' }[file.profile] ?? 'doc';
    return `
          <li><button class="file" type="button" data-index="${i}" aria-label="${escape(file.name)}">
            <span class="file-icon" data-kind="${kind}" data-type="${file.type}"><b>${file.type.toUpperCase()}</b></span>
            <span class="file-name">${escape(file.name)}</span>
          </button></li>`;
  }).join('');
}

/** Category cards linking into the format catalog. */
function categoryCards(t) {
  const catalog = paths.formats(t);
  return `<ul class="cat-grid">${CATEGORIES.map((c, i) => {
    const engines = enginesOf(c.id);
    return `<li data-reveal style="--i:${i % 4}"><a class="cat-card" href="${catalog}#${c.id}" style="--cat:${c.color}">
      ${icon(c.icon, 'cat-icon')}
      <span class="cat-name">${escape(L(c.name, t.lang))}</span>
      <span class="cat-count">${escape(fill(t.formats.count, { _lang: t.lang, n: countFormats(c.formats) }))}</span>
      <span class="cat-sample">${escape(c.formats.filter(f => !f.raw).slice(0, 6).map(f => f.label).join(' · '))}</span>
      <span class="cat-tags">${engines.map(e => engineBadge(t, e, ENGINES)).join('')}</span>
    </a></li>`;
  }).join('')}</ul>`;
}

/**
 * A looping clip with its poster and a play/pause button. main.js (setupClips) gives the video its source only when it
 * scrolls into view; without JavaScript the poster shows. dark: a <media>-dark version exists for dark pages.
 */
function clip({ media, label, play, dark = false, size: [width, height] = [CLIP_SIZE, CLIP_SIZE], className = '' }) {
  return `<div class="clip${className ? ` ${className}` : ''}" data-clip>
            <video muted loop playsinline preload="none" width="${width}" height="${height}" aria-label="${escape(label)}" data-src="${media}.mp4"${dark ? ` data-src-dark="${media}-dark.mp4"` : ''}></video>
            <picture class="clip-poster">${dark ? `<source srcset="${media}-dark.webp" media="(prefers-color-scheme: dark)">` : ''}<img src="${media}.webp" alt="" width="${width}" height="${height}" loading="lazy" decoding="async"></picture>
            <button class="clip-toggle" type="button" aria-label="${escape(play)}" hidden>${icon('play', 'icon icon-play')}${icon('pause', 'icon icon-pause')}</button>
          </div>`;
}

/**
 * "What Filee can do": the showcase rows, copy beside a looping clip. Without JavaScript the posters show; main.js
 * attaches each video's source only when it scrolls into view and loads GSAP (assets.gsap) for the scroll motion.
 */
function showcase(t, assets) {
  const s = t.showcase;
  if (s.items.length !== SHOWCASE.length) throw new Error(`showcase: ${s.items.length} texts for ${SHOWCASE.length} clips`);
  const keys = text => escape(text).replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');
  const rows = SHOWCASE.map(({ clip: name, dark }, i) => {
    const item = s.items[i];
    const media = `/media/demos/${name}`;
    return `
      <li class="feature" data-feature>
        <span class="feature-index" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <div class="feature-copy">
          <h3>${escape(item.title)}</h3>
          <p>${escape(item.text)}</p>
          <p class="feature-hint">${keys(item.hint)}</p>
        </div>
        <div class="feature-media">
          ${clip({ media, label: item.alt, play: s.play, dark })}
        </div>
      </li>`;
  }).join('');
  return `<section class="section showcase" id="showcase" data-showcase data-clips data-gsap="${assets.gsap.map(name => `/assets/${name}`).join(' ')}" data-play="${escape(s.play)}" data-pause="${escape(s.pause)}">
    <header class="section-head" data-reveal>
      <p class="eyebrow">${escape(s.eyebrow)}</p>
      <h2>${escape(s.title)}</h2>
      <p>${escape(s.lead)}</p>
    </header>
    <div class="showcase-body">
      <div class="showcase-rail" aria-hidden="true"><i></i></div>
      <ol class="showcase-list">${rows}
      </ol>
    </div>
  </section>`;
}

/** Feature videos (FEATURE_VIDEOS): every release's clips as cards, newest first, each tagged with its release. */
function featureVideos(t) {
  const w = t.featureVideos;
  const texts = Object.entries(w.items).flatMap(([release, clips]) => Object.keys(clips).map(name => `${release}/${name}`));
  const shown = FEATURE_VIDEOS.flatMap(({ release, clips }) => clips.map(name => `${release}/${name}`));
  if (texts.join() !== shown.join()) throw new Error(`featureVideos: texts for ${texts.join(', ')}; clips ${shown.join(', ')}`);
  const cards = FEATURE_VIDEOS.flatMap(({ release, clips }) => clips.map(name => ({ release, name, item: w.items[release][name] })))
    .map(({ release, name, item }, i) => `
      <li class="news-card" data-reveal data-release="${release}" style="--i:${i % 3}">
        ${clip({ media: `/media/whats-new/${release}/${name}`, label: item.title, play: t.showcase.play, size: WIDE_CLIP, className: 'clip-wide' })}
        <p class="news-since"><span class="tag tag-release">${escape(fill(w.since, { _lang: t.lang, release }))}</span></p>
        <h3>${escape(item.title)}</h3>
        <p>${escape(item.text)}</p>
      </li>`).join('');
  return `<section class="section feature-videos" id="feature-videos" data-clips data-play="${escape(t.showcase.play)}" data-pause="${escape(t.showcase.pause)}">
    <header class="section-head" data-reveal>
      <h2>${escape(w.title)}</h2>
      <p>${escape(w.lead)}</p>
    </header>
    <div class="clip-filter" role="group" aria-label="${escape(w.filter)}" data-clip-filter hidden>
      ${['', ...FEATURE_VIDEOS.map(v => v.release)].map(release => `<button class="btn btn-ghost btn-small" type="button" data-release="${release}" aria-pressed="${!release}">${escape(release || w.all)}</button>`).join('')}
    </div>
    <ul class="news-grid">${cards}
    </ul>
    <p class="clip-more" data-clip-more hidden><button class="btn btn-ghost" type="button">${escape(w.showAll)}</button></p>
  </section>`;
}

/** HWP section checklist: the HWP routes from the catalog plus the layout note. */
function hwpPoints(t) {
  const hwp = CATEGORIES.find(c => c.id === 'hwp');
  const { sep } = t.list;
  const route = r => `${r.from.map(id => label(id, t.lang)).join(sep)} → ${r.to.map(id => label(id, t.lang)).join(sep)}`;
  return [...hwp.routes.map(route), t.hwp.quality];
}

/** "Convert [from] to [to]": picks one of the conversion guides (PAIRS). Without JavaScript the form opens the format
 *  catalog; main.js fills the second list for the chosen source and opens the guide. */
function formatFinder(t) {
  const sources = [...new Set(PAIRS.map(p => p.from))];
  const first = PAIRS[0];
  const targets = Object.fromEntries(sources.map(from => [from,
    PAIRS.filter(p => p.from === from).map(p => [label(p.to, t.lang), paths.convert(t, pairSlug(p))])]));
  const option = (value, text, selected) => `<option value="${escape(value)}"${selected ? ' selected' : ''}>${escape(text)}</option>`;
  return `<form class="finder" action="${paths.formats(t)}" data-finder data-reveal>
        <p class="finder-title" id="finder-title">${escape(t.finder.title)}</p>
        <div class="finder-row" role="group" aria-labelledby="finder-title">
          <label><span class="sr-only">${escape(t.finder.from)}</span><select name="from" data-finder-from>${sources.map(f => option(f, label(f, t.lang), f === first.from)).join('')}</select></label>
          <span class="finder-arrow" aria-hidden="true">→</span>
          <label><span class="sr-only">${escape(t.finder.to)}</span><select name="to" data-finder-to>${targets[first.from].map(([text, href]) => option(href, text, false)).join('')}</select></label>
          <button class="btn btn-ghost" type="submit">${escape(t.finder.go)}</button>
        </div>
        <script type="application/json" data-finder-targets>${JSON.stringify(targets).replaceAll('<', '\\u003c')}</script>
      </form>`;
}

/** Renders the home page for language t; languages lists every translation (for links and hreflang). */
export function renderPage(t, languages, assets) {
  const v = vars(t.lang);
  const f = text => fill(text, v);
  const alternates = alternatesOf(languages, paths.home);
  const demoData = {
    files: t.demo.files, center: t.demo.center,
    donuts: Object.fromEntries(Object.entries(DEMO_DONUTS).map(([key, d]) => [key, d.items])),
    done: t.demo.done, cancelled: t.demo.cancelled, close: t.demo.close, hintTouch: t.demo.hintTouch,
  };
  const half = Math.ceil(MARQUEE.length / 2);
  const popular = PAIRS.filter(p => p.popular);
  const hwpGuides = ['hwp-to-pdf', 'hwp-to-docx', 'hwpx-to-pdf', 'hwp-to-hwpx', 'docx-to-hwpx', 'pdf-to-hwpx']
    .map(slug => PAIRS.find(p => `${p.from}-to-${p.to}` === slug)).filter(Boolean);

  const extraHead = `<meta property="og:video" content="${SITE}/media/promo-${t.media}.mp4">
<meta property="og:video:type" content="video/mp4">
<meta property="og:video:width" content="1280">
<meta property="og:video:height" content="720">
<link rel="preload" as="image" href="/media/poster-${t.media}.jpg" fetchpriority="low">`;

  const main = `
  <section class="hero">
    <div class="hero-copy">
      <a class="badge" href="${REPO}/releases/latest" rel="noopener" data-reveal>${escape(f(t.hero.badge))}</a>
      <h1 class="hero-title"><span class="kicker">${escape(f(t.hero.kicker))}</span> ${t.hero.title.map((w, i) => `<span class="word" style="--i:${i}">${escape(w)}</span>`).join(' ')}</h1>
      <p class="lead" data-reveal>${escape(f(t.hero.lead))}</p>
      <div class="cta" data-reveal>
        <a class="btn btn-primary btn-large" href="#download">${icon('download')}<span>${escape(t.hero.download)}</span></a>
        <a class="btn btn-ghost btn-large" href="${paths.formats(t)}">${icon('stack')}<span>${escape(f(t.hero.formats))}</span></a>
      </div>
      <p class="cta-note" data-reveal><span data-version></span>${escape(t.hero.downloadNote)}</p>
      ${heroSponsors(t, assets.supporters ?? NOBODY)}
    </div>

    <div class="demo" data-demo aria-label="${escape(t.demo.label)}">
      <div class="demo-window">
        <div class="demo-titlebar"><span class="folder" aria-hidden="true"></span><span>${escape(t.demo.label)}</span><span class="demo-controls" aria-hidden="true"><i></i><i></i><i></i></span></div>
        <ul class="demo-files">${demoFiles(t)}
        </ul>
        <div class="demo-output">
          <p class="demo-output-title">${escape(t.demo.output)}</p>
          <ul class="demo-results" aria-live="polite"><li class="demo-empty">${escape(t.demo.empty)}</li></ul>
        </div>
        <p class="demo-hint"><kbd>Ctrl</kbd><span class="plus">+</span><span data-hint>${escape(t.demo.hint)}</span></p>
      </div>
      <p class="sr-only">${escape(t.demo.keyboard)}</p>
    </div>

    ${proofStrip(t, assets.proof ?? {}, v.formatCount, LANGUAGES.length)}

    ${formatFinder(t)}
  </section>

  <section class="section" id="how">
    <header class="section-head" data-reveal><h2>${escape(t.how.title)}</h2></header>
    <ol class="steps">
      ${t.how.steps.map((step, i) => `<li class="step" data-reveal style="--i:${i}"><span class="step-number">${i + 1}</span><h3>${escape(step.title)}</h3><p>${escape(step.text)}</p></li>`).join('')}
    </ol>
  </section>

  <section class="section video-section" id="video">
    <header class="section-head" data-reveal>
      <h2>${escape(t.video.title)}</h2>
      <p>${escape(t.video.caption)}</p>
    </header>
    <div class="video-frame" data-reveal>
      <video class="promo" data-src="/media/promo-${t.media}.mp4" poster="/media/poster-${t.media}.jpg" muted playsinline loop controls preload="none" width="1280" height="720" aria-label="${escape(t.video.title)}"></video>
    </div>
  </section>

  ${showcase(t, assets)}

  ${featureVideos(t)}

  <section class="section" id="features">
    <header class="section-head" data-reveal><h2>${escape(t.features.title)}</h2></header>
    <ul class="bento">
      ${t.features.items.map((item, i) => `<li class="card" data-reveal data-tilt style="--i:${i}">${icon(item.icon, 'card-icon')}<h3>${escape(f(item.title))}</h3><p>${escape(f(item.text))}</p></li>`).join('')}
    </ul>
  </section>

  <section class="section" id="formats">
    <header class="section-head" data-reveal><h2>${escape(f(t.formats.title))}</h2><p>${escape(f(t.formats.lead))}</p></header>
    <div class="marquee" aria-hidden="true">
      ${marqueeRow(MARQUEE.slice(0, half), t.lang)}
      ${marqueeRow(MARQUEE.slice(half), t.lang, true)}
    </div>
    ${categoryCards(t)}
    <div class="popular" data-reveal>
      <h3>${escape(t.formats.popular)}</h3>
      ${pairLinks(t, popular)}
      <p class="more-link"><a href="${paths.formats(t)}">${escape(f(t.formats.catalog))} ${icon('arrow')}</a></p>
    </div>
  </section>

  <section class="section hwp" id="hwp">
    <div class="hwp-copy" data-reveal>
      <p class="eyebrow">${escape(t.hwp.eyebrow)}</p>
      <h2>${escape(t.hwp.title)}</h2>
      <p>${escape(t.hwp.text)}</p>
      <ul class="checks">${hwpPoints(t).map(p => `<li>${icon('check')}<span>${escape(p)}</span></li>`).join('')}</ul>
      <p class="guides-label">${escape(t.hwp.guides)}</p>
      ${pairLinks(t, hwpGuides)}
    </div>
    <div class="hwp-visual" data-reveal aria-hidden="true">
      <div class="doc doc-docx"><i class="doc-head"></i><i class="doc-title"></i><i class="doc-table"></i><i class="doc-lines"></i><b>DOCX</b></div>
      <div class="doc-arrow">${icon('arrow')}</div>
      <div class="doc doc-hwpx"><i class="doc-head"></i><i class="doc-title"></i><i class="doc-table"></i><i class="doc-lines"></i><b>HWPX</b></div>
    </div>
  </section>

  <section class="section auto" id="automation">
    <div class="auto-copy" data-reveal>
      <p class="eyebrow">${escape(t.auto.eyebrow)}</p>
      <h2>${escape(t.auto.title)}</h2>
      <p>${escape(t.auto.text)}</p>
      <ul class="checks">${t.auto.points.map(p => `<li>${icon('check')}<span>${md(f(p))}</span></li>`).join('')}</ul>
      <p class="more-link"><a href="${paths.cli(t)}">${escape(t.auto.guide)} ${icon('arrow')}</a></p>
    </div>
    <div class="auto-visual" data-reveal>
      ${terminal(AUTO_SESSION, t.auto.terminal, 'D:\\Inbox>')}
    </div>
  </section>

  <section class="section" id="gallery">
    <header class="section-head" data-reveal><h2>${escape(t.gallery.title)}</h2><p>${escape(t.gallery.lead)}</p></header>
    <div class="gallery" data-reveal>
      ${t.gallery.shots.map(s => {
        const [w, h] = screenSize(s.src);
        return `<figure><div class="shot${w < 1000 ? ' shot-dialog' : ''}"><img src="/media/screens/${s.src}.webp" alt="${escape(s.alt)}" width="${w}" height="${h}" loading="lazy" decoding="async"></div><figcaption>${escape(s.alt)}</figcaption></figure>`;
      }).join('')}
    </div>
  </section>

  <section class="section" id="faq">
    <header class="section-head" data-reveal><h2>${escape(t.faq.title)}</h2><p>${escape(t.faq.lead)}</p></header>
    <div class="faq" data-reveal>
      ${FAQ.map((item, i) => `<details${i === 0 ? ' open' : ''}><summary><h3>${escape(L(item.q, t.lang))}</h3>${icon('chevron', 'icon faq-chevron')}</summary>
        <div class="faq-answer"><p>${escape(faqAnswer(item, t.lang))}</p>${faqLinks(t, item)}</div></details>`).join('\n      ')}
    </div>
  </section>

  <section class="section" id="specs">
    <header class="section-head" data-reveal><h2>${escape(t.specs.title)}</h2></header>
    <dl class="specs" data-reveal>
      ${t.specs.rows.map(([k, value]) => `<div><dt>${escape(k)}</dt><dd>${escape(f(value))}</dd></div>`).join('')}
    </dl>
  </section>

  ${supportersSection(t, assets.supporters ?? NOBODY)}

  ${downloadCard(t, { title: t.download.title, text: f(t.download.text), button: t.download.button })}`;

  return renderDocument({
    t, languages, assets, alternates, extraHead,
    title: f(t.meta.title), description: f(t.meta.description),
    jsonLd: structuredData(t, languages),
    main,
    scripts: `<script id="demo-data" type="application/json">${JSON.stringify(demoData).replaceAll('<', '\\u003c')}</script>`,
  });
}

function faqLinks(t, item) {
  if (!item.links?.length) return '';
  const pairs = item.links.filter(l => l !== 'formats' && l !== 'cli').map(slug => PAIRS.find(p => `${p.from}-to-${p.to}` === slug));
  const catalog = item.links.includes('formats')
    ? `<p class="more-link"><a href="${paths.formats(t)}">${escape(fill(t.formats.catalog, vars(t.lang)))} ${icon('arrow')}</a></p>` : '';
  const cli = item.links.includes('cli')
    ? `<p class="more-link"><a href="${paths.cli(t)}">${escape(t.auto.guide)} ${icon('arrow')}</a></p>` : '';
  return `${pairLinks(t, pairs)}${catalog}${cli}`;
}

/** The 404 page: every language at once (i18n → notFound), since we can't know which one the visitor reads. */
export function renderNotFound(languages, assets) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>404 · Filee</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/${assets.css}">
</head>
<body class="not-found">
<div class="backdrop" aria-hidden="true"><i></i><i></i><i></i></div>
<main class="not-found-card">
  ${brandLogo('not-found')}
  <p class="not-found-code">404</p>
  ${languages.map(l => {
    const { title, text, home, formats } = l.notFound;
    return `<section lang="${l.htmlLang}"${l.dir ? ` dir="${l.dir}"` : ''}><h1>${escape(title)}</h1><p>${escape(text)}</p><p class="not-found-links"><a class="btn btn-primary" href="${l.path}">${escape(home)}</a> <a class="btn btn-ghost" href="${paths.formats(l)}">${escape(formats)}</a></p></section>`;
  }).join('\n  ')}
</main>
</body>
</html>
`;
}
