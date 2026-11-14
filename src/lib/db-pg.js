'use strict';
/**
 * Optional PostgreSQL storage (for example Supabase). Same behaviour as db.js (MySQL):
 * everything is loaded into memory on start-up and each change is written straight to the
 * database in order, with retries. Used automatically when DATABASE_URL starts with postgres://
 * Run ONE Node process per database.
 */
const { Pool } = require('pg');

const url = process.env.DATABASE_URL;
const enabled = !!url;
const P = (process.env.DB_PREFIX || 'dp_').replace(/[^a-z0-9_]/gi, '');
const T = (n) => `"${P}${n}"`;
const ts = (iso) => (iso ? new Date(iso) : null);

const DEFS = {
  users: { cols: { email: 'VARCHAR(190)', phone: 'VARCHAR(40)' }, idx: ['email', 'phone'], pick: (r) => ({ email: r.email || null, phone: r.phone || null }) },
  bookings: {
    cols: { ref: 'VARCHAR(24) NOT NULL', user_id: 'VARCHAR(40)', status: 'VARCHAR(30)', check_in: 'DATE', nights: 'INT', stay_slug: 'VARCHAR(80)' },
    unique: ['ref'], idx: ['user_id', 'status', 'check_in', 'stay_slug'],
    pick: (r) => ({ ref: r.ref, user_id: r.userId || null, status: r.status || null, check_in: r.checkIn || null, nights: r.nights == null ? null : r.nights, stay_slug: (r.stay && r.stay.slug) || null }),
  },
  enquiries: { cols: { status: 'VARCHAR(20)', email: 'VARCHAR(190)' }, idx: ['status'], pick: (r) => ({ status: r.status || null, email: r.email || null }) },
  quotes: { cols: { status: 'VARCHAR(20)', email: 'VARCHAR(190)' }, idx: ['status'], pick: (r) => ({ status: r.status || null, email: r.email || null }) },
  admins: { cols: { username: 'VARCHAR(60) NOT NULL' }, unique: ['username'], idx: [], pick: (r) => ({ username: r.username }) },
  media: { cols: { kind: 'VARCHAR(12)' }, idx: ['kind'], pick: (r) => ({ kind: r.kind || null }) },
};
const COLLECTIONS = Object.keys(DEFS);

let pool = null;
const state = { ok: !enabled, pending: 0, lastError: '', lastWrite: null };
let cfgInfo = { database: '', host: '' };

