// The post body as the site shows it. The admin sanitises every body to the allowlist below before saving it; the
// Worker does it again on the way out, so a row written any other way (a SQL console, a bug) can't put script, styles
// or frames on filee.sh. Both sides share the allowlist of the spec:
//
//   p h2 h3 h4 strong em u s code pre blockquote ul ol li a img video figure figcaption table thead tbody tr th td hr br
//   mark sub sup aside.callout; a href https / mailto / relative; img and video from https://media.filee.sh only;
//   pre/code class language-*; aside data-tone info|tip|warn; p/h2/h3/h4/figcaption class align-center|align-end;
//   th/td colspan/rowspan. No style, no on* attributes, no iframes.
//
// How: a small tokenizer reads tags and text; the output is written anew from what is allowed (attribute values and
// text re-escaped), so nothing the input spells oddly reaches the page. Unknown elements are unwrapped (their text
// stays), dangerous ones dropped with their content, h1 becomes h2 and h5/h6 h4 (the page has its own h1). Closing tags
// only close what is open, and whatever is still open at the end is closed, so a body can't break the page around it.
// The site adds: loading="lazy" on images, rel="noopener" on outside links, a scroll box around tables, and tabindex on
// code blocks so they scroll from the keyboard.

export const MEDIA_ORIGIN = 'https://media.filee.sh';

const BLOCKS = ['p', 'h2', 'h3', 'h4', 'blockquote', 'ul', 'ol', 'li', 'pre', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'aside'];
const INLINE = ['strong', 'em', 'u', 's', 'code', 'a', 'img', 'video', 'br', 'mark', 'sub', 'sup'];
export const ALLOWED = new Set([...BLOCKS, ...INLINE]);
const VOID = new Set(['br', 'hr', 'img']);
/** Removed with everything inside them. */
const DROP = new Set(['script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'template', 'noscript', 'svg', 'math', 'textarea', 'select', 'title', 'head', 'xmp', 'plaintext', 'noembed', 'noframes']);
const RENAME = { h1: 'h2', h5: 'h4', h6: 'h4', b: 'strong', i: 'em', strike: 's', del: 's' };
const ALIGNABLE = new Set(['p', 'h2', 'h3', 'h4', 'figcaption']);

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', colon: ':', tab: '\t', newline: '\n' };
/** Decodes character references, enough to judge a URL the way a browser would read it. */
export function decodeEntities(value) {
  return String(value).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);?/gi, (whole, ref) => {
    if (ref[0] === '#') {
      const code = ref[1] === 'x' || ref[1] === 'X' ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    }
    return ENTITIES[ref.toLowerCase()] ?? whole;
  });
}

