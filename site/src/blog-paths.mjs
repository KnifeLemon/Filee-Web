// URLs of the blog ("Blogs & News"), shared by the Worker that renders it (worker/blog.mjs), the build, check.mjs and
// the tests. The blog isn't in dist/: the Worker renders it from D1 at request time, for these paths only
// (wrangler.jsonc → assets.run_worker_first lists them; blog.test.mjs checks that the two agree).
//
//   /blog/                list (?category=<slug>, ?page=N)      /ko/blog/, /zh-cn/blog/… in the other languages
//   /blog/<slug>/         one post                              /ko/blog/<slug>/…
//   /blog/<slug>.md       the post in Markdown, for AI readers  /ko/blog/<slug>.md… (the post URL gives it too when
//                         the request's Accept prefers text/markdown)
//   /blog/index.md        latest posts in Markdown              /ko/blog/index.md…
//   /blog/feed.xml        RSS feed of the language              /ko/blog/feed.xml…
//   /blog/sitemap.xml     every post in every language (English prefix only)
//   /blog/llms.txt        latest posts for AI assistants, in English (English prefix only)
//   /api/blog/beacon      the reading beacon (POST)

import { LANGUAGES } from './languages.mjs';

export const BEACON_PATH = '/api/blog/beacon';
export const SITEMAP_PATH = '/blog/sitemap.xml';
export const LLMS_PATH = '/blog/llms.txt';

/** Post slugs: lower-case ASCII letters, digits and hyphens (the admin makes them so). */
export const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,118}[a-z0-9])?$/;

export const blogPaths = {
  list: l => `${l.path}blog/`,
  post: (l, slug) => `${l.path}blog/${slug}/`,
  feed: l => `${l.path}blog/feed.xml`,
  markdown: (l, slug) => `${l.path}blog/${slug}.md`,
  indexMarkdown: l => `${l.path}blog/index.md`,
};

/** URL prefix without slashes ('' for English, 'ko', 'zh-cn'…) → language. */
const BY_PREFIX = new Map(LANGUAGES.map(l => [l.path.slice(1, -1), l]));

/**
 * What a path asks the blog for, or null when it isn't a blog path (or names nothing: the 404 page).
 * { kind: 'list' | 'post' | 'markdown' | 'index-md' | 'feed' | 'sitemap' | 'llms' | 'redirect', lang, slug?, location? }
 * A post whose slug is "index" has no Markdown URL of its own: /blog/index.md is the list.
 */
export function parseBlogPath(pathname) {
  const match = /^\/(?:([a-z-]+)\/)?blog(\/.*)?$/.exec(pathname);
  if (!match) return null;
  const language = BY_PREFIX.get(match[1] ?? '');
  if (!language) return null;
  const lang = language.lang;
  const rest = match[2];
  if (rest === undefined) return { kind: 'redirect', lang, location: blogPaths.list(language) };
  if (rest === '/') return { kind: 'list', lang };
  if (rest === '/feed.xml') return { kind: 'feed', lang };
  if (rest === '/index.md') return { kind: 'index-md', lang };
  if (lang === 'en' && rest === '/sitemap.xml') return { kind: 'sitemap', lang };
  if (lang === 'en' && rest === '/llms.txt') return { kind: 'llms', lang };
  const markdown = /^\/([^/]+)\.md$/.exec(rest);
  if (markdown) return SLUG.test(markdown[1]) ? { kind: 'markdown', lang, slug: markdown[1] } : null;
  const post = /^\/([^/]+)(\/?)$/.exec(rest);
  if (!post || !SLUG.test(post[1])) return null;
  if (!post[2]) return { kind: 'redirect', lang, location: blogPaths.post(language, post[1]) };
  return { kind: 'post', lang, slug: post[1] };
}

/** Whether the Worker answers this path (check.mjs accepts links to it although dist/ has no file there). */
export const isBlogPath = pathname => pathname === BEACON_PATH || parseBlogPath(pathname) !== null;

/** The assets.run_worker_first patterns the blog needs: every language's /blog and /blog/*, and the beacon. */
export const workerFirstPatterns = () => [
  ...LANGUAGES.flatMap(l => [`${l.path}blog`, `${l.path}blog/*`]),
  '/api/blog/*',
];
