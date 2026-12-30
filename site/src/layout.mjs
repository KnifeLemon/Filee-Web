// Shared page frame: <head> (meta, canonical, hreflang, Open Graph, JSON-LD), navigation, footer, icons and small
// building blocks used by every page type (home, format catalog, conversion pages, command line guide).

import { CATEGORIES, FORMATS, PAIRS, label, pairSlug } from './catalog.mjs';
import { DOWNLOAD_TARGETS } from './downloads.mjs';
import { LANGUAGES } from './languages.mjs';
import { NOBODY, dialogSponsors } from './sponsors.mjs';

export const SITE = 'https://filee.sh';
export const REPO = 'https://github.com/KnifeLemon/Filee';
/**
 * Download buttons point at the latest release page: from 1.1.0 the installer's file name carries the version
 * (Filee-1.1.0-win-Setup.exe), so there is no stable direct link. main.js swaps in the real asset URL from the
 * GitHub API when it can.
 */
export const DOWNLOAD = `${REPO}/releases/latest`;
/**
 * Filee on the Microsoft Store (an EXE app: the same signed Setup). The badge is Microsoft's own in the page's language,
 * unchanged, kept in public/media/badges/ms-store; cid=site tells installs from the website apart in Partner Center.
 */
export const STORE = 'https://apps.microsoft.com/detail/XPDCN05L89WS0C?referrer=appbadge&cid=site&mode=full';
const STORE_BADGE_WIDTH = { tr: 180, de: 183 }; // the others are 161 × 44
// Languages without a badge of their own in public/media/badges/ms-store show the English one.
const STORE_BADGE_LANG = { mn: 'en', uk: 'en' };

/** Filee's AlternativeTo page (footer badge; the badge SVGs are kept in public/media/badges, the CSP allows no other hosts). */
/**
 * Where to sponsor Filee: Fairy for Korean pages (Korean cards and easy-pay), GitHub Sponsors elsewhere (cards from
 * anywhere).
 */
const SPONSOR = { ko: 'https://fairy.hada.io/@filee', default: 'https://github.com/sponsors/KnifeLemon' };
export const sponsorUrl = t => SPONSOR[t.lang] ?? SPONSOR.default;
const ALTERNATIVETO = 'https://alternativeto.net/software/filee-1/about/?utm_source=badge&utm_medium=referral';
/** Filee's LinkedIn page (footer badge next to AlternativeTo). */
const LINKEDIN = 'https://www.linkedin.com/company/filee-sh/';
/** The LinkedIn logo (Simple Icons, CC0), drawn in the badge's text colour. */
const LINKEDIN_LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.064 2.064 0 1 1 0-4.128 2.064 2.064 0 0 1 0 4.128zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>';
/** Filee's YouTube channel (footer badge next to Instagram). */
const YOUTUBE = 'https://www.youtube.com/@filee-sh';
/** The YouTube logo (Simple Icons, CC0), drawn in the badge's text colour. */
const YOUTUBE_LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>';
/** Filee's Instagram account (footer badge next to LinkedIn). */
const INSTAGRAM = 'https://www.instagram.com/filee.sh/';
/** An Instagram glyph (rounded square, lens, flash), drawn in the badge's text colour. */
const INSTAGRAM_LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="2.75" y="2.75" width="18.5" height="18.5" rx="5.25" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.25" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.25" fill="currentColor"/></svg>';

export const escape = value => String(value)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** JSON for <script> blocks: `<` escaped so text can never close the element. */
export const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');

/**
 * The logo (the app's src/Filee.App/Assets/Icons/filee.svg): six slices and the file, filled with gradients and
 * rounded by a stroke in the same gradient with round joins, over a faint drop shadow. A page can show it several
 * times (nav, download card, footer), so the gradient and filter ids carry the place it is shown in and never collide.
 */
