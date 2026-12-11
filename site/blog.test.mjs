// Tests of the blog: who is a bot (and which), referrers from AI answers, the body allowlist, the Markdown copy, the
// routes (and that wrangler.jsonc runs the Worker for all of them), the beacon and the pages against an in-memory
// SQLite database with the schema of the spec (node:sqlite stands in for D1). Run after a build (the Worker imports the
// generated shells): node build.mjs && node --test blog.test.mjs (npm run check does both).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LANGUAGES } from './src/languages.mjs';
import { blogPaths, isBlogPath, parseBlogPath, workerFirstPatterns } from './src/blog-paths.mjs';
import { AI_REFERRERS, classifyAgent, cleanHost, deviceOf, fromAi } from './worker/blog-agents.mjs';
import { frontMatter, toMarkdown } from './worker/blog-markdown.mjs';
import { plainText, safeHref, safeMedia, sanitize } from './worker/blog-sanitize.mjs';
import { LIMIT, allow, countEvent, handleBlog, prefersMarkdown, readBeacon } from './worker/blog.mjs';
import worker from './worker/index.mjs';

const sqlite = await import('node:sqlite').catch(() => null);
const EN = LANGUAGES.find(l => l.lang === 'en');
const KO = LANGUAGES.find(l => l.lang === 'ko');

/* ───────── User agents and referrers ───────── */

const UA = {
  chrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  linux: 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
  chromeos: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
  gptbot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)',
  claudebot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
  chatgptUser: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
  claudeUser: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)',
  perplexityUser: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)',
  googlebot: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  bingbot: 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
  yeti: 'Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)',
  curl: 'curl/8.10.1',
  headless: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/142.0.0.0 Safari/537.36',
};

test('user agents: people, AI crawlers, AI answers, search engines and other bots', () => {
  for (const ua of [UA.chrome, UA.iphone, UA.android, UA.mac, UA.linux, UA.chromeos]) assert.equal(classifyAgent(ua).agent, 'human', ua);
  assert.deepEqual(classifyAgent(UA.gptbot), { agent: 'ai_crawler', name: 'GPTBot' });
  assert.deepEqual(classifyAgent(UA.claudebot), { agent: 'ai_crawler', name: 'ClaudeBot' });
  assert.deepEqual(classifyAgent(UA.chatgptUser), { agent: 'ai_answer', name: 'ChatGPT-User' });
  assert.deepEqual(classifyAgent(UA.claudeUser), { agent: 'ai_answer', name: 'Claude-User' });
  assert.deepEqual(classifyAgent(UA.perplexityUser), { agent: 'ai_answer', name: 'Perplexity-User' });
  assert.deepEqual(classifyAgent(UA.googlebot), { agent: 'search_bot', name: 'Googlebot' });
  assert.deepEqual(classifyAgent(UA.bingbot), { agent: 'search_bot', name: 'bingbot' });
  assert.deepEqual(classifyAgent(UA.yeti), { agent: 'search_bot', name: 'Yeti' });
  assert.equal(classifyAgent(UA.curl).agent, 'other_bot');
  assert.equal(classifyAgent(UA.headless).agent, 'other_bot');
  assert.equal(classifyAgent('').agent, 'other_bot');
  assert.equal(classifyAgent(undefined).agent, 'other_bot');
});

test('device classes from the user agent', () => {
  assert.equal(deviceOf(UA.chrome), 'windows');
  assert.equal(deviceOf(UA.iphone), 'ios');
  assert.equal(deviceOf(UA.android), 'android');
  assert.equal(deviceOf(UA.mac), 'macos');
  assert.equal(deviceOf(UA.linux), 'linux');
  assert.equal(deviceOf(UA.chromeos), 'chromeos');
  assert.equal(deviceOf('Something/1.0'), 'other');
});

test('referrer hosts are stored as hosts only, and AI answers are recognised by host or utm_source', () => {
  assert.equal(cleanHost('WWW.Example.COM'), 'example.com');
  assert.equal(cleanHost('https://example.com/path'), '');
  assert.equal(cleanHost('localhost'), '');
  assert.equal(cleanHost('a'.repeat(98) + '.com'), '');
  for (const host of ['chatgpt.com', 'perplexity.ai', 'claude.ai', 'gemini.google.com', 'copilot.microsoft.com', 'chat.deepseek.com']) {
    assert.ok(AI_REFERRERS.includes(host), host);
    assert.equal(fromAi(host, ''), true, host);
  }
  assert.equal(fromAi('www.perplexity.ai', ''), true);
  assert.equal(fromAi('google.com', ''), false);
  assert.equal(fromAi('notchatgpt.com', ''), false);
  assert.equal(fromAi('', 'chatgpt.com'), true);
  assert.equal(fromAi('', 'newsletter'), false);
});

/* ───────── The body allowlist ───────── */

test('the sanitizer drops scripts, handlers, frames, styles and outside media', () => {
  const out = sanitize(`<p onclick="x()" style="color:red">Hi<script>alert(1)</script></p><iframe src="https://evil.test"></iframe>
    <img src="https://evil.test/a.png" onerror="x()"><img src="https://media.filee.sh/posts/a.png" alt="A" width="10" height="5">
    <a href="javascript:alert(1)">bad</a><a href="jav&#x09;ascript:alert(1)">bad2</a><a href="//evil.test">bad3</a>
    <svg><script>x</script></svg><style>p{}</style><object data="x"></object>`);
  assert.doesNotMatch(out, /script|onclick|onerror|style|iframe|evil\.test|javascript|svg|object/i);
  assert.match(out, /<p>Hi<\/p>/);
  assert.match(out, /<img src="https:\/\/media\.filee\.sh\/posts\/a\.png" width="10" height="5" alt="A" loading="lazy" decoding="async">/);
  assert.match(out, /<a>bad<\/a>|bad/);
  assert.equal(safeHref('javascript:alert(1)'), null);
  assert.equal(safeHref('https://example.com/'), 'https://example.com/');
  assert.equal(safeHref('/formats/'), '/formats/');
  assert.equal(safeHref('mailto:hi@example.com'), 'mailto:hi@example.com');
  assert.equal(safeMedia('https://media.filee.sh/x.png'), 'https://media.filee.sh/x.png');
  assert.equal(safeMedia('https://media.filee.sh.evil.test/x.png'), null);
});

