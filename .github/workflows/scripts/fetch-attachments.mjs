#!/usr/bin/env node
// Downloads the images and PDFs (spec sheets) attached to a site or product issue, so Claude can
// look at them and put them on the site.
//
//   ISSUE=6 GITHUB_REPOSITORY=owner/repo GH_TOKEN=... node .github/workflows/scripts/fetch-attachments.mjs [OUT_DIR]
//
// GitHub's rendered issue body (body_html) carries short-lived signed links to each attached image,
// which work for public and private repos alike; other attached files are links to
// github.com/user-attachments/files/. Only files hosted by GitHub are fetched, and only real PNG,
// JPEG, WebP, GIF or PDF files are kept; a file attached twice is kept once. Writes OUT_DIR
// (default .site-attachments)/photo-N.<ext> and file-N.pdf, and list.md describing each one.
// Never fails the job: problems are written to list.md instead.

import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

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
  if (b.subarray(0, 5).toString() === '%PDF-') return 'pdf';
  return null;
};
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i')); return m ? unescape(m[1]) : ''; };
const allowed = (u) => {
  try {
    const url = new URL(u);
    if (url.protocol !== 'https:' || !HOSTS.includes(url.hostname)) return false;
    return url.hostname !== 'github.com' || /^\/user-attachments\/(assets|files)\//.test(url.pathname);
  } catch { return false; }
};

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const lines = ['# Files attached to the request', ''];
const note = (s) => { lines.push(s); console.log(s); };

try {
  if (!ISSUE || !repo || !token) throw new Error('ISSUE, GITHUB_REPOSITORY and GH_TOKEN must be set');
  const res = await fetch(`${api}/repos/${repo}/issues/${ISSUE}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.full+json', 'X-GitHub-Api-Version': '2022-11-28' },
  });
  if (!res.ok) throw new Error(`could not read issue #${ISSUE}: HTTP ${res.status}`);
  const html = (await res.json()).body_html || '';
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => ({ src: attr(m[0], 'src'), alt: attr(m[0], 'alt') }));
  const links = [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)]
    .map((m) => ({ src: attr(m[0], 'href'), alt: m[1].replace(/<[^>]*>/g, '').trim() }))
    .filter((l) => l.src.includes('/user-attachments/files/'));
  const seen = new Set();
  const unique = [...imgs, ...links].filter((i) => allowed(i.src) && !seen.has(i.src) && seen.add(i.src));
  if (!unique.length) note('None. The request has no images or PDFs attached.');
  if (unique.length > MAX_FILES) note(`Only the first ${MAX_FILES} of ${unique.length} files were downloaded.`);
  const hashes = new Map();
  let n = 0;
  for (const img of unique.slice(0, MAX_FILES)) {
    n += 1;
    const label = `File ${n}${img.alt ? ` ("${img.alt.slice(0, 80)}")` : ''}`;
    try {
      const r = await fetch(img.src, { redirect: 'follow' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      if (Number(r.headers.get('content-length')) > MAX_BYTES) throw new Error('larger than 15 MB');
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > MAX_BYTES) throw new Error('larger than 15 MB');
      const ext = kind(buf);
      if (!ext) throw new Error('not a PNG, JPEG, WebP, GIF or PDF file');
      const hash = createHash('sha256').update(buf).digest('hex');
      if (hashes.has(hash)) { note(`- ${label}: the same file as ${hashes.get(hash)}, so not saved again.`); continue; }
      const file = join(out, ext === 'pdf' ? `file-${n}.pdf` : `photo-${n}.${ext}`);
      hashes.set(hash, file);
      writeFileSync(file, buf);
      note(`- ${label}: ${file} (${Math.round(buf.length / 1024)} KB)`);
    } catch (e) {
      note(`- ${label}: could not be downloaded (${e.message}).`);
    }
  }
} catch (e) {
  note(`The attachments could not be fetched: ${e.message}.`);
}
writeFileSync(join(out, 'list.md'), lines.join('\n') + '\n');