export function brandLogo(place) {
  const id = name => `logo-${place}-${name}`;
  const gradient = (name, from, to, vertical) =>
    `<linearGradient id="${id(name)}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
  const slice = (d, fill, move) =>
    `<path d="${d}" fill="url(#${id(fill)})" stroke="url(#${id(fill)})"${move ? ` transform="translate(${move})"` : ''}/>`;
  return `<svg class="logo" viewBox="0 0 512 512" aria-hidden="true"><defs>${gradient('gl', '#A39CF4', '#6C63D8')}${gradient('gd', '#8179E6', '#4F46B5')}${gradient('gg', '#3FD6A0', '#13875F')}${gradient('doc', '#4B41AA', '#2D2675', true)}<filter id="${id('sh')}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#2D2675" flood-opacity="0.10"/></filter></defs>`
    + `<g filter="url(#${id('sh')})" stroke-width="24" stroke-linejoin="round">`
    + slice('M169.99 71.02A204 204 0 0 1 342.01 71.02L297.71 147.76A116 116 0 0 0 214.29 147.76Z', 'gl')
    + slice('M373.19 89.02A204 204 0 0 1 459.2 238L370.59 238A116 116 0 0 0 328.89 165.76Z', 'gg', '10.39 -6')
    + slice('M459.2 274A204 204 0 0 1 373.19 422.98L328.89 346.24A116 116 0 0 0 370.59 274Z', 'gl')
    + slice('M342.01 440.98A204 204 0 0 1 169.99 440.98L214.29 364.24A116 116 0 0 0 297.71 364.24Z', 'gd')
    + slice('M138.81 422.98A204 204 0 0 1 52.8 274L141.41 274A116 116 0 0 0 183.11 346.24Z', 'gl')
    + slice('M52.8 238A204 204 0 0 1 138.81 89.02L183.11 165.76A116 116 0 0 0 141.41 238Z', 'gd')
    + `</g><g filter="url(#${id('sh')})" stroke-linejoin="round"><path d="M227 217H262L285 240V295H227Z" fill="url(#${id('doc')})" stroke="url(#${id('doc')})" stroke-width="10"/><path d="M262 217V240H285Z" fill="#C9C4F7" stroke="#C9C4F7" stroke-width="4"/></g>`
    + '<g fill="#fff"><rect x="235" y="256" width="42" height="5" rx="2.5" opacity="0.55"/><rect x="235" y="268" width="32" height="5" rx="2.5" opacity="0.4"/><rect x="235" y="280" width="38" height="5" rx="2.5" opacity="0.3"/></g></svg>';
}

/** 24×24 icons: Material Design icons (Apache-2.0) and simple category glyphs drawn for this site (even-odd fill). */
const ICONS = {
  donut: 'M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16Z',
  sliders: 'M3,17V19H9V17H3M3,5V7H13V5H3M13,21V19H21V17H13V15H11V21H13M7,9V11H3V13H7V15H9V9H7M21,13V11H11V13H21M15,9H17V7H21V5H17V3H15V9Z',
  hwp: 'M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20M8,12H16V14H8V12M8,16H13V18H8V16Z',
  stack: 'M12,16L19.36,10.27L21,9L12,2L3,9L4.63,10.27M12,18.54L4.62,12.81L3,14.07L12,21.07L21,14.07L19.37,12.8L12,18.54Z',
  lock: 'M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z',
  doors: 'M4,4H10V10H4V4M14,4H20V10H14V4M4,14H10V20H4V14M14,14H20V20H14V14Z',
  palette: 'M17.5,12A1.5,1.5 0 0,1 16,10.5A1.5,1.5 0 0,1 17.5,9A1.5,1.5 0 0,1 19,10.5A1.5,1.5 0 0,1 17.5,12M14.5,8A1.5,1.5 0 0,1 13,6.5A1.5,1.5 0 0,1 14.5,5A1.5,1.5 0 0,1 16,6.5A1.5,1.5 0 0,1 14.5,8M9.5,8A1.5,1.5 0 0,1 8,6.5A1.5,1.5 0 0,1 9.5,5A1.5,1.5 0 0,1 11,6.5A1.5,1.5 0 0,1 9.5,8M6.5,12A1.5,1.5 0 0,1 5,10.5A1.5,1.5 0 0,1 6.5,9A1.5,1.5 0 0,1 8,10.5A1.5,1.5 0 0,1 6.5,12M12,3A9,9 0 0,0 3,12A9,9 0 0,0 12,21A1.5,1.5 0 0,0 13.5,19.5C13.5,19.11 13.35,18.76 13.11,18.5C12.88,18.23 12.73,17.88 12.73,17.5A1.5,1.5 0 0,1 14.23,16H16A5,5 0 0,0 21,11C21,6.58 16.97,3 12,3Z',
  globe: 'M16.36,14C16.44,13.34 16.5,12.68 16.5,12C16.5,11.32 16.44,10.66 16.36,10H19.74C19.9,10.64 20,11.31 20,12C20,12.69 19.9,13.36 19.74,14M14.59,19.56C15.19,18.45 15.65,17.25 15.97,16H18.92C17.96,17.65 16.43,18.93 14.59,19.56M14.34,14H9.66C9.56,13.34 9.5,12.68 9.5,12C9.5,11.32 9.56,10.65 9.66,10H14.34C14.43,10.65 14.5,11.32 14.5,12C14.5,12.68 14.43,13.34 14.34,14M12,19.96C11.17,18.76 10.5,17.43 10.09,16H13.91C13.5,17.43 12.83,18.76 12,19.96M8,8H5.08C6.03,6.34 7.57,5.06 9.4,4.44C8.8,5.55 8.35,6.75 8,8M5.08,16H8C8.35,17.25 8.8,18.45 9.4,19.56C7.57,18.93 6.03,17.65 5.08,16M4.26,14C4.1,13.36 4,12.69 4,12C4,11.31 4.1,10.64 4.26,10H7.64C7.56,10.66 7.5,11.32 7.5,12C7.5,12.68 7.56,13.34 7.64,14M12,4.03C12.83,5.23 13.5,6.57 13.91,8H10.09C10.5,6.57 11.17,5.23 12,4.03M18.92,8H15.97C15.65,6.75 15.19,5.55 14.59,4.44C16.43,5.07 17.96,6.34 18.92,8M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z',
  code: 'M14.6,16.6L19.2,12L14.6,7.4L16,6L22,12L16,18L14.6,16.6M9.4,16.6L4.8,12L9.4,7.4L8,6L2,12L8,18L9.4,16.6Z',
  download: 'M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z',
  menu: 'M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z',
  github: 'M12,2A10,10 0 0,0 2,12C2,16.42 4.87,20.17 8.84,21.5C9.34,21.58 9.5,21.27 9.5,21C9.5,20.77 9.5,20.14 9.5,19.31C6.73,19.91 6.14,17.97 6.14,17.97C5.68,16.81 5.03,16.5 5.03,16.5C4.12,15.88 5.1,15.9 5.1,15.9C6.1,15.97 6.63,16.93 6.63,16.93C7.5,18.45 8.97,18 9.54,17.76C9.63,17.11 9.89,16.67 10.17,16.42C7.95,16.17 5.62,15.31 5.62,11.5C5.62,10.39 6,9.5 6.65,8.79C6.55,8.54 6.2,7.5 6.75,6.15C6.75,6.15 7.59,5.88 9.5,7.17C10.29,6.95 11.15,6.84 12,6.84C12.85,6.84 13.71,6.95 14.5,7.17C16.41,5.88 17.25,6.15 17.25,6.15C17.8,7.5 17.45,8.54 17.35,8.79C18,9.5 18.38,10.39 18.38,11.5C18.38,15.32 16.04,16.16 13.81,16.41C14.17,16.72 14.5,17.33 14.5,18.26C14.5,19.6 14.5,20.68 14.5,21.09C14.5,21.36 14.66,21.67 15.17,21.59C19.14,20.16 22,16.42 22,12A10,10 0 0,0 12,2Z',
  windows: 'M3,12V6.75L9,5.43V11.91L3,12M20,3V11.75L10,11.9V5.21L20,3M3,13L9,13.09V19.9L3,18.75V13M20,13.25V22L10,20.09V13.1L20,13.25Z',
  copy: 'M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z',
  check: 'M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z',
  star: 'M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z',
  arrow: 'M4,11V13H16L10.5,18.5L11.92,19.92L19.84,12L11.92,4.08L10.5,5.5L16,11H4Z',
  chevron: 'M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z',
  play: 'M8,5.14V19.14L19,12.14L8,5.14Z',
  pause: 'M14,19H18V5H14M6,19H10V5H6V19Z',
  alert: 'M13,14H11V10H13M13,18H11V16H13M1,21H23L12,2L1,21Z',
  info: 'M13,9H11V7H13M13,17H11V11H13M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z',
  thumb: 'M23,10C23,8.89 22.1,8 21,8H14.68L15.64,3.43C15.66,3.33 15.67,3.22 15.67,3.11C15.67,2.7 15.5,2.32 15.23,2.05L14.17,1L7.59,7.58C7.22,7.95 7,8.45 7,9V19A2,2 0 0,0 9,21H18C18.83,21 19.54,20.5 19.84,19.78L22.86,12.73C22.95,12.5 23,12.26 23,12V10M1,21H5V9H1V21Z',
  comment: 'M9,22A1,1 0 0,1 8,21V18H4A2,2 0 0,1 2,16V4C2,2.89 2.9,2 4,2H20A2,2 0 0,1 22,4V16A2,2 0 0,1 20,18H13.9L10.2,21.71C10,21.9 9.75,22 9.5,22H9Z',
  upload: 'M9,16V10H5L12,3L19,10H15V16H9M5,20V18H19V20H5Z',
  rss: 'M6.18,15.64A2.18,2.18 0 0,1 8.36,17.82C8.36,19 7.38,20 6.18,20C5,20 4,19 4,17.82A2.18,2.18 0 0,1 6.18,15.64M4,4.44A15.56,15.56 0 0,1 19.56,20H16.73A12.73,12.73 0 0,0 4,7.27V4.44M4,10.1A9.9,9.9 0 0,1 13.9,20H11.07A7.07,7.07 0 0,0 4,12.93V10.1Z',
  filter: 'M14,12V19.88C14.04,20.18 13.94,20.5 13.71,20.71C13.32,21.1 12.69,21.1 12.3,20.71L10.29,18.7C10.06,18.47 9.96,18.16 10,17.87V12H9.97L4.21,4.62C3.87,4.19 3.95,3.56 4.38,3.22C4.57,3.08 4.78,3 5,3H19C19.22,3 19.43,3.08 19.62,3.22C20.05,3.56 20.13,4.19 19.79,4.62L14.03,12H14Z',
  close: 'M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z',
  search: 'M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z',
  // Category glyphs (even-odd): cut-outs are holes.
  image: { d: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM5 5v11l4-4.5 3 3.5 3.5-4.5L19 15.5V5zm4 1.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4z' },
  vector: { d: 'M3 15h6v6H3zM15 3h6v6h-6zM5 15c0-5.5 4.5-10 10-10v2c-4.4 0-8 3.6-8 8z' },
  pdf: { d: 'M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm7 1.5V9h5.5zM7 12.5h10V18H7z' },
  document: { d: 'M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm7 1.5V9h5.5zM7 12h10v1.8H7zm0 3.4h10v1.8H7zm0 3.4h6.5v1.8H7z' },
  table: { d: 'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm1 4v4.5h6V8zm8 0v4.5h6V8zM5 14.5V18h6v-3.5zm8 0V18h6v-3.5z' },
  slides: { d: 'M2 3h20v2h-1v11h-6.2l1.4 5h-2l-1.4-5h-1.6l-1.4 5h-2l1.4-5H3V5H2zm3 2v9h14V5zm2 5h2v2.5H7zm4-2h2v4.5h-2zm4 3h2v1.5h-2z' },
  text: { d: 'M4 5h16v2H4zm0 4h16v2H4zm0 4h16v2H4zm0 4h10v2H4z' },
  book: { d: 'M3 5.5C5.9 4.6 9.3 5 12 7c2.7-2 6.1-2.4 9-1.5V19c-2.9-.9-6.3-.5-9 1.5-2.7-2-6.1-2.4-9-1.5zm2 1.7v10c2.1-.3 4.2.1 6 1.1v-10c-1.8-1-3.9-1.4-6-1.1zm14 0c-2.1-.3-4.2.1-6 1.1v10c1.8-1 3.9-1.4 6-1.1z' },
  video: { d: 'M4 6h11a1 1 0 0 1 1 1v3.2l5-3.2v10l-5-3.2V17a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z' },
  audio: { d: 'M12 3h7v4h-5v10a4 4 0 1 1-2-3.46z' },
  archive: { d: 'M3 3h18v4H3zm1 5h16v13H4zm5 3v2h6v-2z' },
  cad: { d: 'M3 3v18h18zm3 7.2V18h7.8z' },
  font: { d: 'M10.2 4h3.6L20 20h-3l-1.4-4H8.4L7 20H4zm-1 9.4h5.6L12 6.2z' },
  subtitles: { d: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm1 8v2h3v-2zm4.5 0v2H18v-2zM6 15.5v2h8v-2zm9.5 0v2H18v-2z' },
  data: { d: 'M10 3H8a2 2 0 0 0-2 2v4.5C6 10.3 5.3 11 4.5 11H4v2h.5c.8 0 1.5.7 1.5 1.5V19a2 2 0 0 0 2 2h2v-2H8v-4.5c0-1.1-.6-2-1.4-2.5.8-.5 1.4-1.4 1.4-2.5V5h2zm4 0h2a2 2 0 0 1 2 2v4.5c0 .8.7 1.5 1.5 1.5h.5v2h-.5c-.8 0-1.5.7-1.5 1.5V19a2 2 0 0 1-2 2h-2v-2h2v-4.5c0-1.1.6-2 1.4-2.5-.8-.5-1.4-1.4-1.4-2.5V5h-2z' },
  map: 'M15,19L9,16.89V5L15,7.11M20.5,3C20.44,3 20.39,3 20.34,3L15,5.1L9,3L3.36,4.9C3.15,4.97 3,5.15 3,5.38V20.5A0.5,0.5 0 0,0 3.5,21C3.55,21 3.61,21 3.66,20.97L9,18.9L15,21L20.64,19.1C20.85,19 21,18.85 21,18.62V3.5A0.5,0.5 0 0,0 20.5,3Z',
  cube: { d: 'M12 2l9 5v10l-9 5-9-5V7zm0 2.3L5.6 7.8 12 11.3l6.4-3.5zM5 9.5v6.3l6 3.3v-6.3zm14 0l-6 3.3v6.3l6-3.3z' },
};

export const icon = (name, cls = 'icon') => {
  const glyph = ICONS[name];
  if (!glyph) throw new Error(`Unknown icon ${name}`);
  const path = typeof glyph === 'string' ? `<path d="${glyph}"/>` : `<path fill-rule="evenodd" d="${glyph.d}"/>`;
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
};

/* ───────── Scripts, analytics, fonts, verification ───────── */

/** Marks JS as available before first paint so reveal animations don't flash. */
const JS_FLAG_SCRIPT = "document.documentElement.classList.add('js')";

/**
 * On the English home page only (filee.sh/ typed or shared without a language): a visitor whose browser prefers
 * another language of the site (languages.mjs → match) goes straight to its home page: /ko/, /zh-cn/, /pl/, /es/…
 * The browser's languages are tried in order and the first one the site has wins (English: stay). Runs before
 * anything renders. Not when the visitor picked a language in the menu before (localStorage, see
 * setupLanguageBanner), nor when coming from another page of the site. Crawlers read English and stay, so every
 * language keeps its own indexed URL (hreflang does the rest).
 */
const LANG_MATCH = LANGUAGES.map(l => [l.match, l.path === '/' ? '' : l.path]);
const LANG_REDIRECT_SCRIPT = "(function(){try{if(location.pathname!=='/'||localStorage.getItem('filee-lang-chosen'))return;"
  + "var r=document.referrer;if(r&&new URL(r).origin===location.origin)return;"
  + `var m=${JSON.stringify(LANG_MATCH)};`
  + "var l=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language];"
  + "for(var i=0;i<l.length;i++){var t=String(l[i]||'').toLowerCase(),b=null,n=0;"
  + "for(var j=0;j<m.length;j++)for(var k=0;k<m[j][0].length;k++){var p=m[j][0][k];"
  + "if((t===p||t.indexOf(p+'-')===0)&&p.length>n){b=m[j];n=p.length}}"
  + "if(b){if(b[1])location.replace(b[1]+location.search+location.hash);return}}"
  + "}catch(e){}})()";

/** Google Analytics 4 measurement ID; empty turns analytics off. */
const GA_ID = 'G-0Q2YHDJHEL';
const GA_SCRIPT = GA_ID
  ? `window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());\ngtag('config', '${GA_ID}');`
  : '';
/** Google tag (gtag.js), as Google asks: early in <head>. */
export const ANALYTICS = GA_ID
  ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>\n<script>${GA_SCRIPT}</script>`
  : '';