function poolConfig() {
  const u = new URL(url);
  cfgInfo = { database: u.pathname.replace(/^\//, ''), host: u.hostname };
  const local = /^(localhost|127\.0\.0\.1|::1)$/.test(u.hostname);
  const ssl = process.env.DB_SSL === '0' || local ? undefined : { rejectUnauthorized: false };
  return { connectionString: url, ssl, max: 5, idleTimeoutMillis: 30000 };
}
if (enabled) { try { poolConfig(); } catch (e) { /* reported on connect */ } }

async function connect() {
  if (!enabled) return;
  pool = new Pool(poolConfig());
  pool.on('error', (e) => console.error('[db] idle connection error:', e.message));
  try { await pool.query('SELECT 1'); } catch (e) {
    throw new Error(`Cannot connect to the database "${cfgInfo.database}" on ${cfgInfo.host}: ${e.message}`);
  }
  for (const [name, d] of Object.entries(DEFS)) {
    const cols = Object.entries(d.cols).map(([c, t]) => `"${c}" ${t}`).join(', ');
    await pool.query(`CREATE TABLE IF NOT EXISTS ${T(name)} (
      id VARCHAR(40) NOT NULL PRIMARY KEY, created_at TIMESTAMPTZ(3), updated_at TIMESTAMPTZ(3), ${cols}, data TEXT NOT NULL)`);
    for (const c of d.unique || []) await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS "${P}${name}_u_${c}" ON ${T(name)} ("${c}")`);
    for (const c of d.idx || []) await pool.query(`CREATE INDEX IF NOT EXISTS "${P}${name}_i_${c}" ON ${T(name)} ("${c}")`);
  }
  await pool.query(`CREATE TABLE IF NOT EXISTS ${T('content')} (name VARCHAR(40) NOT NULL PRIMARY KEY, updated_at TIMESTAMPTZ(3), data TEXT NOT NULL)`);
  await pool.query(`CREATE TABLE IF NOT EXISTS ${T('content_history')} (
    id SERIAL PRIMARY KEY, file_key VARCHAR(80) NOT NULL UNIQUE, name VARCHAR(40) NOT NULL, note VARCHAR(400), saved_at TIMESTAMPTZ(3), data TEXT NOT NULL)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS "${P}content_history_i_name" ON ${T('content_history')} (name)`);
  state.ok = true;
}

let chain = Promise.resolve();
function enqueue(label, fn) {
  state.pending += 1;
  chain = chain.then(async () => {
    let last;
    for (let i = 0; i < 4; i++) {
      try { await fn(); state.ok = true; state.lastError = ''; state.lastWrite = new Date().toISOString(); return; } catch (e) {
        last = e; await new Promise((r) => setTimeout(r, 400 * (i + 1) * (i + 1)));
      }
    }
    state.ok = false; state.lastError = `${label}: ${last.message}`;
    console.error(`[db] write failed after retries (${label}): ${last.message}`);
  }).finally(() => { state.pending -= 1; });
}
const flush = () => chain;

async function loadAll(name) {
  const { rows } = await pool.query(`SELECT data FROM ${T(name)} ORDER BY created_at, id`);
  return rows.map((r) => JSON.parse(r.data));
}

function upsertSql(name, rec) {
  const extra = DEFS[name].pick(rec);
  const cols = ['id', 'created_at', 'updated_at', ...Object.keys(extra), 'data'];
  const vals = [rec.id, ts(rec.createdAt), ts(rec.updatedAt || rec.createdAt), ...Object.values(extra), JSON.stringify(rec)];
  const upd = cols.filter((c) => c !== 'id' && c !== 'created_at').map((c) => `"${c}"=EXCLUDED."${c}"`).join(', ');
  return [`INSERT INTO ${T(name)} (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}) ON CONFLICT (id) DO UPDATE SET ${upd}`, vals];
}
function saveRecord(name, rec) {
  const [sql, vals] = upsertSql(name, rec);
  enqueue(`save ${name}`, () => pool.query(sql, vals));
}
function deleteRecord(name, id) { enqueue(`delete ${name}`, () => pool.query(`DELETE FROM ${T(name)} WHERE id = $1`, [id])); }
async function bulkInsert(name, items) {
  for (const rec of items) { const [sql, vals] = upsertSql(name, rec); await pool.query(sql, vals); }
}

async function loadContent() {
  const live = (await pool.query(`SELECT name, data FROM ${T('content')}`)).rows;
  const hist = (await pool.query(`SELECT file_key, name, note, saved_at, data FROM ${T('content_history')} ORDER BY saved_at, id`)).rows;
  return {
    live: Object.fromEntries(live.map((r) => [r.name, JSON.parse(r.data)])),
    history: hist.map((h) => ({ file: h.file_key, name: h.name, note: h.note || '', savedAt: new Date(h.saved_at).toISOString(), data: JSON.parse(h.data) })),
  };
}
function saveContent(name, obj) {
  const json = JSON.stringify(obj);
  enqueue(`content ${name}`, () => pool.query(`INSERT INTO ${T('content')} (name, updated_at, data) VALUES ($1, $2, $3) ON CONFLICT (name) DO UPDATE SET updated_at=EXCLUDED.updated_at, data=EXCLUDED.data`, [name, new Date(), json]));
}
function deleteContent(name) { enqueue(`reset ${name}`, () => pool.query(`DELETE FROM ${T('content')} WHERE name = $1`, [name])); }
function addHistory(e) {
  const json = JSON.stringify(e.data);
  enqueue(`history ${e.name}`, () => pool.query(`INSERT INTO ${T('content_history')} (file_key, name, note, saved_at, data) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (file_key) DO NOTHING`, [e.file, e.name, String(e.note || '').slice(0, 400), ts(e.savedAt), json]));
}
function pruneHistory(name, keep) {
  enqueue(`prune ${name}`, () => pool.query(
    `DELETE FROM ${T('content_history')} WHERE name = $1 AND id NOT IN (SELECT id FROM ${T('content_history')} WHERE name = $1 ORDER BY saved_at DESC, id DESC LIMIT ${Number(keep) | 0})`, [name]));
}
async function importContent(live, history) {
  for (const [name, obj] of Object.entries(live)) await pool.query(`INSERT INTO ${T('content')} (name, updated_at, data) VALUES ($1, $2, $3) ON CONFLICT (name) DO UPDATE SET data=EXCLUDED.data`, [name, new Date(), JSON.stringify(obj)]);
  for (const e of history) await pool.query(`INSERT INTO ${T('content_history')} (file_key, name, note, saved_at, data) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (file_key) DO NOTHING`, [e.file, e.name, String(e.note || '').slice(0, 400), ts(e.savedAt), JSON.stringify(e.data)]);
}

const status = () => ({ enabled, ok: state.ok, pending: state.pending, lastError: state.lastError, lastWrite: state.lastWrite, database: enabled ? cfgInfo.database : '', host: enabled ? cfgInfo.host : '' });
const close = async () => { await flush(); if (pool) await pool.end(); };

module.exports = { enabled, COLLECTIONS, connect, loadAll, saveRecord, deleteRecord, bulkInsert, loadContent, saveContent, deleteContent, addHistory, pruneHistory, importContent, flush, status, close };
