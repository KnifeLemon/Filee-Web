// Local preview of dist/ that behaves like Cloudflare's static assets (folder index pages, trailing-slash
// redirects, 404.html, the Worker's preset downloads, served but not counted) and rebuilds when src/, i18n/ or public/
// change. The blog (/blog/… in every language) goes through the Worker's own code without a database: an empty blog,
// as on a fresh deploy. To see posts, use `npm run preview` (wrangler dev) with a local D1, see README.md. The blog's
// frame is loaded once: restart after changing src/ to see it there. Usage: node serve.mjs [port]

import { spawn } from 'node:child_process';
import { createReadStream, watch } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { isBlogPath } from './src/blog-paths.mjs';

const ROOT = import.meta.dirname;

/**
 * Each build runs in a fresh Node process, so edits to src/*.mjs (catalog.mjs above all) are picked up; an
 * in-process build would keep the modules imported the first time. Builds never overlap.
 */
let building = null, again = false;
const runBuild = () => new Promise(resolve => {
  spawn(process.execPath, [join(ROOT, 'build.mjs')], { cwd: ROOT, stdio: 'inherit' }).on('exit', resolve);
});
async function build() {
  if (building) { again = true; return building; }
  do { again = false; building = runBuild(); await building; } while (again);
  building = null;
}
const DIST = join(ROOT, 'dist');
const PORT = Number(process.argv[2] ?? process.env.PORT ?? 4174);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
};

await build();
let timer;
for (const folder of ['src', 'i18n', 'public']) {
  watch(join(ROOT, folder), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(build, 120);
  });
}

const isFile = async path => (await stat(path).catch(() => null))?.isFile() ?? false;

// The Worker's blog (after the first build: it imports the generated shells), with the site's 404 page as ASSETS.
const { handleBlog } = await import(pathToFileURL(join(ROOT, 'worker', 'blog.mjs')).href);
const ASSETS = { fetch: async () => new Response(Readable.toWeb(createReadStream(join(DIST, '404.html'))), { status: 404 }) };

async function blog(req, res, url) {
  const body = req.method === 'POST' ? Readable.toWeb(req) : undefined;
  const request = new Request(url, { method: req.method, headers: req.headers, body, duplex: 'half' });
  const response = await handleBlog(request, { ASSETS }, { waitUntil() {} });
  res.writeHead(response.status, Object.fromEntries(response.headers));
  if (response.body) Readable.fromWeb(response.body).pipe(res);
  else res.end();
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (isBlogPath(url.pathname)) return blog(req, res, url);
  // The Worker's preset download link (worker/index.mjs), without the counting.
  const download = /^\/presets\/download\/([a-z0-9-]+)\/?$/.exec(url.pathname);
  if (download) url.pathname = `/presets/files/presets/${download[1]}/preset.json`;
  const path = normalize(join(DIST, decodeURIComponent(url.pathname)));
  if (!path.startsWith(DIST)) { res.writeHead(403).end(); return; }

  let file = path;
  if (url.pathname.endsWith('/')) file = join(path, 'index.html');
  else if (!(await isFile(path)) && await isFile(join(path, 'index.html'))) {
    res.writeHead(307, { Location: `${url.pathname}/` }).end();
    return;
  }
  let status = 200;
  if (!(await isFile(file))) { file = join(DIST, '404.html'); status = 404; }

  const info = await stat(file);
  const type = TYPES[extname(file)] ?? 'application/octet-stream';
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
  if (range && status === 200) {
    // Video seeking needs range requests.
    const start = range[1] ? Number(range[1]) : 0, end = range[2] ? Number(range[2]) : info.size - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${info.size}`, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes' });
    createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.writeHead(status, { 'Content-Type': type, 'Content-Length': info.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`Preview: http://localhost:${PORT}/`));