/** Every inline script on the pages: build.mjs puts their hashes into the Content-Security-Policy. */
export const INLINE_SCRIPTS = [JS_FLAG_SCRIPT, LANG_REDIRECT_SCRIPT, GA_SCRIPT].filter(Boolean);

/** Search engine ownership checks: paste only the content="…" value from each console. Empty ones are skipped. */
const SITE_VERIFICATION = {
  'google-site-verification': '',   // Google Search Console → URL prefix → HTML tag
  'naver-site-verification': 'f0011d6370ae2cc7478f0ec9d1457451cbcdfc87', // Naver Search Advisor → HTML 태그
  'msvalidate.01': '',              // Bing Webmaster Tools → HTML Meta Tag
};
const verificationMeta = Object.entries(SITE_VERIFICATION)
  .filter(([, value]) => value)
  .map(([name, value]) => `<meta name="${name}" content="${escape(value)}">`)
  .join('\n');

/**
 * Web fonts by languages.mjs → font. Inter from Google Fonts includes the Latin Extended subset (Polish ą ę ł ń ś ź ż,
 * Spanish ñ), the Cyrillic subset (Russian) and the Vietnamese subset (ơ ư đ and the stacked tone marks), each as an
 * @font-face with its own unicode-range, so a page downloads only the subsets its letters need. Hindi pages add Noto Sans Devanagari from Google Fonts: Inter has no Devanagari, so the browser takes
 * those letters from it (only its Devanagari subset is downloaded; see --font-hi in styles.css for the system fallbacks).
 * Japanese pages add Noto Sans JP, so Han characters take Japanese glyph shapes rather than Chinese ones (see --font-ja).
 * It is a variable font cut into ~120 unicode-range slices: the browser downloads only the slices a page uses, and the
 * 400..800 range keeps one @font-face per slice (listing five weights would repeat every slice five times in the CSS).
 * Arabic and Persian pages add Noto Sans Arabic the same way (Inter has no Arabic letters; Noto Sans Arabic also has
 * the Persian ones, پ چ ژ گ ک ی; see --font-ar in styles.css). Bengali pages add Noto Sans Bengali (see --font-bn).
 * Google Fonts is not reachable from mainland China: Chinese pages use the system fonts (font: null).
 */