test('the sanitizer keeps every allowed element in its allowed form', () => {
  const out = sanitize(`<h1>Top</h1><h2 class="align-center">Two</h2><h3>Three</h3><h5>Five</h5>
    <p class="align-end big">x <b>b</b> <i>i</i> <u>u</u> <del>d</del> <code>c</code> <mark>m</mark> H<sub>2</sub>O x<sup>2</sup><br>y</p>
    <pre class="language-js"><code class="language-js">let a = 1 &lt; 2;</code></pre>
    <blockquote><p>q</p></blockquote><ul><li>a</li></ul><ol><li>b</li></ol><hr>
    <figure><img src="https://media.filee.sh/i.png" alt="i"><figcaption>cap</figcaption></figure>
    <video src="https://media.filee.sh/v.mp4" poster="https://media.filee.sh/p.jpg" autoplay></video>
    <video src="https://evil.test/v.mp4">fallback</video>
    <table><thead><tr><th colspan="2">h</th></tr></thead><tbody><tr><td rowspan="2">1</td><td>2</td></tr></tbody></table>
    <aside class="callout">n</aside><aside class="callout" data-tone="warn">w</aside><aside class="callout" data-tone="loud">l</aside>
    <a href="https://example.com/" target="_blank">out</a><a href="/cli/">in</a>`);
  assert.match(out, /<h2>Top<\/h2><h2 class="align-center">Two<\/h2><h3>Three<\/h3><h4>Five<\/h4>/);
  assert.match(out, /<p class="align-end">x <strong>b<\/strong> <em>i<\/em> <u>u<\/u> <s>d<\/s> <code>c<\/code> <mark>m<\/mark> H<sub>2<\/sub>O x<sup>2<\/sup><br>y<\/p>/);
  assert.match(out, /<pre class="language-js" tabindex="0"><code class="language-js">let a = 1 &lt; 2;<\/code><\/pre>/);
  assert.match(out, /<blockquote><p>q<\/p><\/blockquote><ul><li>a<\/li><\/ul><ol><li>b<\/li><\/ol><hr>/);
  assert.match(out, /<figure><img src="https:\/\/media\.filee\.sh\/i\.png" alt="i" loading="lazy" decoding="async"><figcaption>cap<\/figcaption><\/figure>/);
  assert.match(out, /<video src="https:\/\/media\.filee\.sh\/v\.mp4" controls preload="metadata" poster="https:\/\/media\.filee\.sh\/p\.jpg"><\/video>/);
  assert.doesNotMatch(out, /fallback|autoplay/);
  assert.match(out, /<div class="table-wrap" tabindex="0"><table><thead><tr><th colspan="2">h<\/th><\/tr><\/thead><tbody><tr><td rowspan="2">1<\/td><td>2<\/td><\/tr><\/tbody><\/table><\/div>/);
  assert.match(out, /<aside class="callout" data-tone="info">n<\/aside><aside class="callout" data-tone="warn">w<\/aside><aside class="callout" data-tone="info">l<\/aside>/);
  assert.match(out, /<a href="https:\/\/example\.com\/" rel="noopener">out<\/a><a href="\/cli\/">in<\/a>/);
});

test('the sanitizer closes what a body leaves open and ignores stray closing tags', () => {
  assert.equal(sanitize('<p><strong>a</p></div></article><p>b'), '<p><strong>a</strong></p><p>b</p>');
  assert.equal(plainText('<p>a &amp; <b>b</b></p><script>x</script>'), 'a & b');
});

/* ───────── Markdown for AI readers ───────── */

const md = html => toMarkdown(sanitize(html), { base: 'https://filee.sh/blog/post/' });

test('Markdown: headings, paragraphs, inline marks and links (absolute)', () => {
  assert.equal(md('<h2>Two</h2><h3>Three</h3><h4>Four</h4>'), '## Two\n\n### Three\n\n#### Four\n');
  assert.equal(md('<p><strong>b</strong> <em>i</em> <s>s</s> <u>u</u> <mark>m</mark> H<sub>2</sub>O x<sup>2</sup> <code>a`b</code></p>'),
    '**b** *i* ~~s~~ u m H2O x2 ``a`b``\n');
  assert.equal(md('<p><a href="/cli/">CLI</a>, <a href="#part">part</a>, <a href="https://example.com/x">x</a>, <a href="mailto:a@b.co">mail</a></p>'),
    '[CLI](https://filee.sh/cli/), [part](https://filee.sh/blog/post/#part), [x](https://example.com/x), [mail](mailto:a@b.co)\n');
  assert.equal(md('<p>a<br>b</p>'), 'a  \nb\n');
  assert.equal(md('<p># not a heading and *not* emphasis</p>'), '\\# not a heading and \\*not\\* emphasis\n');
});

test('Markdown: lists (nested), quotes, rules and callouts', () => {
  assert.equal(md('<ul><li>a</li><li>b<ul><li>c</li></ul></li></ul>'), '- a\n- b\n  - c\n');
  assert.equal(md('<ol><li>one</li><li>two</li></ol>'), '1. one\n2. two\n');
  assert.equal(md('<blockquote><p>q1</p><p>q2</p></blockquote>'), '> q1\n>\n> q2\n');
  assert.equal(md('<p>a</p><hr><p>b</p>'), 'a\n\n---\n\nb\n');
  assert.equal(md('<aside class="callout"><p>Read this.</p></aside>'), '> **Note:** Read this.\n');
  assert.equal(md('<aside class="callout" data-tone="tip"><p>Try.</p></aside>'), '> **Tip:** Try.\n');
  assert.equal(md('<aside class="callout" data-tone="warn"><p>Careful.</p><p>Really.</p></aside>'), '> **Warning:** Careful.\n>\n> Really.\n');
  assert.equal(toMarkdown(sanitize('<aside class="callout" data-tone="tip"><p>x</p></aside>'), { tones: { tip: '팁' } }), '> **팁:** x\n');
});

