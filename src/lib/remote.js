'use strict';
/**
 * Optional Supabase Storage for uploaded photos and videos, so they survive hosts whose disk is
 * wiped on restart (for example Render's free plan). Turn it on with SUPABASE_URL and
 * SUPABASE_SERVICE_KEY. Files are still written to the local uploads folder first and then copied
 * to a public bucket. If a file is missing locally, /uploads/... is redirected to the bucket.
 */
const fs = require('fs');

const BASE = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const KEY = process.env.SUPABASE_SERVICE_KEY || '';
const BUCKET = (process.env.SUPABASE_BUCKET || 'uploads').replace(/[^a-z0-9_-]/gi, '');
const enabled = !!(BASE && KEY);
// Legacy service_role keys (start with eyJ) go in both headers. New sb_secret_ keys go in apikey only.
const head = () => (KEY.startsWith('sb_') ? { apikey: KEY } : { Authorization: `Bearer ${KEY}`, apikey: KEY });
const rel = (p) => String(p).replace(/^\/?uploads\//, '').replace(/^\/+/, '');
const publicUrl = (p) => `${BASE}/storage/v1/object/public/${BUCKET}/${rel(p).split('/').map(encodeURIComponent).join('/')}`;
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };

let ready = null;
function ensureBucket() {
  if (!ready) {
    ready = (async () => {
      const r = await fetch(`${BASE}/storage/v1/bucket`, { method: 'POST', headers: { ...head(), 'Content-Type': 'application/json' }, body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true }) });
      if (!r.ok) {
        const t = await r.text();
        if (!/already exists|Duplicate/i.test(t)) throw new Error(`Could not create the storage bucket "${BUCKET}": ${r.status} ${t.slice(0, 200)}`);
      }
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}

/** Copy a file to the bucket. `where` is the path under /uploads, e.g. images/abc.jpg */
async function put(where, localFile) {
  if (!enabled) return;
  await ensureBucket();
  const buf = fs.readFileSync(localFile);
  const ext = String(where).split('.').pop().toLowerCase();
  const r = await fetch(`${BASE}/storage/v1/object/${BUCKET}/${rel(where).split('/').map(encodeURIComponent).join('/')}`, {
    method: 'POST', headers: { ...head(), 'Content-Type': TYPES[ext] || 'application/octet-stream', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' }, body: buf,
  });
  if (!r.ok) throw Object.assign(new Error(`Photo storage refused the file (${r.status}). ${(await r.text()).slice(0, 160)}`), { expose: true });
}

async function remove(paths) {
  if (!enabled) return;
  try {
    await fetch(`${BASE}/storage/v1/object/${BUCKET}`, { method: 'DELETE', headers: { ...head(), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: paths.map(rel) }) });
  } catch (e) { /* the file stays in the bucket; harmless */ }
}

const host = () => { try { return new URL(BASE).origin; } catch (e) { return ''; } };

module.exports = { enabled, put, remove, publicUrl, host, BUCKET };