const FONTS = {
  inter: '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">',
  'inter-devanagari': '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Devanagari:wght@400;500;600;700;800&display=swap">',
  'inter-japanese': '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+JP:wght@400..800&display=swap">',
  'inter-arabic': '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Arabic:wght@400;500;600;700;800&display=swap">',
  'inter-bengali': '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Bengali:wght@400;500;600;700;800&display=swap">',
  'inter-thai': '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Thai:wght@400;500;600;700;800&display=swap">',
  pretendard: '<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">',
};

/* ───────── URLs ───────── */

/** Paths of the page types in language t (t.path is '/', '/ko/', '/zh-cn/', '/pl/'…). */
export const paths = {
  home: t => t.path,
  formats: t => `${t.path}formats/`,
  cli: t => `${t.path}cli/`,
  presets: t => `${t.path}presets/`,
  preset: (t, id) => `${t.path}presets/${id}/`,
  sponsors: t => `${t.path}sponsors/`,
  convert: (t, slug) => `${t.path}convert/${slug}/`,
  // Rendered by the Worker from D1 (worker/blog.mjs, src/blog-paths.mjs), not by the build.
  blog: t => `${t.path}blog/`,
};

/** { lang: path } of one logical page in every language. */
export const alternatesOf = (languages, pathOf) => Object.fromEntries(languages.map(l => [l.lang, pathOf(l)]));

