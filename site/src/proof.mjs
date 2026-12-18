// The proof strip under the hero's lead: GitHub stars, release downloads, formats and languages. Stars and downloads
// are read from the GitHub API at build time (GITHUB_TOKEN / GH_TOKEN when set, for the higher rate limit); a number
// that can't be read is left out, so the strip never shows a made-up figure.

import { escape } from './layout.mjs';

const API = 'https://api.github.com/repos/KnifeLemon/Filee';

async function getJson(url) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const response = await fetch(url, {
    headers: { Accept: 'application/vnd.github+json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

/** { stars, downloads }: each a number, or null when GitHub couldn't be read. Downloads add up every release asset. */
export async function loadProof() {
  const [stars, downloads] = await Promise.all([
    getJson(API).then(repo => repo.stargazers_count ?? null),
    (async () => {
      let total = 0;
      for (let page = 1; page <= 10; page++) {
        const releases = await getJson(`${API}/releases?per_page=100&page=${page}`);
        for (const r of releases) for (const a of r.assets ?? []) total += a.download_count ?? 0;
        if (releases.length < 100) return total;
      }
      return total;
    })(),
  ].map(p => p.catch(error => { console.warn(`proof: ${error.message}`); return null; })));
  return { stars, downloads };
}

/** 37342 → "37K+" (en), "3.7만+" (ko): rounded down, so the "+" stays true. */
export const atLeast = (n, lang) =>
  `${new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1, roundingMode: 'floor' }).format(n)}+`;

/** The strip: one item per known number. */
export function proofStrip(t, { stars, downloads }, formatCount, languageCount) {
  const items = [
    stars > 0 && [atLeast(stars, t.lang), t.proof.stars],
    downloads > 0 && [atLeast(downloads, t.lang), t.proof.downloads],
    [formatCount, t.proof.formats],
    [String(languageCount), t.proof.languages],
  ].filter(Boolean);
  return `<ul class="proof" data-reveal>${items.map(([n, what]) =>
    `<li><strong>${escape(n)}</strong> <span>${escape(what)}</span></li>`).join('')}</ul>`;
}
