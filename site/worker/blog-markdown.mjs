// A post body in Markdown, for AI readers (/blog/<slug>.md). Input is the body after sanitize() (blog-sanitize.mjs), so
// only the allowlisted elements, well nested, with clean attributes, ever arrive here. Output is GitHub-flavoured
// Markdown: ATX headings, "-" and "1." lists, GFM tables, fenced code with the language, images and links with absolute
// URLs, callouts as "> **Note:**" quotes. Underline, highlight, sub- and superscript have no Markdown and stay plain text.

import { decodeEntities } from './blog-sanitize.mjs';

const VOID = new Set(['br', 'hr', 'img']);
const TAG = /<\/([a-z0-9]+)>|<([a-z0-9]+)((?:\s+[a-z-]+(?:="[^"]*")?)*)\s*>/g;

/** The element tree of sanitized HTML: { name, attrs, children } and strings (text, decoded). */
export function parseTree(html) {
  const root = { name: '#root', attrs: {}, children: [] };
  const stack = [root];
  let last = 0;
  const text = value => { if (value) stack.at(-1).children.push(decodeEntities(value)); };
  for (const m of String(html).matchAll(TAG)) {
    text(html.slice(last, m.index));
    last = m.index + m[0].length;
    if (m[2]) {
      const attrs = Object.fromEntries([...m[3].matchAll(/([a-z-]+)(?:="([^"]*)")?/g)].map(([, k, v]) => [k, decodeEntities(v ?? '')]));
      if (m[2] === 'div') continue; // the site's table scroll box
      const node = { name: m[2], attrs, children: [] };
      stack.at(-1).children.push(node);
      if (!VOID.has(m[2])) stack.push(node);
    } else if (m[1] !== 'div') {
      const at = stack.findLastIndex(node => node.name === m[1]);
      if (at > 0) stack.length = at;
    }
  }
  text(html.slice(last));
  return root;
}

/** Characters that would turn text into Markdown, escaped. */
const escapeInline = text => text.replace(/([\\`*_[\]<>|])/g, '\\$1');
const escapeLineStart = line => line.replace(/^(\s*)([#>+-]|\d+[.)])(?=\s|$)/, '$1\\$2');

/** Absolute URL of a link or picture in the body (relative paths are on filee.sh; #fragments on the post). */
const absolute = (href, base) => {
  try { return new URL(href, base).href; } catch { return href; }
};

function inline(nodes, ctx) {
  return nodes.map(node => {
    if (typeof node === 'string') return escapeInline(node.replace(/\s+/g, ' '));
    const inner = () => inline(node.children, ctx);
    switch (node.name) {
      case 'strong': { const s = inner().trim(); return s ? `**${s}**` : ''; }
      case 'em': { const s = inner().trim(); return s ? `*${s}*` : ''; }
      case 's': { const s = inner().trim(); return s ? `~~${s}~~` : ''; }
      case 'code': {
        const code = textOf(node);
        const ticks = '`'.repeat(Math.max(0, ...[...code.matchAll(/`+/g)].map(r => r[0].length)) + 1);
        const pad = code.startsWith('`') || code.endsWith('`') ? ' ' : '';
        return `${ticks}${pad}${code}${pad}${ticks}`;
      }
      case 'a': {
        const label = inner().trim() || escapeInline(node.attrs.href ?? '');
        return node.attrs.href ? `[${label}](${absolute(node.attrs.href, ctx.base)})` : label;
      }
      case 'img': return `![${escapeInline(node.attrs.alt ?? '')}](${node.attrs.src})`;
      case 'video': return `[${ctx.videoLabel}](${node.attrs.src})`;
      case 'br': return ctx.inTable ? ' ' : '  \n';
      default: return inner(); // u, mark, sub, sup, and block elements met inline
    }
  }).join('');
}

const textOf = node => (typeof node === 'string' ? node : node.children.map(textOf).join(''));

/** Markdown lines of a list of block (or mixed) nodes. */
function blocks(nodes, ctx) {
  const out = [];
  let run = [];
  const flush = () => {
    const text = inline(run, ctx).trim();
    if (text) out.push(...text.split('\n').map(escapeLineStart), '');
    run = [];
  };
  for (const node of nodes) {
    if (typeof node === 'string' || !BLOCK.has(node.name)) { run.push(node); continue; }
    flush();
    out.push(...block(node, ctx));
  }
  flush();
  return out;
}

const BLOCK = new Set(['p', 'h2', 'h3', 'h4', 'blockquote', 'ul', 'ol', 'li', 'pre', 'figure', 'figcaption', 'table', 'hr', 'aside']);
const TONE = { info: 'Note', tip: 'Tip', warn: 'Warning' };

function block(node, ctx) {
  switch (node.name) {
    case 'p': case 'figcaption': {
      const text = inline(node.children, ctx).trim();
      return text ? [...text.split('\n').map(escapeLineStart), ''] : [];
    }
    case 'h2': case 'h3': case 'h4': {
      const text = inline(node.children, ctx).replace(/\s*\n\s*/g, ' ').trim();
      return text ? [`${'#'.repeat(Number(node.name[1]))} ${text}`, ''] : [];
    }
    case 'hr': return ['---', ''];
    case 'blockquote': return quote(blocks(node.children, ctx));
    case 'aside': {
      const lines = blocks(node.children, ctx);
      const first = lines.findIndex(line => line.trim());
      const label = `**${ctx.tones?.[node.attrs['data-tone']] ?? TONE[node.attrs['data-tone']] ?? TONE.info}:**`;
      if (first < 0) return quote([label, '']);
      lines[first] = `${label} ${lines[first]}`;
      return quote(lines);
    }
    case 'ul': case 'ol': return list(node, ctx);
    case 'li': return list({ name: 'ul', children: [node] }, ctx);
    case 'pre': {
      const code = textOf(node).replace(/\n$/, '');
      const lang = /language-([a-z0-9+#-]+)/.exec(node.attrs.class ?? node.children.find(c => c.name === 'code')?.attrs.class ?? '')?.[1] ?? '';
      const fence = '`'.repeat(Math.max(3, ...[...code.matchAll(/`{3,}/g)].map(r => r[0].length + 1)));
      return [`${fence}${lang}`, ...code.split('\n'), fence, ''];
    }
    case 'figure': return blocks(node.children.map(c => (typeof c !== 'string' && (c.name === 'img' || c.name === 'video') ? { name: 'p', attrs: {}, children: [c] } : c)), ctx);
    case 'table': return table(node, ctx);
    default: return blocks(node.children, ctx);
  }
}

const quote = lines => {
  while (lines.length && !lines.at(-1).trim()) lines.pop();
  return [...lines.map(line => (line ? `> ${line}` : '>')), ''];
};

const LIST_LINE = /^\s*(?:-|\d+\.)(?:\s|$)/;

function list(node, ctx) {
  const out = [];
  let n = 1;
  for (const item of node.children) {
    if (typeof item === 'string') continue;
    const marker = node.name === 'ol' ? `${n++}. ` : '- ';
    const lines = item.name === 'li' ? blocks(item.children, ctx) : block(item, ctx);
    while (lines.length && !lines.at(-1).trim()) lines.pop();
    // A tight list: inside an item, a blank line only between two of its paragraphs, never before a nested list.
    const kept = lines.filter((line, i) => line || (lines[i + 1] && !LIST_LINE.test(lines[i + 1])));
    const indent = ' '.repeat(marker.length);
    kept.forEach((line, i) => out.push(i === 0 ? `${marker}${line}` : line ? `${indent}${line}` : ''));
    if (!kept.length) out.push(marker.trimEnd());
  }
  return [...out, ''];
}

function table(node, ctx) {
  const rows = [];
  let header = null;
  const walk = (parent, inHead) => {
    for (const child of parent.children) {
      if (typeof child === 'string') continue;
      if (child.name === 'thead') walk(child, true);
      else if (child.name === 'tbody') walk(child, false);
      else if (child.name === 'tr') {
        const cells = [];
        for (const cell of child.children) {
          if (typeof cell === 'string') continue;
          const text = inline(cell.children, { ...ctx, inTable: true }).replace(/\s+/g, ' ').trim();
          cells.push(text);
          for (let i = 1; i < Number(cell.attrs.colspan ?? 1); i++) cells.push('');
        }
        if (inHead && !header) header = cells;
        else rows.push(cells);
      }
    }
  };
  walk(node, false);
  if (!header) header = rows.shift() ?? [];
  const width = Math.max(header.length, ...rows.map(r => r.length), 1);
  const line = cells => `| ${Array.from({ length: width }, (_, i) => cells[i] ?? '').join(' | ')} |`;
  return [line(header), `|${' --- |'.repeat(width)}`, ...rows.map(line), ''];
}

/**
 * Markdown of a sanitized body. base: the post's URL (relative links resolve against it); videoLabel: the link text of
 * a video; tones: the callout labels ({ info, tip, warn }), English by default.
 */
export function toMarkdown(html, { base = 'https://filee.sh/', videoLabel = 'Video', tones } = {}) {
  const lines = blocks(parseTree(html).children, { base, videoLabel, tones });
  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

/** A YAML front matter block: strings double-quoted (JSON strings are valid YAML), lists of maps for sources. */
export function frontMatter(fields) {
  const out = ['---'];
  const scalar = value => (typeof value === 'number' ? String(value) : JSON.stringify(String(value)));
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      if (!value.length) { out.push(`${key}: []`); continue; }
      out.push(`${key}:`);
      for (const item of value) {
        if (item && typeof item === 'object') {
          Object.entries(item).filter(([, v]) => v !== '' && v != null).forEach(([k, v], i) => out.push(`${i ? '    ' : '  - '}${k}: ${scalar(v)}`));
        } else out.push(`  - ${scalar(item)}`);
      }
    } else out.push(`${key}: ${scalar(value)}`);
  }
  out.push('---', '');
  return out.join('\n');
}