/* ───────── Page frame ───────── */

/**
 * A complete HTML document. alternates: { lang: path } of this page in every language (hreflang, language menu,
 * language suggestion). jsonLd: array of schema.org objects. main: the <main> content. image: the link preview picture
 * ({ url, alt, width?, height? }); the language's Open Graph card by default. The blog's shells (src/blog-shell.mjs) also
 * pass ogType ('article' on posts), hreflang (their own links: a post lists only the languages it was translated to),
 * canonical (a full URL: a post shown in another language than the page's points at that language's page),
 * bodyClass and stylesheets (their own, after the site's).
 */
export function renderDocument({ t, languages, assets, title, description, alternates, jsonLd = [], main, extraHead = '', nav = '', scripts = '', image, ogType = 'website', hreflang: hreflangHtml, canonical, bodyClass = '', stylesheets = [] }) {
  const url = SITE + alternates[t.lang];
  const og = image ?? { url: `${SITE}/media/og-${t.media}.jpg`, width: 1200, height: 630, alt: t.meta.ogAlt };
  const others = languages.filter(l => l.lang !== t.lang);
  const hreflang = hreflangHtml ?? languages.map(l => `<link rel="alternate" hreflang="${l.htmlLang}" href="${SITE}${alternates[l.lang]}">`).join('')
    + `<link rel="alternate" hreflang="x-default" href="${SITE}${alternates.en}">`;
  const pageData = {
    lang: t.lang,
    langs: languages.map(l => ({ lang: l.lang, dir: l.dir ?? 'ltr', path: alternates[l.lang], banner: l.langBanner, name: l.name, match: l.match })),
    afterDownload: t.download.after,
    download: t.download,
    // The sponsors' logos for the after-download dialog; left out while no sponsor is listed.
    sponsors: dialogSponsors(t, assets.supporters ?? NOBODY),
  };
  return `<!doctype html>
<html lang="${t.htmlLang}"${t.dir ? ` dir="${t.dir}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${alternates[t.lang] === '/' ? `<script>${LANG_REDIRECT_SCRIPT}</script>` : ''}
${ANALYTICS}
<script>${JS_FLAG_SCRIPT}</script>
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
${verificationMeta}
<link rel="canonical" href="${canonical ?? url}">
${hreflang}
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="Filee">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${escape(og.url)}">
${og.width ? `<meta property="og:image:width" content="${og.width}">\n<meta property="og:image:height" content="${og.height}">\n` : ''}<meta property="og:image:alt" content="${escape(og.alt)}">
<meta property="og:locale" content="${t.ogLocale}">
${others.map(l => `<meta property="og:locale:alternate" content="${l.ogLocale}">`).join('')}
${extraHead}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escape(title)}">
<meta name="twitter:description" content="${escape(description)}">
<meta name="twitter:image" content="${escape(og.url)}">
<meta name="theme-color" content="#7F77DD" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#16151F" media="(prefers-color-scheme: dark)">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
${FONTS[t.font] ?? ''}
<link rel="stylesheet" href="/assets/${assets.css}">
${stylesheets.map(file => `<link rel="stylesheet" href="/assets/${file}">
`).join('')}${jsonLd.length ? `<script type="application/ld+json">${json(jsonLd.length === 1 ? jsonLd[0] : jsonLd)}</script>` : ''}
<script type="module" src="/assets/${assets.js}"></script>
</head>
<body id="top" class="lang-${t.lang}${bodyClass ? ` ${bodyClass}` : ''}">
<a class="skip" href="#main">${escape(t.nav.skip)}</a>
<div class="backdrop" aria-hidden="true"><i></i><i></i><i></i></div>
${header(t, languages, alternates, nav)}
<main id="main">
${main}
</main>
${footer(t, languages, alternates)}
<a class="to-top" href="#top" aria-label="${escape(t.footer.toTop)}" title="${escape(t.footer.toTop)}">${icon('arrow')}</a>
<script id="page-data" type="application/json">${json(pageData)}</script>
${scripts}
</body>
</html>
`;
}

/**
 * The language menu: a globe and the current language that open a list of every language by its own name. The header
 * and the footer use the same one (extra: a class for the footer's, which opens upwards, see styles.css).
 */
function languageMenu(t, languages, alternates, extra = '') {
  return `<details class="lang-menu${extra ? ` ${extra}` : ''}">
        <summary aria-label="${escape(t.nav.language)}">${icon('globe')}<span>${escape(t.name)}</span></summary>
        <ul>${languages.map(l => `<li><a href="${alternates[l.lang]}" hreflang="${l.htmlLang}" lang="${l.htmlLang}"${l.lang === t.lang ? ' aria-current="page"' : ''}><span>${escape(l.name)}</span></a></li>`).join('')}</ul>
      </details>`;
}

// Header links that sit in "More" on desktop; the phone menu lists every link.
const MORE = ['cli', 'presets', 'hwp'];

function header(t, languages, alternates, current) {
  const home = paths.home(t);
  const link = ([href, text, key]) => `<a href="${href}"${current === key ? ' aria-current="page"' : ''}>${escape(text)}</a>`;
  const links = [
    [`${home}#how`, t.nav.how, 'how'], [`${home}#features`, t.nav.features, 'features'], [paths.formats(t), t.nav.formats, 'formats'],
    [paths.cli(t), t.nav.cli, 'cli'], [paths.presets(t), t.nav.presets, 'presets'], [`${home}#hwp`, t.nav.hwp, 'hwp'],
    [`${home}#faq`, t.nav.faq, 'faq'], [paths.blog(t), t.nav.blog, 'blog'],
  ];
  return `<header class="nav" data-nav>
  <div class="nav-inner">
    <a class="brand" href="${home}" aria-label="Filee">${brandLogo('nav')}<span>Filee</span></a>
    <nav class="nav-links" aria-label="${escape(t.nav.menu)}">
      ${links.filter(l => !MORE.includes(l[2])).map(link).join('\n      ')}
      <details class="nav-more">
        <summary>${escape(t.nav.more)}${icon('chevron')}</summary>
        <ul>${links.filter(l => MORE.includes(l[2])).map(l => `<li>${link(l)}</li>`).join('')}</ul>
      </details>
    </nav>
    <div class="nav-actions">
      ${languageMenu(t, languages, alternates)}
      <a class="btn btn-ghost github" href="${REPO}" rel="noopener">${icon('github')}<span class="stars" data-stars>GitHub</span></a>
      <a class="btn btn-primary btn-small" href="#download">${icon('download')}<span>${escape(t.nav.download)}</span></a>
      <details class="nav-menu">
        <summary aria-label="${escape(t.nav.menu)}">${icon('menu')}</summary>
        <nav aria-label="${escape(t.nav.menu)}"><ul>${links.map(l => `<li>${link(l)}</li>`).join('')}</ul></nav>
      </details>
    </div>
  </div>
</header>`;
}

