// The sponsors page (/sponsors/, /ko/sponsors/, …): who supports Filee, what each of them gave ("Device provided" is a
// product, not money) and how their product works. One entry per company in ENTRIES; the texts are in
// sponsors-texts.mjs. The logos come from sponsors.json in the Filee repository (sponsors.mjs), as on the home page;
// the logos there, in the app and in the READMEs all lead here, so the referral link and its disclosure are only here.

import { SITE, alternatesOf, breadcrumbs, downloadCard, escape, icon, paths, renderDocument, sponsorUrl } from './layout.mjs';
import { fill, vars } from './catalog.mjs';
import { md } from './cli-page.mjs';
import { sponsorLogo } from './sponsors.mjs';
import { TEXTS } from './sponsors-texts.mjs';

/**
 * The companies on the page. `referral`: the link pays Filee a commission, which is said right under the button.
 * `offer`: { code } shows the visitors' discount (the entry's `offer` text), with the code when one must be typed in;
 * null hides it. Only set it after trying it in the shop's cart: on 2026-12-31 neither the link nor the code
 * LEMONKNIFE took anything off at OneMira ("isn't a valid code").
 */
const ENTRIES = [
  { id: 'onemira', name: 'OneMira', url: 'https://onemira.com/LEMONKNIFE', referral: true, offer: null },
];

function entry(t, x, e, supporters) {
  const own = x[e.id];
  const together = own.together.replace('{wav}', SITE + paths.convert(t, 'wav-to-mp3')).replace('{md}', SITE + paths.convert(t, 'md-to-pdf'));
  const logo = sponsorLogo(supporters, e.name);
  const offer = e.offer
    ? `<p class="sponsor-offer"><b>${escape(x.offerTitle)}</b><span>${escape(own.offer)}</span>${e.offer.code ? `<code>${escape(e.offer.code)}</code>` : ''}</p>`
    : '';
  return `<article class="sponsor-entry" id="${e.id}">
      <div class="sponsor-top" data-reveal>
        <div>
          <p class="tags"><span class="tag tag-optional">${escape(x.sponsor)}</span><span class="tag tag-builtin">${escape(x.device)}</span></p>
          <h2${logo ? ' class="sponsor-logo"' : ''}>${logo || escape(e.name)}</h2>
          <p class="lead">${escape(own.lead)}</p>
          ${offer}
          <p class="cta"><a class="btn btn-ghost" href="${escape(e.url)}" rel="sponsored noopener" target="_blank"><span>${escape(x.visit.replace('{name}', e.name))}</span></a></p>
          ${e.referral ? `<p class="cta-note">${escape(x.referral)}</p>` : ''}
        </div>
        <table class="engine-table sponsor-facts"><tbody>${own.facts.map(([name, text]) => `<tr><th scope="row">${escape(name)}</th><td>${escape(text)}</td></tr>`).join('')}</tbody></table>
      </div>
      <h3>${escape(x.how)}</h3>
      <ol class="steps">${own.how.map(([name, text], i) => `<li class="step" data-reveal style="--i:${i}"><span class="step-number">${i + 1}</span><h4>${escape(name)}</h4><p>${escape(text)}</p></li>`).join('')}</ol>
      <div class="sponsor-notes">
        <div class="details-copy" data-reveal><h3>${escape(x.tried)}</h3><ul class="checks">${own.tried.map(p => `<li>${icon('info')}<span>${escape(p)}</span></li>`).join('')}</ul></div>
        <div class="details-copy" data-reveal><h3>${escape(x.together)}</h3><p>${md(together)}</p></div>
      </div>
    </article>`;
}

export function renderSponsorsPage(t, languages, assets) {
  const x = TEXTS[t.lang];
  const alternates = alternatesOf(languages, paths.sponsors);
  const crumbs = breadcrumbs(t, [
    { name: t.common.home, path: paths.home(t) },
    { name: x.h1, path: alternates[t.lang] },
  ]);
  const main = `
  <section class="page-hero page-hero-wide">
    <div class="page-hero-copy">
      ${crumbs.html}
      <h1>${escape(x.h1)}</h1>
      <p class="lead">${escape(x.lead)}</p>
    </div>
  </section>

  <section class="section section-tight">
    ${ENTRIES.map(e => entry(t, x, e, assets.supporters)).join('\n    ')}
  </section>

  <section class="section section-tight" id="tags">
    <div class="details-copy" data-reveal>
      <h2>${escape(x.rulesTitle)}</h2>
      <ul class="checks">${x.rules.map(p => `<li>${icon('check')}<span>${md(p)}</span></li>`).join('')}</ul>
      <p class="cta"><a class="btn btn-primary" href="${sponsorUrl(t)}" rel="noopener"><span>${escape(x.become)}</span></a></p>
    </div>
  </section>

  ${downloadCard(t, { title: t.download.title, text: fill(t.download.text, vars(t.lang)), button: t.download.button })}`;
  const page = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: x.title,
    description: x.description,
    url: SITE + alternates[t.lang],
    inLanguage: t.htmlLang,
  };
  return renderDocument({ t, languages, assets, title: x.title, description: x.description, alternates, jsonLd: [page, crumbs.ld], main });
}
