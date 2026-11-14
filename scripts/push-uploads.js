#!/usr/bin/env node
'use strict';
// Usage: node scripts/push-uploads.js
// Copies every photo and video in the local uploads folder to the Supabase Storage bucket.
// Use it once after switching to Supabase, so pictures uploaded earlier appear there too.
require('../src/lib/env');
const fs = require('fs');
const path = require('path');
const remote = require('../src/lib/remote');
const uploads = require('../src/lib/uploads');

(async () => {
  if (!remote.enabled) { console.error('Set SUPABASE_URL and SUPABASE_SERVICE_KEY first.'); process.exit(1); }
  let n = 0; let bad = 0;
  for (const dir of ['images', 'thumbs', 'videos']) {
    const folder = path.join(uploads.ROOT, dir);
    if (!fs.existsSync(folder)) continue;
    for (const f of fs.readdirSync(folder)) {
      try { await remote.put(`${dir}/${f}`, path.join(folder, f)); n += 1; } catch (e) { bad += 1; console.error(`${dir}/${f}: ${e.message}`); }
    }
  }
  console.log(`Copied ${n} files${bad ? `, ${bad} failed` : ''}.`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