/** The site's author (footer line); the copyright year is the build's. */
const AUTHOR = { name: 'Myeonggu Kim (KnifeLemon)', url: 'https://github.com/KnifeLemon' };

function footer(t, languages, alternates) {
  const popular = PAIRS.filter(p => p.popular).slice(0, 12);
  const column = (title, links) => `<nav class="footer-col" aria-label="${escape(title)}">
      <h2>${escape(title)}</h2>
      <ul>${links.map(([href, text, external]) => `<li><a href="${href}"${external ? ' rel="noopener"' : ''}>${escape(text)}</a></li>`).join('')}</ul>
    </nav>`;
  // "© 2026 {name} and contributors": the name links to the author's GitHub profile.
  const made = escape(t.footer.made.replace('{year}', new Date().getFullYear()))
    .replace('{name}', `<a href="${AUTHOR.url}" rel="noopener">${escape(AUTHOR.name)}</a>`);
  return `<footer class="footer">
  <div class="footer-inner">
    <div class="footer-brand">
      <a class="footer-logo" href="${paths.home(t)}" aria-label="Filee">${brandLogo('footer')}<strong>Filee</strong></a>
      <p>${escape(t.footer.tagline)}</p>
      <div class="footer-badges">
        <a class="footer-badge" href="${ALTERNATIVETO}" rel="noopener" target="_blank"><picture><source srcset="/media/badges/alternativeto-dark.svg" media="(prefers-color-scheme: dark)"><img src="/media/badges/alternativeto-light.svg" alt="Filee on AlternativeTo" width="141" height="48" loading="lazy" decoding="async"></picture></a>
        <a class="footer-badge footer-linkedin" href="${LINKEDIN}" rel="noopener" target="_blank" aria-label="Filee on LinkedIn" title="LinkedIn">${LINKEDIN_LOGO}</a>
        <a class="footer-badge footer-instagram" href="${INSTAGRAM}" rel="noopener" target="_blank" aria-label="Filee on Instagram" title="Instagram">${INSTAGRAM_LOGO}</a>
        <a class="footer-badge footer-youtube" href="${YOUTUBE}" rel="noopener" target="_blank" aria-label="Filee on YouTube" title="YouTube">${YOUTUBE_LOGO}</a>
      </div>
    </div>
    ${column(t.footer.product, [
      [paths.formats(t), t.footer.formats],
      [paths.cli(t), t.footer.cli],
      [paths.presets(t), t.footer.presets],
      [paths.blog(t), t.footer.blog],
      [`${REPO}/releases`, t.download.all],
      [`${REPO}#code-signing-policy`, t.footer.signing],
    ])}
    ${column(t.footer.openSource, [
      [REPO, 'GitHub'],
      [`${REPO}/issues`, t.footer.issues],
      [paths.sponsors(t), t.supporters.title],
      [sponsorUrl(t), t.footer.sponsor, true],
      [`${REPO}/blob/main/LICENSE`, t.footer.license],
      [`${REPO}/blob/main/THIRD-PARTY-NOTICES.md`, t.footer.notices],
    ])}
    <nav class="footer-col footer-popular" aria-label="${escape(t.footer.popular)}">
      <h2>${escape(t.footer.popular)}</h2>
      <ul>${popular.map(p => `<li><a href="${paths.convert(t, pairSlug(p))}">${escape(pairName(t, p))}</a></li>`).join('')}</ul>
    </nav>
    <div class="footer-bottom">
      ${languageMenu(t, languages, alternates, 'lang-menu-footer')}
      <p class="footer-made">${made}</p>
    </div>
  </div>
