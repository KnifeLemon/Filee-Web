// Who reads the blog, in the coarse classes the admin's insights show: the device class and the bot class of a user
// agent, and whether a visit came from an AI answer (its referrer host or utm_source). The user agent is read in memory
// and dropped; only the class and, for a bot, its product name are stored (blog_stats in D1). Every list lives here so
// one module decides, and blog.test.mjs pins the cases.
//
// Bots don't run JavaScript, so the Worker counts them on the HTML request of a post (kind 'bot'); people are counted
// by the page's beacon (kind 'view', 'read', 'click'), and a beacon from a bot's user agent is ignored.

/**
 * Bot classes, matched case-insensitively as substrings of the user agent, first list first: an AI answer fetch
 * (a user asked an assistant, which loads the page now), an AI crawler (training or an AI search index), a search
 * engine. Names are the products' own tokens, as their documentation gives them (Dec 2026).
 */
export const AI_ANSWER = [
  'ChatGPT-User', 'Claude-User', 'Perplexity-User', 'MistralAI-User', 'DuckAssistBot', 'Google-Agent',
  'Meta-ExternalFetcher', 'Gemini-Deep-Research', 'Kagi-Fetcher', 'Phind',
];
export const AI_CRAWLERS = [
  'GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'Claude-SearchBot', 'anthropic-ai', 'Claude-Web', 'CCBot', 'PerplexityBot',
  'Bytespider', 'Meta-ExternalAgent', 'FacebookBot', 'Amazonbot', 'Applebot', 'cohere-ai', 'cohere-training-data-crawler',
  'Diffbot', 'YouBot', 'Google-CloudVertexBot', 'GoogleOther', 'AI2Bot', 'Ai2Bot-Dolma', 'PanguBot', 'Timpibot',
  'ImagesiftBot', 'Omgilibot', 'Webzio-Extended', 'DeepSeekBot', 'MistralAI', 'TikTokSpider', 'Brightbot',
];
export const SEARCH_BOTS = [
  'Googlebot', 'Google-InspectionTool', 'Storebot-Google', 'AdsBot-Google', 'bingbot', 'BingPreview', 'Yeti',
  'Baiduspider', 'YandexBot', 'YandexImages', 'DuckDuckBot', 'Slurp', 'Sogou', 'SeznamBot', 'Qwantbot', 'Daumoa',
  'MojeekBot', 'PetalBot', 'coccocbot', 'Exabot',
];
/** Other automated clients: link previews, HTTP libraries, headless browsers, generic crawlers. */
const OTHER_NAMED = [
  'facebookexternalhit', 'Twitterbot', 'Slackbot', 'Discordbot', 'TelegramBot', 'WhatsApp', 'LinkedInBot', 'Pinterestbot',
  'redditbot', 'Embedly', 'Iframely', 'curl', 'Wget', 'python-requests', 'python-urllib', 'aiohttp', 'Go-http-client',
  'okhttp', 'axios', 'node-fetch', 'undici', 'HeadlessChrome', 'Lighthouse', 'Chrome-Lighthouse', 'AhrefsBot',
  'SemrushBot', 'MJ12bot', 'DotBot', 'DataForSeoBot', 'BLEXBot', 'Screaming Frog',
];
const GENERIC_BOT = /bot\b|crawl|spider|scrap|fetch|preview|monitor|headless/i;

const CLASSES = [['ai_answer', AI_ANSWER], ['ai_crawler', AI_CRAWLERS], ['search_bot', SEARCH_BOTS], ['other_bot', OTHER_NAMED]];
const LOWER = CLASSES.map(([agent, names]) => [agent, names.map(name => [name, name.toLowerCase()])]);

/** { agent: 'human' | 'ai_answer' | 'ai_crawler' | 'search_bot' | 'other_bot', name } of a user agent. */
export function classifyAgent(userAgent) {
  const ua = String(userAgent ?? '').toLowerCase();
  if (!ua.trim()) return { agent: 'other_bot', name: '' };
  for (const [agent, names] of LOWER) {
    for (const [name, lower] of names) if (ua.includes(lower)) return { agent, name };
  }
  if (GENERIC_BOT.test(ua) || !ua.startsWith('mozilla/')) return { agent: 'other_bot', name: '' };
  return { agent: 'human', name: '' };
}

/** The device class: windows, macos, linux, android, ios, chromeos or other (iPadOS asks as a Mac: macos). */
export function deviceOf(userAgent) {
  const ua = String(userAgent ?? '');
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/CrOS/.test(ua)) return 'chromeos';
  if (/Windows/i.test(ua)) return 'windows';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'macos';
  if (/Linux|X11/i.test(ua)) return 'linux';
  return 'other';
}

/**
 * Hosts of AI answers whose links bring readers here (a host and its sub-domains). The page sends the referrer's host
 * only, so answers that live under a path of a search engine (bing.com/chat, kagi.com/assistant) count as that engine.
 */
export const AI_REFERRERS = [
  'chatgpt.com', 'chat.openai.com', 'perplexity.ai', 'perplexity.com', 'claude.ai', 'gemini.google.com', 'bard.google.com',
  'copilot.microsoft.com', 'copilot.cloud.microsoft', 'you.com', 'phind.com', 'chat.deepseek.com', 'grok.com', 'x.ai',
  'chat.mistral.ai', 'meta.ai', 'poe.com', 'duck.ai', 'notebooklm.google.com', 'aistudio.google.com', 'chat.qwen.ai',
  'kimi.com', 'kimi.moonshot.cn', 'doubao.com', 'yiyan.baidu.com', 'tongyi.aliyun.com', 'chatglm.cn', 'felo.ai',
  'genspark.ai', 'liner.com', 'iask.ai', 'andisearch.com', 'clova-x.naver.com', 'wrtn.ai',
];
/** utm_source values that AI answers put on their links (ChatGPT: utm_source=chatgpt.com). */
const AI_UTM = ['chatgpt', 'openai', 'perplexity', 'claude', 'anthropic', 'gemini', 'copilot', 'phind', 'you.com', 'deepseek', 'grok', 'mistral', 'kagi', 'poe', 'meta.ai', 'duck.ai'];

const HOST = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;

/** A referrer host as stored: lower case, without "www.", at most 100 characters; '' when it isn't a host name. */
export function cleanHost(value) {
  const host = String(value ?? '').trim().toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
  return host.length <= 100 && HOST.test(host) ? host : '';
}

const underHost = (host, domain) => host === domain || host.endsWith(`.${domain}`);

/** Whether a visit came from an AI answer: its referrer host, or the utm_source of its URL. */
export function fromAi(refHost, utmSource) {
  const host = cleanHost(refHost);
  if (host && AI_REFERRERS.some(domain => underHost(host, domain))) return true;
  const utm = String(utmSource ?? '').trim().toLowerCase();
  return Boolean(utm) && AI_UTM.some(name => utm.startsWith(name));
}