const escapeText = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const escapeAttr = value => escapeText(value).replaceAll('"', '&quot;');
/** Text as written, with its character references kept and every lone <, > and & escaped. */
const cleanText = text => text
  .replace(/&(?!(?:[a-zA-Z][a-zA-Z0-9]{1,31}|#\d{1,7}|#x[0-9a-fA-F]{1,6});)/g, '&amp;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** A link target the site keeps: https, mailto, or a path on this site (#fragments too). */
export function safeHref(raw) {
  const value = decodeEntities(raw).replace(/[\u0000- \u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g, '');
  if (!value) return null;
  if (/^https:\/\/[^/\\]/i.test(value) || /^mailto:[^\s]/i.test(value)) {
    try { return new URL(value).href; } catch { return null; }
  }
  if (value.startsWith('#') || (value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\'))) {
    return /^[^:]*$/.test(value.split(/[?#]/)[0]) ? value : null;
  }
  return null;
}

/** A media URL on media.filee.sh (images, videos, posters), or null. */
export function safeMedia(raw) {
  const value = decodeEntities(raw).trim();
  try {
    const url = new URL(value);
    return url.origin === MEDIA_ORIGIN && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

const NUMBER = /^\d{1,5}$/;
const SPAN = /^\d{1,3}$/;
const LANGUAGE_CLASS = /^language-[a-z0-9+#-]{1,30}$/;

/** The attributes an allowed element keeps, as an output string (leading space included). */
function attributes(name, raw) {
  const read = {};
  for (const [, key, dq, sq, bare] of raw.matchAll(/([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
    const k = key.toLowerCase();
    if (!(k in read)) read[k] = dq ?? sq ?? bare ?? '';
  }
  const out = [];
  const add = (key, value) => out.push(value === true ? ` ${key}` : ` ${key}="${escapeAttr(value)}"`);
  const plain = key => decodeEntities(read[key] ?? '').trim();
  if (ALIGNABLE.has(name)) {
    const align = plain('class').split(/\s+/).find(c => c === 'align-center' || c === 'align-end');
    if (align) add('class', align);
  }
  if ((name === 'pre' || name === 'code') && LANGUAGE_CLASS.test(plain('class'))) add('class', plain('class'));
  if (name === 'aside') {
    add('class', 'callout');
    const tone = plain('data-tone');
    add('data-tone', ['info', 'tip', 'warn'].includes(tone) ? tone : 'info');
  }
  if (name === 'th' || name === 'td') for (const key of ['colspan', 'rowspan']) if (SPAN.test(plain(key)) && Number(plain(key)) > 1) add(key, plain(key));
  if (name === 'a') {
    const href = safeHref(read.href ?? '');
    if (href) {
      add('href', href);
      if (/^https:/i.test(href) && new URL(href).hostname !== 'filee.sh') add('rel', 'noopener');
    }
  }
  if (name === 'img' || name === 'video') {
    for (const key of ['width', 'height']) if (NUMBER.test(plain(key))) add(key, plain(key));
  }
  if (name === 'img') {
    add('alt', plain('alt'));
    add('loading', 'lazy');
    add('decoding', 'async');
  }
  if (name === 'video') {
    add('controls', true);
    add('preload', 'metadata');
    const poster = safeMedia(read.poster ?? '');
    if (poster) add('poster', poster);
  }
  return out.join('');
}

const TOKEN = /<!--[\s\S]*?(?:-->|$)|<![^>]*(?:>|$)|<\?[^>]*(?:>|$)|<\/([a-zA-Z][a-zA-Z0-9-]*)[^>]*(?:>|$)|<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;

/** The allowed HTML of a post body. */
export function sanitize(html) {
  const input = String(html ?? '');
  const out = [];
  const open = []; // names of the allowed elements written and not closed yet
  const close = name => {
    if (name === 'table') out.push('</table></div>');
    else out.push(`</${name}>`);
  };
  let last = 0;
  TOKEN.lastIndex = 0;
  for (let m = TOKEN.exec(input); m; m = TOKEN.exec(input)) {
    if (!open.includes('#skip-video')) out.push(cleanText(input.slice(last, m.index)));
    last = TOKEN.lastIndex;
    const [, endName, startName, rawAttributes = ''] = m;
    if (startName) {
      const tag = startName.toLowerCase();
      if (DROP.has(tag)) {
        // Skip to the matching end tag (raw text: whatever is inside is not markup).
        const end = input.toLowerCase().indexOf(`</${tag}`, last);
        last = end < 0 ? input.length : (input.indexOf('>', end) + 1 || input.length);
        TOKEN.lastIndex = last;
        continue;
      }
      const name = RENAME[tag] ?? tag;
      if (!ALLOWED.has(name)) continue;
      if (name === 'img' || name === 'video') {
        const src = safeMedia(/(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i.exec(rawAttributes)?.slice(1).find(v => v !== undefined) ?? '');
        if (!src) {
          if (name === 'video') open.push('#skip-video'); // its children (sources, fallback text) go too, until </video>
          continue;
        }
        out.push(`<${name} src="${escapeAttr(src)}"${attributes(name, rawAttributes)}>`);
        if (name === 'video') open.push(name);
        continue;
      }
      if (open.includes('#skip-video')) continue;
      if (name === 'table') out.push('<div class="table-wrap" tabindex="0">');
      out.push(`<${name}${attributes(name, rawAttributes)}${name === 'pre' ? ' tabindex="0"' : ''}>`);
      if (!VOID.has(name)) open.push(name);
    } else if (endName) {
      const name = RENAME[endName.toLowerCase()] ?? endName.toLowerCase();
      const target = name === 'video' && open.includes('#skip-video') ? '#skip-video' : name;
      const at = open.lastIndexOf(target);
      if (at < 0) continue;
      while (open.length > at) {
        const top = open.pop();
        if (top !== '#skip-video') close(top);
      }
    }
  }
  out.push(cleanText(input.slice(last)));
  while (open.length) {
    const top = open.pop();
    if (top !== '#skip-video') close(top);
  }
  return out.join('');
}

/** Plain text of a body (for feeds and descriptions): tags out, references decoded, spaces collapsed. */
export const plainText = html => decodeEntities(String(html ?? '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