</footer>`;
}

/* ───────── Building blocks ───────── */

/** "HEIC → JPG" in the reader's language (used for link texts). */
export const pairName = (t, p) => `${label(p.from, t.lang)} → ${label(p.to, t.lang)}`;

/** Breadcrumb trail and its BreadcrumbList. items: [{ name, path }], the last one is the current page. */
export function breadcrumbs(t, items) {
  const html = `<nav class="crumbs" aria-label="${escape(t.common.breadcrumb)}"><ol>${items.map((item, i) => i === items.length - 1
    ? `<li><span aria-current="page">${escape(item.name)}</span></li>`
    : `<li><a href="${item.path}">${escape(item.name)}</a>${icon('chevron')}</li>`).join('')}</ol></nav>`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: SITE + item.path })),
  };
  return { html, ld };
}

/** Built in / optional engine badge. */
export function engineBadge(t, engine, engines) {
  if (engine === 'builtin') return `<span class="tag tag-builtin" title="${escape(t.common.builtInHint)}">${escape(t.common.builtIn)}</span>`;
  return `<span class="tag tag-optional" title="${escape(t.common.optionalHint)}">${escape(engines[engine].name)}</span>`;
}

/** A small file icon (like the demo's) for a format, coloured by its category. */
export function fileIcon(id, lang, cls = '') {
  const f = FORMATS[id];
  const cat = CATEGORIES.find(c => c.id === f.cat);
  const kind = { images: 'image', video: 'video', audio: 'audio', archives: 'archive' }[f.cat] ?? 'doc';
  return `<span class="file-icon ${cls}" data-kind="${kind}" style="--type:${cat.color}" aria-hidden="true"><b>${escape(label(id, lang))}</b></span>`;
}

/** The download call to action at the bottom of every page. */
export function downloadCard(t, { title, text, button }) {
  return `<section class="section download" id="download">
    <div class="download-card" data-reveal>
      ${brandLogo('download')}
      <h2>${escape(title)}</h2>
      <p>${escape(text).replaceAll('\n', '<br>')}</p>
      <div class="download-picker" data-download-picker hidden>
        <label for="download-target">${escape(t.download.selector)}</label>
        <select id="download-target" data-download-target aria-describedby="download-platform-note download-status">
          ${DOWNLOAD_TARGETS.map(target => `<option value="${target}">${escape(t.download.targets[target])}</option>`).join('')}
        </select>
      </div>
      <a class="btn btn-primary btn-large" href="${DOWNLOAD}" data-download aria-describedby="download-status">${icon('download')}<span data-download-label>${escape(button)}</span></a>
      <p class="download-archive" data-download-archive hidden><a href="${DOWNLOAD}" rel="noopener">${escape(t.download.archive)}</a></p>
      <a class="store-badge" href="${escape(STORE)}" rel="noopener" target="_blank" data-store-badge><img src="/media/badges/ms-store/${STORE_BADGE_LANG[t.lang] ?? t.lang}.svg" alt="${escape(t.download.store)}" width="${STORE_BADGE_WIDTH[STORE_BADGE_LANG[t.lang] ?? t.lang] ?? 161}" height="44" loading="lazy" decoding="async"></a>
      <p class="download-winget" data-store-badge><span>${escape(t.download.winget)}</span> <button type="button" class="copy-cmd" data-copy="winget install KnifeLemon.Filee" data-copied="${escape(t.download.copied)}" title="${escape(t.download.copy)}"><code>winget install KnifeLemon.Filee</code><span class="sr-only">${escape(t.download.copy)}</span>${icon('copy', 'icon icon-copy')}${icon('check', 'icon icon-check')}</button><span class="sr-only" role="status" data-copy-status></span></p>
      <p class="download-status" id="download-status" data-download-status role="status" hidden></p>
      <p class="download-platform-note" id="download-platform-note">${escape(t.download.platformNote)}</p>
      <p class="download-macos-note" data-macos-note hidden>${escape(t.download.macosNote)}</p>
      <p class="download-meta"><a href="${DOWNLOAD}" data-download-github hidden>${escape(t.download.github)}</a>
        <a href="${REPO}/releases">${escape(t.download.all)}</a>
        <a href="${REPO}">${escape(t.download.source)}</a></p>
      <p class="download-sponsor">${escape(t.download.sponsorText)} <a href="${sponsorUrl(t)}" rel="noopener">${escape(t.download.sponsor)}</a></p>
    </div>
  </section>`;
}

/** Links to conversion pages as pills. */
export function pairLinks(t, pairs, cls = 'pills') {
  if (!pairs.length) return '';
  return `<ul class="${cls}">${pairs.map(p => `<li><a class="pill" href="${paths.convert(t, pairSlug(p))}">${escape(pairName(t, p))}</a></li>`).join('')}</ul>`;
}
