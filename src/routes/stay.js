'use strict';
const express = require('express');
const d = require('../lib/data');

// Accommodation pages now live under each destination (/destinations/the-farm/rooms etc).
// These old addresses keep working and send visitors to the first destination that has stays.
const router = express.Router();
const home = () => (d.destinations.find((x) => x.bookable) || d.destinations[0] || { slug: 'the-farm' }).slug;
const qs = (req) => { const i = req.originalUrl.indexOf('?'); return i < 0 ? '' : req.originalUrl.slice(i); };
router.get('/', (req, res) => res.redirect(301, `/destinations/${home()}#stay`));
router.get('/rooms', (req, res) => res.redirect(301, `/destinations/${home()}/rooms${qs(req)}`));
router.get('/availability', (req, res) => res.redirect(301, `/destinations/${home()}/availability${qs(req)}`));
router.get('/camping-and-glamping', (req, res) => res.redirect(301, `/destinations/${home()}/camping-and-glamping${qs(req)}`));

module.exports = router;
