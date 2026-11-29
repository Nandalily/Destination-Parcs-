'use strict';
const express = require('express');
const d = require('../lib/data');

const router = express.Router();
const base = { activeNav: 'plan' };

// One Plan Your Visit page: first-time info, contact and directions, and the guest's profile.
router.get('/', (req, res) => res.render('pages/plan', { ...base, pageTitle: 'Plan Your Visit', p: d.plan.firstTime,
  metaDescription: 'How to get to Destination Parcs, what to bring, opening hours, contact details and your profile.' }));

// Old addresses keep working.
router.get('/first-time', (req, res) => res.redirect(301, '/plan-your-visit'));
router.get('/contact', (req, res) => res.redirect(301, '/plan-your-visit#contact'));
router.get(['/experience', '/accessibility'], (req, res) => res.redirect(301, '/plan-your-visit'));

module.exports = router;
