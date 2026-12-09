// The blog's pages in the browser (loaded by the Worker's shells only, as a hashed asset: no inline script).
// - On a post: one "view" beacon when it opens (with the referrer's host and utm_source, nothing else), one "read" beacon
//   with the time the page was visible (Page Visibility API, at most 30 minutes) when it is hidden or left, and a "click"
//   beacon for links in the post and its attachments (the link's host, or the attachment's id). No cookie, no storage,
//   no identifier: the Worker adds each beacon to a daily total (worker/blog.mjs).
// - On the list: the category filter opens as a bottom sheet on phones (a <dialog>; the chips do the same without it).

const BEACON = '/api/blog/beacon';
const MAX_DWELL = 30 * 60_000;

function send(data) {
  try {
    const body = JSON.stringify(data);
    if (body.length > 2048) return;
    if (navigator.sendBeacon && navigator.sendBeacon(BEACON, new Blob([body], { type: 'text/plain' }))) return;
    fetch(BEACON, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
  } catch { /* counting never gets in the reader's way */ }
}

const article = document.querySelector('[data-blog-post]');
if (article) {
  const post = Number(article.dataset.blogPost);
  const lang = article.dataset.blogLang;
  let ref = '';
  try { if (document.referrer) ref = new URL(document.referrer).hostname; } catch { /* no referrer */ }
  const utm = new URLSearchParams(location.search).get('utm_source')?.slice(0, 60) ?? '';
  send({ post, lang, kind: 'view', ref, utm });

  // Visible time: counted while the tab is in front, sent once.
  let since = document.visibilityState === 'visible' ? performance.now() : null;
  let visible = 0;
  let sent = false;
  const pause = () => {
    if (since !== null) visible += performance.now() - since;
    since = null;
  };
  const flush = () => {
    pause();
    if (sent) return;
    sent = true;
    send({ post, lang, kind: 'read', dwellMs: Math.min(Math.round(visible), MAX_DWELL) });
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
    else if (!sent && since === null) since = performance.now();
  });
  addEventListener('pagehide', flush);

  const clicked = event => {
    const link = event.target.closest?.('a[href]');
    if (!link || !article.contains(link)) return;
    if (link.dataset.attachment) { send({ post, lang, kind: 'click', target: `att:${link.dataset.attachment}` }); return; }
    if (!link.closest('[data-blog-body]')) return;
    try { send({ post, lang, kind: 'click', target: new URL(link.href, location.href).hostname }); } catch { /* not a URL */ }
  };
  article.addEventListener('click', clicked);
  article.addEventListener('auxclick', event => { if (event.button === 1) clicked(event); });
}

const sheet = document.getElementById('blog-sheet');
const opener = document.querySelector('[data-sheet-open]');
if (sheet && opener && typeof sheet.showModal === 'function') {
  opener.hidden = false;
  document.documentElement.classList.add('has-sheet');
  opener.addEventListener('click', () => sheet.showModal());
  sheet.querySelector('[data-sheet-close]')?.addEventListener('click', () => sheet.close());
  // A tap on the dimmed page around the sheet closes it (Escape does too, as for every <dialog>).
  sheet.addEventListener('click', event => { if (event.target === sheet) sheet.close(); });
  sheet.addEventListener('close', () => opener.focus());
}