test('Markdown: code fences keep the language and outgrow backticks inside', () => {
  assert.equal(md('<pre class="language-js"><code class="language-js">const a = 1;\nconst b = 2;</code></pre>'), '```js\nconst a = 1;\nconst b = 2;\n```\n');
  assert.equal(md('<pre><code>no language</code></pre>'), '```\nno language\n```\n');
  assert.equal(md('<pre><code>```\nfenced\n```</code></pre>'), '````\n```\nfenced\n```\n````\n');
  assert.equal(md('<pre><code>a &lt;b&gt; &amp; *c*</code></pre>'), '```\na <b> & *c*\n```\n');
});

test('Markdown: images with alt and absolute media URLs, figures with captions, videos as links', () => {
  assert.equal(md('<p><img src="https://media.filee.sh/posts/a.png" alt="A [cat]"></p>'), '![A \\[cat\\]](https://media.filee.sh/posts/a.png)\n');
  assert.equal(md('<figure><img src="https://media.filee.sh/i.png" alt="i"><figcaption>The <em>caption</em></figcaption></figure>'),
    '![i](https://media.filee.sh/i.png)\n\nThe *caption*\n');
  assert.equal(md('<video src="https://media.filee.sh/v.mp4"></video>'), '[Video](https://media.filee.sh/v.mp4)\n');
});

test('Markdown: tables become GFM tables (header row, escaped pipes, spans padded)', () => {
  assert.equal(md('<table><thead><tr><th>Format</th><th>Engine</th></tr></thead><tbody><tr><td>HEIC</td><td>built in</td></tr><tr><td>a|b</td><td><strong>x</strong><br>y</td></tr></tbody></table>'),
    '| Format | Engine |\n| --- | --- |\n| HEIC | built in |\n| a\\|b | **x** y |\n');
  assert.equal(md('<table><tr><td colspan="2">wide</td></tr><tr><td>1</td><td>2</td></tr></table>'), '| wide |  |\n| --- | --- |\n| 1 | 2 |\n');
});

test('front matter is YAML with quoted strings and a list of sources', () => {
  assert.equal(frontMatter({ title: 'A "quoted": title', language: 'ko', category: undefined, sources: [{ title: 'Spec', url: 'https://example.com/' }], empty: [] }),
    '---\ntitle: "A \\"quoted\\": title"\nlanguage: "ko"\nsources:\n  - title: "Spec"\n    url: "https://example.com/"\nempty: []\n---\n');
});

/* ───────── Routes ───────── */

test('blog paths in every language', () => {
  assert.deepEqual(parseBlogPath('/blog/'), { kind: 'list', lang: 'en' });
  assert.deepEqual(parseBlogPath('/ko/blog/'), { kind: 'list', lang: 'ko' });
  assert.deepEqual(parseBlogPath('/blog'), { kind: 'redirect', lang: 'en', location: '/blog/' });
  assert.deepEqual(parseBlogPath('/zh-cn/blog/hello-world/'), { kind: 'post', lang: 'zh-CN', slug: 'hello-world' });
  assert.deepEqual(parseBlogPath('/blog/hello-world'), { kind: 'redirect', lang: 'en', location: '/blog/hello-world/' });
  assert.deepEqual(parseBlogPath('/ar/blog/hello-world.md'), { kind: 'markdown', lang: 'ar', slug: 'hello-world' });
  assert.deepEqual(parseBlogPath('/ko/blog/index.md'), { kind: 'index-md', lang: 'ko' });
  assert.deepEqual(parseBlogPath('/ja/blog/feed.xml'), { kind: 'feed', lang: 'ja' });
  assert.deepEqual(parseBlogPath('/blog/sitemap.xml'), { kind: 'sitemap', lang: 'en' });
  assert.deepEqual(parseBlogPath('/blog/llms.txt'), { kind: 'llms', lang: 'en' });
  for (const path of ['/ko/blog/sitemap.xml', '/xx/blog/', '/blog/Bad_Slug/', '/blog/a/b/', '/blog/-a/', '/blogs/', '/formats/']) assert.equal(parseBlogPath(path), null, path);
  assert.equal(isBlogPath('/api/blog/beacon'), true);
  assert.equal(blogPaths.post(KO, 'x'), '/ko/blog/x/');
  assert.equal(blogPaths.markdown(EN, 'x'), '/blog/x.md');
});

