'use strict';
const express = require('express');
const d = require('../lib/data');
const store = require('../lib/store');
const media = require('../lib/media');
const { flash, clean, isEmail, normPhone, isPhone, limiter } = require('../lib/util');

const router = express.Router();

router.get('/', (req, res) => {
  const featured = d.pages.featuredSignature.map((s) => d.breakBySlug[s]).filter(Boolean);
  res.render('pages/home', {
    pageTitle: 'Extraordinary places. Lasting memories.',
    bodyClass: 'is-home',
    featured,
    newActs: d.newActivities,
    upcoming: d.upcomingActivities,
    jsonLd: {
      '@context': 'https://schema.org', '@type': 'TouristAttraction', name: d.site.name,
      description: d.site.description, slogan: d.site.tagline,
      address: { '@type': 'PostalAddress', streetAddress: 'Katuulo, Bujuuko-Mityana Road', addressCountry: 'UG' },
    },
  });
});

router.get('/gallery', (req, res) => {
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  let albums = (d.pages.albums || []).filter((a) => a && a.items && a.items.length).map((a) => ({ name: a.name, slug: slug(a.name), items: a.items }));
  // The pictures that were already on the gallery (home gallery, or the built-in set) always stay,
  // as the "Highlights" album. New albums are added alongside them, never in place of them.
  const used = new Set();
  albums.forEach((a) => a.items.forEach((t) => used.add(t.src)));
  const home = (d.pages.gallery || []).filter((g) => g && g.src);
  const base = (home.length ? home : media.list('gallery').map((src) => ({ type: 'image', src, caption: '' })))
    .filter((t) => !used.has(t.src));
  if (base.length) albums.unshift({ name: albums.length ? 'Highlights' : 'All photos', slug: albums.length ? 'highlights' : 'all', items: base });
  res.render('pages/gallery', {
    pageTitle: 'Photo and video gallery', activeNav: 'plan', albums,
    metaDescription: 'Photos and videos from Destination Parcs, The Farm, Katuulo.',
  });
});

router.get('/destinations', (req, res) => {
  res.render('pages/destinations', {
    pageTitle: 'Destinations', activeNav: 'destinations',
    options: d.stayOptions.filter((s) => s.units > 0),
    metaDescription: 'Explore Destination Parcs locations, starting with The Farm in Katuulo.',
  });
});

router.get('/destinations/rendezvous-spaces', (req, res) => {
  res.render('pages/rendezvous', { pageTitle: 'Rendezvous Spaces', activeNav: 'destinations' });
});

router.get('/destinations/:slug', (req, res, next) => {
  const dest = d.destinations.find((x) => x.slug === req.params.slug);
  if (!dest) return next();
  const topActs = ['aerial-tree-trekking', 'laser-combat', 'bird-watching', 'fire-building-and-campfire', 'farm-visits', 'adventure-golf']
    .map((s) => d.actBySlug[s]).filter(Boolean);
  res.render('pages/destination', {
    pageTitle: dest.name, activeNav: 'destinations', dest, topActs,
    galleryItems: media.items({ ...dest, cover: null, photos: dest.photos || [], slug: dest.slug }, 'destinations', 6),
    metaDescription: dest.short,
  });
});

// Stays belong to a destination: /destinations/the-farm/rooms, /availability, /camping-and-glamping
const stayDest = (req, res, next) => {
  const dest = d.destinations.find((x) => x.slug === req.params.slug);
  if (!dest || !dest.bookable) return next('route');
  res.locals.dest = dest;
  next();
};
const bookable = () => d.stayOptions.filter((s) => s.units > 0);
const stayBase = (dest) => ({ activeNav: 'destinations', dest, crumbs: [['Destinations', '/destinations'], [dest.name, `/destinations/${dest.slug}`], ['Accommodation', `/destinations/${dest.slug}#stay`]] });
router.get('/destinations/:slug/rooms', stayDest, (req, res) => res.render('pages/rooms', { ...stayBase(res.locals.dest), pageTitle: `Room Types & Rates, ${res.locals.dest.name}`, options: bookable().filter((s) => s.kind === 'room') }));
router.get('/destinations/:slug/camping-and-glamping', stayDest, (req, res) => res.render('pages/camping', { ...stayBase(res.locals.dest), pageTitle: `Camping or Glamping, ${res.locals.dest.name}`, options: bookable().filter((s) => ['camping', 'glamping'].includes(s.kind)) }));
router.get('/destinations/:slug/availability', stayDest, (req, res) => {
  const list = bookable();
  const slug = list.find((s) => s.slug === req.query.type) ? req.query.type : (list[0] || {}).slug;
  res.render('pages/availability', { ...stayBase(res.locals.dest), pageTitle: `Availability Calendar, ${res.locals.dest.name}`, options: list, slug, extraScripts: ['/js/calendar.js'] });
});

// Enquiry form (footer, contact page, rendezvous spaces)
router.post('/enquiry', limiter(10), (req, res) => {
  const name = clean(req.body.name, 100);
  let email = clean(req.body.email, 150).toLowerCase();
  let phone = normPhone(req.body.phone);
  if (email && !isEmail(email) && isPhone(normPhone(email))) { phone = phone || normPhone(email); email = ''; } // footer field accepts either
  const message = clean(req.body.message, 2000);
  const topic = clean(req.body.topic, 80) || 'General enquiry';
  const back = /^\/(?!\/)/.test(req.body.back || '') ? req.body.back : '/plan-your-visit#contact';
  if (req.body.website) return res.redirect(back); // honeypot
  if (!name || !message || (!email && !phone) || (email && !isEmail(email)) || (phone && !isPhone(phone))) {
    flash(req, 'error', 'Please give your name, a message, and a valid email or phone number.');
    return res.redirect(back);
  }
  store.enquiries.insert({ name, email, phone, message, topic, status: 'new' });
  flash(req, 'success', 'Thank you. Your message has reached our team and we will reply soon.');
  return res.redirect(back);
});

module.exports = router;
