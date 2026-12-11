// Tells search engines that take IndexNow (Bing, which also feeds ChatGPT search and Copilot, Naver, Yandex, Seznam)
// about every page in the sitemap right after a deploy, instead of waiting for their next crawl.
// The key file public/<key>.txt proves the site is ours. The blog's own URLs are sent by Filee-Admin as posts change.
// Usage:
//   node indexnow.mjs          the freshly built dist/sitemap.xml ("npm run deploy" runs this after wrangler)
//   node indexnow.mjs --live   the sitemap filee.sh serves now (.github/workflows/indexnow.yml, after Workers Builds)

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const KEY = '6f34f822f66888d37ba3dafc497100ab';
const HOST = 'filee.sh';

const live = process.argv.includes('--live');
const sitemap = live
  ? await fetch(`https://${HOST}/sitemap.xml`, { headers: { 'Cache-Control': 'no-cache' } }).then(r => {
      if (!r.ok) throw new Error(`sitemap.xml: ${r.status} ${r.statusText}`);
      return r.text();
    })
  : await readFile(join(import.meta.dirname, 'dist', 'sitemap.xml'), 'utf8');
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).filter(url => new URL(url).host === HOST);

const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
});
// 200 and 202 mean accepted; anything else is reported but does not fail the deploy.
console.log(`IndexNow: ${urlList.length} URLs → ${response.status} ${response.statusText}`);