test('wrangler.jsonc runs the Worker first for every blog path, and only those (plus the preset downloads)', () => {
  const config = JSON.parse(readFileSync(new URL('./wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  assert.deepEqual(config.assets.run_worker_first, ['/presets/download/*', ...workerFirstPatterns()]);
  assert.equal(workerFirstPatterns().length, LANGUAGES.length * 2 + 1);
  assert.ok(config.d1_databases.some(d => d.binding === 'BLOG_DB' && d.database_name === 'filee-blog' && !d.database_id));
});

test('Accept negotiation prefers HTML unless Markdown weighs more', () => {
  assert.equal(prefersMarkdown('text/markdown'), true);
  assert.equal(prefersMarkdown('text/markdown, text/html;q=0.9'), true);
  assert.equal(prefersMarkdown('text/html,application/xhtml+xml,*/*;q=0.8'), false);
  assert.equal(prefersMarkdown('text/html, text/markdown'), false);
  assert.equal(prefersMarkdown('*/*'), false);
  assert.equal(prefersMarkdown(''), false);
  assert.equal(prefersMarkdown('text/markdown;q=0'), false);
});

test('the per-instance cap allows LIMIT events per key and minute', () => {
  const seen = new Map();
  const now = Date.parse('2026-12-09T10:00:10Z');
  for (let i = 0; i < LIMIT; i++) assert.equal(allow('view:1', now, seen), true);
  assert.equal(allow('view:1', now, seen), false);
  assert.equal(allow('view:2', now, seen), true);
  assert.equal(allow('view:1', now + 60_000, seen), true);
});

test('beacons: only known kinds, a real post id and language, a bounded dwell time and a host or attachment as target', () => {
  assert.deepEqual(readBeacon({ post: 3, lang: 'ko', kind: 'view', ref: 'www.ChatGPT.com', utm: '' }), { post: 3, lang: 'ko', kind: 'view', refHost: 'chatgpt.com', fromAi: true });
  assert.deepEqual(readBeacon({ post: 3, lang: 'en', kind: 'read', dwellMs: 99_999_999 }), { post: 3, lang: 'en', kind: 'read', dwellMs: 30 * 60_000 });
  assert.deepEqual(readBeacon({ post: 3, lang: 'en', kind: 'click', target: 'GitHub.com' }), { post: 3, lang: 'en', kind: 'click', target: 'github.com' });
  assert.deepEqual(readBeacon({ post: 3, lang: 'en', kind: 'click', target: 'att:abc_12' }), { post: 3, lang: 'en', kind: 'click', target: 'att:abc_12' });
  for (const bad of [null, {}, { post: 0, lang: 'en', kind: 'view' }, { post: 1, lang: 'xx', kind: 'view' }, { post: 1, lang: 'en', kind: 'bot' },
    { post: '1; DROP TABLE', lang: 'en', kind: 'view' }, { post: 1, lang: 'en', kind: 'read', dwellMs: -1 }, { post: 1, lang: 'en', kind: 'click', target: 'javascript:x' }]) {
    assert.equal(readBeacon(bad), null, JSON.stringify(bad));
  }
});

/* ───────── Pages without a database ───────── */

const ASSETS = { fetch: async () => new Response('<!doctype html><title>404</title>', { status: 404 }) };
const get = (path, env, headers = {}) => worker.fetch(new Request(`https://example.test${path}`, { headers: { 'User-Agent': UA.chrome, ...headers } }), { ASSETS, ...env }, { waitUntil() {} });

test('without a database the blog is empty, not broken; unknown posts are the 404 page', async () => {
  const list = await get('/ko/blog/', {});
  assert.equal(list.status, 200);
  const html = await list.text();
  assert.match(html, /<html lang="ko"/);
  assert.match(html, /아직 올라온 글이 없어요/);
  assert.match(html, /<link rel="canonical" href="https:\/\/filee\.sh\/ko\/blog\/">/);
  assert.match(html, /hreflang="x-default" href="https:\/\/filee\.sh\/blog\/"/);
  assert.equal(list.headers.get('Content-Security-Policy')?.includes('https://media.filee.sh'), true);
  assert.equal((await get('/blog/nothing-here/', {})).status, 404);
  assert.equal((await get('/blog/nothing-here.md', {})).status, 404);
  assert.equal((await get('/blog', {})).headers.get('Location'), '/blog/');
  const feed = await get('/blog/feed.xml', {});
  assert.equal(feed.status, 200);
  assert.match(await feed.text(), /<rss version="2.0"/);
  assert.match(await (await get('/blog/sitemap.xml', {})).text(), /<urlset/);
  assert.match(await (await get('/blog/llms.txt', {})).text(), /No posts are published yet/);
});

test('missing tables give the empty blog; a failing database gives 503, never a 404', async () => {
  const failing = message => ({ prepare: () => ({ bind: () => ({ all: async () => { throw new Error(message); }, run: async () => { throw new Error(message); } }) }) });
  assert.equal((await get('/blog/', { BLOG_DB: failing('D1_ERROR: no such table: posts') })).status, 200);
  const down = await get('/blog/some-post/', { BLOG_DB: failing('D1_ERROR: network connection lost') });
  assert.equal(down.status, 503);
  assert.equal(down.headers.get('Cache-Control'), 'no-store');
  assert.match(await down.text(), /noindex/);
});

/* ───────── Pages from a database (node:sqlite standing in for D1) ───────── */

const SCHEMA = `
CREATE TABLE categories (id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, sort INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE category_i18n (category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE, lang TEXT NOT NULL, name TEXT NOT NULL, PRIMARY KEY (category_id, lang));
CREATE TABLE posts (id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  source_lang TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  visible INTEGER NOT NULL DEFAULT 1, publish_at TEXT, cover_media_id TEXT, author_email TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE post_i18n (post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE, lang TEXT NOT NULL,
  title TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', meta_title TEXT NOT NULL DEFAULT '', meta_description TEXT NOT NULL DEFAULT '',
  body_html TEXT NOT NULL, body_json TEXT, reading_minutes INTEGER NOT NULL DEFAULT 1,
  state TEXT NOT NULL CHECK (state IN ('source','machine','edited')), engine TEXT, model TEXT, updated_at TEXT NOT NULL, PRIMARY KEY (post_id, lang));
CREATE TABLE slug_redirects (old_slug TEXT PRIMARY KEY, post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE);
CREATE TABLE media (id TEXT PRIMARY KEY, r2_key TEXT NOT NULL UNIQUE, name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL,
  width INTEGER, height INTEGER, created_at TEXT NOT NULL, uploaded_by TEXT NOT NULL);
CREATE TABLE post_attachments (post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE, media_id TEXT NOT NULL REFERENCES media(id), sort INTEGER NOT NULL, PRIMARY KEY (post_id, media_id));
CREATE TABLE post_citations (post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE, sort INTEGER NOT NULL, url TEXT NOT NULL, title TEXT NOT NULL DEFAULT '', PRIMARY KEY (post_id, sort));
CREATE TABLE blog_stats (day TEXT NOT NULL, post_id INTEGER NOT NULL, lang TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('view','read','click','bot')),
  ref_host TEXT NOT NULL DEFAULT '', device TEXT NOT NULL DEFAULT '', agent TEXT NOT NULL DEFAULT 'human', agent_name TEXT NOT NULL DEFAULT '',
  from_ai INTEGER NOT NULL DEFAULT 0, target TEXT NOT NULL DEFAULT '', n INTEGER NOT NULL DEFAULT 0, dwell_ms INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, post_id, lang, kind, ref_host, device, agent, agent_name, from_ai, target)) WITHOUT ROWID;`;

/** A D1-shaped wrapper of an in-memory SQLite database. */
function d1() {
  const db = new sqlite.DatabaseSync(':memory:');
  db.exec(SCHEMA);
  const prepare = sql => {
    const statement = db.prepare(sql);
    const bound = params => ({ all: async () => ({ results: statement.all(...params) }), run: async () => statement.run(...params) });
    return { bind: (...params) => bound(params), ...bound([]) };
  };
  return { db, prepare };
}

const PAST = '2026-01-10T09:00:00.000Z';
const LATER = '2026-02-01T09:00:00.000Z';
const FUTURE = '2999-01-01T00:00:00.000Z';

function seed() {
  const D1 = d1();
  const run = (sql, ...params) => D1.db.prepare(sql).run(...params);
  run("INSERT INTO categories VALUES (1, 'guides', 0, ?)", PAST);
  run("INSERT INTO category_i18n VALUES (1, 'en', 'Guides'), (1, 'ko', '가이드')");
  run("INSERT INTO media VALUES ('m1', 'posts/2026/01/x/cover.png', 'cover.png', 'image/png', 1000, 1600, 900, ?, 'a'), ('m2', 'posts/2026/01/x/table.pdf', 'table.pdf', 'application/pdf', 2500000, NULL, NULL, ?, 'a')", PAST, PAST);
  const post = (id, slug, status, visible, publishAt) => run('INSERT INTO posts VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)', id, slug, 'en', status, visible, publishAt, id === 1 ? 'm1' : null, 'a', PAST, LATER);
  post(1, 'public-post', 'published', 1, PAST);
  post(2, 'scheduled-post', 'published', 1, FUTURE);
  post(3, 'hidden-post', 'published', 0, PAST);
  post(4, 'draft-post', 'draft', 1, PAST);
  post(5, 'second-post', 'published', 1, LATER);
  const text = (id, lang, title, body) => run("INSERT INTO post_i18n (post_id, lang, title, summary, body_html, reading_minutes, state, updated_at) VALUES (?, ?, ?, 'Short summary', ?, 3, 'source', ?)", id, lang, title, body, LATER);
  for (const id of [1, 2, 3, 4, 5]) text(id, 'en', `Title ${id}`, `<h2>Part</h2><p>Body ${id} <a href="/cli/">CLI</a></p><table><tr><th>a</th></tr><tr><td>1</td></tr></table>`);
  text(1, 'ko', '제목 1', '<p>본문</p>');
  run("INSERT INTO slug_redirects VALUES ('old-slug', 1)");
  run("INSERT INTO post_attachments VALUES (1, 'm2', 0)");
  run("INSERT INTO post_citations VALUES (1, 0, 'https://www.example.org/spec', 'The spec')");
  return D1;
}

test('only public posts are listed and served, with the rest as 404', { skip: !sqlite && 'node:sqlite is not available' }, async () => {
  const BLOG_DB = seed();
  const list = await (await get('/blog/', { BLOG_DB })).text();
  assert.match(list, /Title 1/);
  assert.match(list, /Title 5/);
  assert.doesNotMatch(list, /Title [234]/);
  assert.match(list, /"@type":"CollectionPage"/);
  for (const slug of ['scheduled-post', 'hidden-post', 'draft-post']) {
    assert.equal((await get(`/blog/${slug}/`, { BLOG_DB })).status, 404, slug);
    assert.equal((await get(`/blog/${slug}.md`, { BLOG_DB })).status, 404, slug);
  }
  assert.equal((await get('/blog/?category=nope', { BLOG_DB })).status, 404);
  assert.equal((await get('/blog/?page=9', { BLOG_DB })).status, 404);
  const category = await (await get('/blog/?category=guides', { BLOG_DB })).text();
  assert.match(category, /<meta name="robots" content="noindex, follow">/); // two posts: a thin listing
});

test('a post page: canonical, hreflang of its translations, JSON-LD, Markdown link, attachments and sources', { skip: !sqlite && 'node:sqlite is not available' }, async () => {
  const BLOG_DB = seed();
  const response = await get('/blog/public-post/', { BLOG_DB });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Vary'), 'Accept');
  const html = await response.text();
  assert.match(html, /<title>Title 1 \| Filee<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/filee\.sh\/blog\/public-post\/">/);
  assert.match(html, /hreflang="ko" href="https:\/\/filee\.sh\/ko\/blog\/public-post\/"/);
  assert.match(html, /hreflang="x-default" href="https:\/\/filee\.sh\/blog\/public-post\/"/);
  assert.doesNotMatch(html, /<link rel="alternate" hreflang="ja"/);
  assert.match(html, /<link rel="alternate" type="text\/markdown" href="https:\/\/filee\.sh\/blog\/public-post\.md">/);
  assert.match(html, /"@type":"BlogPosting"/);
  assert.match(html, /"citation":\[\{"@type":"CreativeWork","url":"https:\/\/www\.example\.org\/spec","name":"The spec"\}\]/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /fetchpriority="high"/);
  assert.match(html, /width="1600" height="900"/);
  assert.match(html, /data-attachment="m2"/);
  assert.match(html, /<a href="https:\/\/www\.example\.org\/spec" rel="nofollow noopener">The spec<\/a><span class="blog-source-host">example\.org<\/span>/);
  assert.match(html, /<div class="table-wrap" tabindex="0">/);
  assert.match(html, /rel="next" href="\/blog\/second-post\/"/);
});

test('the Markdown copy: front matter, body, attachments and sources; also by Accept', { skip: !sqlite && 'node:sqlite is not available' }, async () => {
  const BLOG_DB = seed();
  const response = await get('/blog/public-post.md', { BLOG_DB });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  const text = await response.text();
  assert.match(text, /^---\ntitle: "Title 1"\ndescription: "Short summary"\nlanguage: "en"\nurl: "https:\/\/filee\.sh\/blog\/public-post\/"\npublished: "2026-01-10T09:00:00\.000Z"\nupdated: "2026-02-01T09:00:00\.000Z"\ncategory: "Guides"\nsources:\n  - title: "The spec"\n    url: "https:\/\/www\.example\.org\/spec"\n---\n/);
  assert.match(text, /\n# Title 1\n/);
  assert.match(text, /## Part\n\nBody 1 \[CLI\]\(https:\/\/filee\.sh\/cli\/\)\n\n\| a \|\n\| --- \|\n\| 1 \|/);
  assert.match(text, /## Attachments\n\n- \[table\.pdf\]\(https:\/\/media\.filee\.sh\/posts\/2026\/01\/x\/table\.pdf\) \(2\.5 MB\)/);
  assert.match(text, /## Sources\n\n- \[The spec\]\(https:\/\/www\.example\.org\/spec\)/);
  const negotiated = await get('/blog/public-post/', { BLOG_DB }, { Accept: 'text/markdown' });
  assert.equal(negotiated.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  assert.equal(negotiated.headers.get('Vary'), 'Accept');
  const index = await (await get('/blog/index.md', { BLOG_DB })).text();
  assert.match(index, /\[Title 5\]\(https:\/\/filee\.sh\/blog\/second-post\.md\)/);
  const llms = await (await get('/blog/llms.txt', { BLOG_DB })).text();
  assert.match(llms, /\[Title 1\]\(https:\/\/filee\.sh\/blog\/public-post\.md\)/);
  assert.doesNotMatch(llms, /scheduled-post|hidden-post|draft-post/);
});

test('old slugs redirect once (301)', { skip: !sqlite && 'node:sqlite is not available' }, async () => {
  const BLOG_DB = seed();
  const moved = await get('/blog/old-slug/', { BLOG_DB });
  assert.equal(moved.status, 301);
  assert.equal(moved.headers.get('Location'), '/blog/public-post/');
  assert.equal((await get('/ko/blog/old-slug.md', { BLOG_DB })).headers.get('Location'), '/ko/blog/public-post.md');
});

/* ───────── Posts without a translation in the page's language ───────── */

const JA = JSON.parse(readFileSync(new URL('./i18n/ja.json', import.meta.url), 'utf8')).blog;
const EN_TEXTS = JSON.parse(readFileSync(new URL('./i18n/en.json', import.meta.url), 'utf8')).blog;
const fill = (template, language) => template.replace('{language}', language);
const escapeRe = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** seed() plus post 6, written in Korean only (source language ko, no English). */
function seedWithKoreanOnly() {
  const D1 = seed();
  D1.db.prepare("INSERT INTO posts VALUES (6, 'ko-only', 1, 'ko', 'published', 1, ?, NULL, 'a', ?, ?)").run(PAST, PAST, LATER);
  D1.db.prepare("INSERT INTO post_i18n (post_id, lang, title, summary, body_html, reading_minutes, state, updated_at) VALUES (6, 'ko', '한국어 글', '요약', '<p>한국어 본문</p>', 2, 'source', ?)").run(LATER);
  return D1;
}

test('lists show every public post, untranslated ones in English with a language badge', { skip: !sqlite && 'node:sqlite is not available' }, async () => {
  const BLOG_DB = seed();
  const ja = await (await get('/ja/blog/', { BLOG_DB })).text();
  assert.doesNotMatch(ja, new RegExp(escapeRe(JA.empty)));
  assert.match(ja, /<h2 class="blog-card-title" lang="en" dir="ltr"><a href="\/ja\/blog\/public-post\/">Title 1<\/a><\/h2>/);
  assert.match(ja, /<h2 class="blog-card-title" lang="en" dir="ltr"><a href="\/ja\/blog\/second-post\/">Title 5<\/a><\/h2>/);
  assert.match(ja, /<p class="blog-card-summary" lang="en" dir="ltr">Short summary<\/p>/);
  assert.match(ja, new RegExp(`<span class="blog-card-lang">${escapeRe(fill(JA.fallbackBadge, '英語'))}</span>`));
  assert.match(ja, /"url":"https:\/\/filee\.sh\/blog\/public-post\/","inLanguage":"en"/); // JSON-LD: the canonical page
  // Korean has post 1 translated: no badge on it, a badge on post 5.
  const ko = await (await get('/ko/blog/', { BLOG_DB })).text();
  assert.match(ko, /<h2 class="blog-card-title"><a href="\/ko\/blog\/public-post\/">제목 1<\/a><\/h2>/);
  assert.match(ko, /<h2 class="blog-card-title" lang="en" dir="ltr"><a href="\/ko\/blog\/second-post\/">Title 5<\/a><\/h2>/);
  assert.equal(ko.match(/class="blog-card-lang"/g).length, 1);
  // A category lists them too; the English list has no badges.
  const category = await (await get('/ja/blog/?category=guides', { BLOG_DB })).text();
  assert.match(category, /Title 1/);
  assert.doesNotMatch(category, new RegExp(escapeRe(JA.emptyCategory)));
  assert.doesNotMatch(await (await get('/blog/', { BLOG_DB })).text(), /blog-card-lang/);
  // The feeds stay real translations only.
  assert.doesNotMatch(await (await get('/ja/blog/feed.xml', { BLOG_DB })).text(), /<item>/);
  assert.match(await (await get('/ko/blog/feed.xml', { BLOG_DB })).text(), /<title>제목 1<\/title>/);
});

test('a post without the page language: English text, notice, canonical to English, noindex, hreflang of real translations', { skip: !sqlite && 'node:sqlite is not available' }, async () => {
  const BLOG_DB = seed();
  const response = await get('/ja/blog/public-post/', { BLOG_DB });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<html lang="ja"/);
  assert.match(html, /<article class="blog-post" data-blog-post="1" data-blog-lang="en" lang="en" dir="ltr">/);
  assert.match(html, new RegExp(`<p class="blog-fallback" role="note" lang="ja" dir="ltr">.*<span>${escapeRe(fill(JA.fallbackNotice, '英語'))}</span></p>`));
  assert.match(html, /<h1>Title 1<\/h1>/);
  assert.match(html, /<nav class="crumbs" aria-label="[^"]+" lang="ja" dir="ltr">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/filee\.sh\/blog\/public-post\/">/);
  assert.match(html, /<meta property="og:url" content="https:\/\/filee\.sh\/ja\/blog\/public-post\/">/);
  assert.match(html, /<meta name="robots" content="noindex, follow">/);
  assert.match(html, /hreflang="en" href="https:\/\/filee\.sh\/blog\/public-post\/"/);
  assert.match(html, /hreflang="ko" href="https:\/\/filee\.sh\/ko\/blog\/public-post\/"/);
  assert.doesNotMatch(html, /<link rel="alternate" hreflang="ja"/);
  assert.match(html, /<link rel="alternate" type="text\/markdown" href="https:\/\/filee\.sh\/blog\/public-post\.md">/);
  assert.match(html, /"@type":"BlogPosting","@id":"https:\/\/filee\.sh\/blog\/public-post\/#post"/);
  // The language menu stays on the post in every language.
  assert.match(html, /<a href="\/ja\/blog\/public-post\/" hreflang="ja" lang="ja" aria-current="page">/);
  // A translated page has none of it.
  const ko = await (await get('/ko/blog/public-post/', { BLOG_DB })).text();
  assert.doesNotMatch(ko, /blog-fallback|noindex/);
  assert.match(ko, /<link rel="canonical" href="https:\/\/filee\.sh\/ko\/blog\/public-post\/">/);
  assert.match(ko, /data-blog-lang="ko">/);
});

test('with no English text the post falls back to its source language; the sitemap and llms.txt list real translations only', { skip: !sqlite && 'node:sqlite is not available' }, async () => {
  const BLOG_DB = seedWithKoreanOnly();
  const ja = await (await get('/ja/blog/ko-only/', { BLOG_DB })).text();
  assert.match(ja, /<article class="blog-post" data-blog-post="6" data-blog-lang="ko" lang="ko" dir="ltr">/);
  assert.match(ja, new RegExp(escapeRe(fill(JA.fallbackNotice, '韓国語'))));
  assert.match(ja, /<link rel="canonical" href="https:\/\/filee\.sh\/ko\/blog\/ko-only\/">/);
  assert.match(ja, /hreflang="x-default" href="https:\/\/filee\.sh\/ko\/blog\/ko-only\/"/);
  assert.doesNotMatch(ja, /<link rel="alternate" hreflang="(en|ja)"/);
  const en = await (await get('/blog/ko-only/', { BLOG_DB })).text();
  assert.match(en, new RegExp(escapeRe(fill(EN_TEXTS.fallbackNotice, 'Korean'))));
  assert.match(en, /<meta name="robots" content="noindex, follow">/);
  assert.match(await (await get('/blog/', { BLOG_DB })).text(), new RegExp(`<span class="blog-card-lang">${escapeRe(fill(EN_TEXTS.fallbackBadge, 'Korean'))}</span>`));
  const xml = await (await get('/blog/sitemap.xml', { BLOG_DB })).text();
  assert.match(xml, /<loc>https:\/\/filee\.sh\/ko\/blog\/ko-only\/<\/loc>/);
  assert.doesNotMatch(xml, /<loc>https:\/\/filee\.sh\/(ja\/)?blog\/ko-only\/<\/loc>/);
  assert.doesNotMatch(xml, /<loc>https:\/\/filee\.sh\/ja\/blog\/public-post\/<\/loc>/);
  assert.doesNotMatch(xml, /<loc>https:\/\/filee\.sh\/ja\/blog\/<\/loc>/);
  const llms = await (await get('/blog/llms.txt', { BLOG_DB })).text();
  assert.match(llms, /\[한국어 글\]\(https:\/\/filee\.sh\/ko\/blog\/ko-only\.md\).*\(in Korean\)/);
});

test('the Markdown of a missing language: the shown text with a note, canonical to the shown page; the index links there', { skip: !sqlite && 'node:sqlite is not available' }, async () => {
  const BLOG_DB = seed();
  const response = await get('/ja/blog/public-post.md', { BLOG_DB });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Link'), '<https://filee.sh/blog/public-post/>; rel="canonical"');
  const text = await response.text();
  assert.match(text, /^---\ntitle: "Title 1"\ndescription: "Short summary"\nlanguage: "en"\nurl: "https:\/\/filee\.sh\/blog\/public-post\/"\n/);
  assert.match(text, new RegExp(`\\n---\\n\\n> ${escapeRe(fill(JA.fallbackNotice, '英語'))}\\n\\n# Title 1\\n`));
  assert.match(text, /## Attachments\n/);
  assert.doesNotMatch(await (await get('/blog/public-post.md', { BLOG_DB })).text(), /^> /m);
  const index = await (await get('/ja/blog/index.md', { BLOG_DB })).text();
  assert.match(index, new RegExp(`\\[Title 1\\]\\(https://filee\\.sh/blog/public-post\\.md\\) \\(2026-01-10\\) \\(${escapeRe(fill(JA.fallbackBadge, '英語'))}\\)`));
});

test('counting records the language shown', { skip: !sqlite && 'node:sqlite is not available' }, async () => {
  const BLOG_DB = seed();
  const waits = [];
  const ctx = { waitUntil: p => waits.push(p) };
  const send = (path, headers) => worker.fetch(new Request(`https://example.test${path}`, { headers }), { ASSETS, BLOG_DB }, ctx);
  await send('/ja/blog/public-post/', { 'User-Agent': UA.gptbot });
  await send('/ja/blog/public-post.md', { 'User-Agent': UA.chrome });
  await send('/ko/blog/public-post/', { 'User-Agent': UA.gptbot });
  await Promise.all(waits);
  const rows = BLOG_DB.db.prepare('SELECT lang, kind, target, n FROM blog_stats ORDER BY lang, kind, target').all().map(r => ({ ...r }));
  assert.deepEqual(rows, [
    { lang: 'en', kind: 'bot', target: '', n: 1 },
    { lang: 'en', kind: 'view', target: 'md', n: 1 },
    { lang: 'ko', kind: 'bot', target: '', n: 1 },
  ]);
});

test('sitemap: every public post in every language it has, with alternates and its cover', { skip: !sqlite && 'node:sqlite is not available' }, async () => {
  const xml = await (await get('/blog/sitemap.xml', { BLOG_DB: seed() })).text();
  assert.match(xml, /<loc>https:\/\/filee\.sh\/ko\/blog\/public-post\/<\/loc>/);
  assert.match(xml, /<lastmod>2026-02-01<\/lastmod>/);
  assert.match(xml, /<image:loc>https:\/\/media\.filee\.sh\/posts\/2026\/01\/x\/cover\.png<\/image:loc>/);
  assert.doesNotMatch(xml, /scheduled-post|hidden-post|draft-post/);
  assert.match(xml, /<loc>https:\/\/filee\.sh\/ko\/blog\/<\/loc>/);
  assert.doesNotMatch(xml, /<loc>https:\/\/filee\.sh\/ja\/blog\/<\/loc>/);
});

test('counting: bots on the request (target md for Markdown), people through the beacon, aggregated per day', { skip: !sqlite && 'node:sqlite is not available' }, async () => {
  const BLOG_DB = seed();
  const waits = [];
  const ctx = { waitUntil: p => waits.push(p) };
  const send = (path, headers, init = {}) => worker.fetch(new Request(`https://example.test${path}`, { headers, ...init }), { ASSETS, BLOG_DB }, ctx);
  await send('/blog/public-post/', { 'User-Agent': UA.gptbot });
  await send('/blog/public-post.md', { 'User-Agent': UA.claudeUser });
  await send('/blog/public-post.md', { 'User-Agent': UA.chrome, Referer: 'https://www.perplexity.ai/search?q=x' });
  await send('/blog/public-post/', { 'User-Agent': UA.chrome }); // people are counted by the beacon, not the request
  const beacon = body => send('/api/blog/beacon', { 'User-Agent': UA.iphone, Origin: 'https://example.test' }, { method: 'POST', body: JSON.stringify(body) });
  assert.equal((await beacon({ post: 1, lang: 'en', kind: 'view', ref: 'chatgpt.com' })).status, 204);
  await beacon({ post: 1, lang: 'en', kind: 'view', ref: 'chatgpt.com' });
  await beacon({ post: 1, lang: 'en', kind: 'read', dwellMs: 4000 });
  await beacon({ post: 1, lang: 'en', kind: 'read', dwellMs: 6000 });
  await beacon({ post: 1, lang: 'en', kind: 'click', target: 'att:m2' });
  await beacon({ post: 2, lang: 'en', kind: 'view' }); // scheduled: not public, not counted
  assert.equal((await send('/api/blog/beacon', { 'User-Agent': UA.chrome, Origin: 'https://evil.test' }, { method: 'POST', body: '{}' })).status, 403);
  assert.equal((await send('/api/blog/beacon', { 'User-Agent': UA.chrome }, { method: 'POST', body: 'x'.repeat(3000) })).status, 413);
  await Promise.all(waits);
  const rows = BLOG_DB.db.prepare('SELECT post_id, kind, ref_host, device, agent, agent_name, from_ai, target, n, dwell_ms FROM blog_stats ORDER BY kind, agent, target').all().map(r => ({ ...r }));
  assert.deepEqual(rows, [
    { post_id: 1, kind: 'bot', ref_host: '', device: '', agent: 'ai_answer', agent_name: 'Claude-User', from_ai: 0, target: 'md', n: 1, dwell_ms: 0 },
    { post_id: 1, kind: 'bot', ref_host: '', device: '', agent: 'ai_crawler', agent_name: 'GPTBot', from_ai: 0, target: '', n: 1, dwell_ms: 0 },
    { post_id: 1, kind: 'click', ref_host: '', device: 'ios', agent: 'human', agent_name: '', from_ai: 0, target: 'att:m2', n: 1, dwell_ms: 0 },
    { post_id: 1, kind: 'read', ref_host: '', device: 'ios', agent: 'human', agent_name: '', from_ai: 0, target: '', n: 2, dwell_ms: 10000 },
    { post_id: 1, kind: 'view', ref_host: 'chatgpt.com', device: 'ios', agent: 'human', agent_name: '', from_ai: 1, target: '', n: 2, dwell_ms: 0 },
    { post_id: 1, kind: 'view', ref_host: 'perplexity.ai', device: 'windows', agent: 'human', agent_name: '', from_ai: 1, target: 'md', n: 1, dwell_ms: 0 },
  ]);
  await countEvent(BLOG_DB, { post: 1, lang: 'en', kind: 'view' }, Date.parse('2031-01-01T00:00:01Z'));
  assert.equal(BLOG_DB.db.prepare("SELECT COUNT(*) AS n FROM blog_stats WHERE day = '2031-01-01'").get().n, 1);
});
