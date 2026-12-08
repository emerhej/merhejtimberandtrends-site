#!/usr/bin/env node
// Downloads the images attached to a "Change the Site" issue, so Claude can look at them and put
// them on the site.
//
//   ISSUE=6 GITHUB_REPOSITORY=owner/repo GH_TOKEN=... node .github/workflows/scripts/fetch-attachments.mjs [OUT_DIR]
//
// GitHub's rendered issue body (body_html) carries short-lived signed links to each attached image,
// which work for public and private repos alike. Only images hosted by GitHub are fetched, and only
// real PNG, JPEG, WebP or GIF files are kept. Writes OUT_DIR (default .site-attachments)/photo-N.<ext>
// and list.md describing each one. Never fails the job: problems are written to list.md instead.

import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2] || '.site-attachments';
const { ISSUE, GITHUB_REPOSITORY: repo, GH_TOKEN: token } = process.env;
const api = process.env.GITHUB_API_URL || 'https://api.github.com';
const MAX_FILES = 8;
const MAX_BYTES = 15 * 1024 * 1024;
const HOSTS = ['private-user-images.githubusercontent.com', 'user-images.githubusercontent.com', 'github.com'];

const kind = (b) => {
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'webp';
  if (b.subarray(0, 4).toString() === 'GIF8') return 'gif';
  return null;
};
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i')); return m ? unescape(m[1]) : ''; };
const allowed = (u) => {
  try {
    const url = new URL(u);
    if (url.protocol !== 'https:' || !HOSTS.includes(url.hostname)) return false;
    return url.hostname !== 'github.com' || url.pathname.startsWith('/user-attachments/assets/');
  } catch { return false; }
};

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const lines = ['# Images attached to the request', ''];
const note = (s) => { lines.push(s); console.log(s); };

try {
  if (!ISSUE || !repo || !token) throw new Error('ISSUE, GITHUB_REPOSITORY and GH_TOKEN must be set');
  const res = await fetch(`${api}/repos/${repo}/issues/${ISSUE}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.full+json', 'X-GitHub-Api-Version': '2022-11-28' },
  });
  if (!res.ok) throw new Error(`could not read issue #${ISSUE}: HTTP ${res.status}`);
  const html = (await res.json()).body_html || '';
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => ({ src: attr(m[0], 'src'), alt: attr(m[0], 'alt') }))
    .filter((i) => allowed(i.src));
  const seen = new Set();
  const unique = imgs.filter((i) => !seen.has(i.src) && seen.add(i.src));
  if (!unique.length) note('None. The request has no images attached.');
  if (unique.length > MAX_FILES) note(`Only the first ${MAX_FILES} of ${unique.length} images were downloaded.`);
  let n = 0;
  for (const img of unique.slice(0, MAX_FILES)) {
    n += 1;
    const label = `Image ${n}${img.alt ? ` ("${img.alt.slice(0, 80)}")` : ''}`;
    try {
      const r = await fetch(img.src, { redirect: 'follow' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      if (Number(r.headers.get('content-length')) > MAX_BYTES) throw new Error('larger than 15 MB');
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > MAX_BYTES) throw new Error('larger than 15 MB');
      const ext = kind(buf);
      if (!ext) throw new Error('not a PNG, JPEG, WebP or GIF image');
      const file = join(out, `photo-${n}.${ext}`);
      writeFileSync(file, buf);
      note(`- ${label}: ${file} (${Math.round(buf.length / 1024)} KB)`);
    } catch (e) {
      note(`- ${label}: could not be downloaded (${e.message}).`);
    }
  }
} catch (e) {
  note(`The images could not be fetched: ${e.message}.`);
}
writeFileSync(join(out, 'list.md'), lines.join('\n') + '\n');
