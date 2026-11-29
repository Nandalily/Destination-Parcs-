'use strict';
/**
 * Read-model for the public site. Built from src/lib/content.js (defaults + admin edits).
 * Call reload() after any admin save; every consumer reads properties off this one object,
 * so changes appear on the next request without a restart.
 */
const content = require('./content');
const { relatedFor, durationBucket, ageTags } = require('./derive');

// ---- activity types (each has its own landing page). tone = colour family in CSS
const TYPES = [
  { slug: 'outdoor', name: 'Outdoor', category: 'Outdoor', tone: 'leaf', icon: 'tree', blurb: 'Treetops, trails, wildlife and open-air games.' },
  { slug: 'indoor', name: 'Indoor', category: 'Indoor', tone: 'forest', icon: 'waves', blurb: 'Pool, table games, archery and pyjama parties.' },
  { slug: 'creative', name: 'Creative', category: 'Creative', tone: 'gold', icon: 'brush', blurb: 'Nature crafts, art and cooking with local flavours.' },
  { slug: 'sports-and-fitness', name: 'Sports & Fitness', category: 'Sports & Fitness', tone: 'leaf', icon: 'zap', blurb: 'Team sports, archery, trekking, cycling and yoga.' },
  { slug: 'family', name: 'Family', category: 'Family', tone: 'fresh', icon: 'users', blurb: 'Fun that works for every age in your group.' },
  { slug: 'children', name: 'Children', category: 'Children', tone: 'fresh', icon: 'egg', blurb: 'Bright, safe, hands-on fun for young explorers.' },
  { slug: 'seasonal', name: 'Seasonal', category: 'Seasonal', tone: 'bronze', icon: 'gift', blurb: 'Easter, Christmas and festive cosy nights.' },
  { slug: 'relaxing', name: 'Relaxing', category: 'Relaxing', tone: 'mist', icon: 'sun', blurb: 'Walks, yoga, sound bathing and campfires.' },
];
const typeBySlug = Object.fromEntries(TYPES.map((t) => [t.slug, t]));
const typeByCategory = Object.fromEntries(TYPES.map((t) => [t.category, t]));
const AGE_LABELS = { kids: 'Children', teens: 'Teens', adults: 'Adults' };
const DURATION_LABELS = { short: 'Up to 1 hour', medium: '1 to 2 hours', long: '2 hours or more', day: 'Half or full day', evening: 'Evening or overnight' };

const DURATION_BASE = [
  { slug: 'day-visit', name: 'Day Visit', nights: [0] },
  { slug: 'overnight', name: 'Overnight', nights: [1] },
  { slug: 'weekend', name: 'Weekend', nights: [2] },
  { slug: 'mid-week-stay', name: 'Mid-week Stay', nights: [3] },
  { slug: 'week-stay', name: 'Week Stay', nights: [5, 6, 7] },
];

const DEFAULT_MEALS = [
  { slug: 'self-catering', name: 'Self-catering', blurb: 'No meals included. Bring your own food or buy on site.', price: '', when: 'any', active: true },
  { slug: 'day-lunch', name: 'Lunch included', blurb: 'A hot lunch for everyone in your party during your day visit.', price: '', when: 'day', active: true },
  { slug: 'breakfast', name: 'Bed and breakfast', blurb: 'Breakfast each morning of your stay.', price: '', when: 'overnight', active: true },
  { slug: 'half-board', name: 'Half board', blurb: 'Breakfast and dinner each day of your stay.', price: '', when: 'overnight', active: true },
  { slug: 'full-board', name: 'Full board', blurb: 'Breakfast, lunch and dinner each day of your stay.', price: '', when: 'overnight', active: true },
];

const FESTIVE_DEFAULT = require('./festive-defaults');
const MENU_CATEGORIES = ['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Drinks'];
const DEFAULT_MENU = [{"slug": "rolex", "name": "Rolex", "category": "Breakfast", "blurb": "Chapati rolled with a fried egg, tomato and cabbage.", "price": "", "vegetarian": true, "active": true}, {"slug": "katogo", "name": "Katogo", "category": "Breakfast", "blurb": "Matooke cooked with beef or vegetables, served hot.", "price": "", "vegetarian": false, "active": true}, {"slug": "millet-porridge", "name": "Millet porridge", "category": "Breakfast", "blurb": "Warm millet porridge, lightly sweetened.", "price": "", "vegetarian": true, "active": true}, {"slug": "fresh-fruit-platter", "name": "Fresh fruit platter", "category": "Breakfast", "blurb": "Seasonal fruit from the farm and local markets.", "price": "", "vegetarian": true, "active": true}, {"slug": "eggs-toast-and-tea-or-coffee", "name": "Eggs, toast and tea or coffee", "category": "Breakfast", "blurb": "Eggs your way, toast, and a hot drink.", "price": "", "vegetarian": true, "active": true}, {"slug": "matooke-with-groundnut-sauce", "name": "Matooke with groundnut sauce", "category": "Lunch", "blurb": "Steamed matooke with a rich groundnut sauce.", "price": "", "vegetarian": true, "active": true}, {"slug": "posho-and-beans", "name": "Posho and beans", "category": "Lunch", "blurb": "Maize meal with slow-cooked beans and greens.", "price": "", "vegetarian": true, "active": true}, {"slug": "grilled-tilapia-with-chips", "name": "Grilled tilapia with chips", "category": "Lunch", "blurb": "Whole grilled tilapia, chips and kachumbari.", "price": "", "vegetarian": false, "active": true}, {"slug": "chicken-and-rice", "name": "Chicken and rice", "category": "Lunch", "blurb": "Roast chicken pieces with rice and vegetables.", "price": "", "vegetarian": false, "active": true}, {"slug": "luwombo", "name": "Luwombo", "category": "Dinner", "blurb": "Chicken or beef stew steamed in banana leaves, served with rice or matooke.", "price": "", "vegetarian": false, "active": true}, {"slug": "goat-stew-with-pilau", "name": "Goat stew with pilau", "category": "Dinner", "blurb": "Tender goat stew with spiced pilau rice.", "price": "", "vegetarian": false, "active": true}, {"slug": "vegetable-curry-with-chapati", "name": "Vegetable curry with chapati", "category": "Dinner", "blurb": "A mild vegetable curry served with fresh chapati.", "price": "", "vegetarian": true, "active": true}, {"slug": "samosas", "name": "Samosas", "category": "Snacks", "blurb": "Crisp pastries with a meat or vegetable filling.", "price": "", "vegetarian": false, "active": true}, {"slug": "roasted-maize", "name": "Roasted maize", "category": "Snacks", "blurb": "Maize roasted over the campfire.", "price": "", "vegetarian": true, "active": true}, {"slug": "chapati-and-tea", "name": "Chapati and tea", "category": "Snacks", "blurb": "Soft chapati with a hot cup of tea.", "price": "", "vegetarian": true, "active": true}, {"slug": "fresh-passion-fruit-juice", "name": "Fresh passion fruit juice", "category": "Drinks", "blurb": "Pressed from fresh passion fruit.", "price": "", "vegetarian": false, "active": true}, {"slug": "ugandan-coffee", "name": "Ugandan coffee", "category": "Drinks", "blurb": "Freshly brewed local coffee.", "price": "", "vegetarian": false, "active": true}, {"slug": "masala-tea", "name": "Masala tea", "category": "Drinks", "blurb": "Spiced milk tea.", "price": "", "vegetarian": false, "active": true}, {"slug": "mineral-water", "name": "Mineral water", "category": "Drinks", "blurb": "Still bottled water.", "price": "", "vegetarian": false, "active": true}, {"slug": "soft-drinks", "name": "Soft drinks", "category": "Drinks", "blurb": "Assorted sodas.", "price": "", "vegetarian": false, "active": true}];

function build() {
  const site = content.get('site');
  const act = content.get('activities');
  const breaksRaw = content.get('breaks');
  const stay = content.get('stay');
  const destinations = content.get('destinations').destinations;
  const pages = content.get('pages');
  const plan = content.get('plan');
  const corporate = content.get('corporate');

  // ---- activities (published only)
  const published = act.activities.filter((a) => !a.hidden);
  const activities = published.map((a) => ({
    ...a,
    categories: a.categories || [],
    photos: a.photos || [],
    videos: a.videos || [],
    types: (a.categories || []).map((c) => typeByCategory[c]).filter(Boolean),
    tone: (typeByCategory[(a.categories || [])[0]] || { tone: 'leaf' }).tone,
    typeSlugs: (a.categories || []).map((c) => (typeByCategory[c] || {}).slug).filter(Boolean),
    durationBucket: a.durationBucket || durationBucket(a.duration),
    ages: a.ages && a.ages.length ? a.ages : ageTags(a.suitableFor),
  }));
  activities.forEach((a) => { a.related = relatedFor(a, activities); });
  const actBySlug = Object.fromEntries(activities.map((a) => [a.slug, a]));
  const hydrate = (list) => list.map((i) => ({ ...i, activity: i.slug ? actBySlug[i.slug] || null : null }));

  const typeActivities = (typeSlug) => activities.filter((a) => a.typeSlugs.includes(typeSlug));
  const typeGroups = (typeSlug) => {
    const groups = act.groups[typeSlug];
    const all = typeActivities(typeSlug);
    if (!groups) return [{ name: 'All activities', items: all }];
    const used = new Set();
    const out = groups.map((g) => {
      const items = g.items.map((s) => actBySlug[s]).filter((a) => a && a.typeSlugs.includes(typeSlug));
      items.forEach((a) => used.add(a.slug));
      return { name: g.name, items };
    }).filter((g) => g.items.length);
    const rest = all.filter((a) => !used.has(a.slug));
    if (rest.length) out.push({ name: out.length ? 'More to enjoy' : 'All activities', items: rest });
    return out;
  };

  const filterActivities = (q) => {
    let list = activities;
    const val = (k) => (typeof q[k] === 'string' ? q[k].trim() : '');
    const type = val('type');
    if (type && typeBySlug[type]) list = list.filter((a) => a.typeSlugs.includes(type));
    const age = val('age');
    if (AGE_LABELS[age]) list = list.filter((a) => a.ages.includes(age));
    const dur = val('duration');
    if (DURATION_LABELS[dur]) list = list.filter((a) => a.durationBucket === dur);
    const setting = val('setting');
    if (setting === 'Indoor' || setting === 'Outdoor') list = list.filter((a) => a.setting === setting);
    if (val('corporate') === '1') list = list.filter((a) => a.corporate);
    const cat = val('cat');
    if (cat && type && act.groups[type]) {
      const g = act.groups[type].find((x) => x.name.toLowerCase().startsWith(cat.toLowerCase()));
      if (g) list = list.filter((a) => g.items.includes(a.slug));
    }
    const s = val('q').toLowerCase();
    if (s) list = list.filter((a) => (a.name + ' ' + a.description).toLowerCase().includes(s));
    return list;
  };

  // ---- breaks (published only)
  const vis = (list) => (list || []).filter((b) => !b.hidden);
  const breaks = { seasonal: vis(breaksRaw.seasonal), other: vis(breaksRaw.other), signature: vis(breaksRaw.signature), durations: breaksRaw.durations };
  const allBreaks = [
    ...breaks.seasonal.map((b) => ({ ...b, kind: 'seasonal', group: 'Seasonal Breaks' })),
    ...breaks.other.map((b) => ({ ...b, kind: 'family', group: 'Family & Child-Friendly Breaks' })),
    ...breaks.signature.map((b) => ({ ...b, kind: 'signature', group: 'Signature Experiences' })),
  ].map((b) => ({
    ...b,
    photos: b.photos || [],
    videos: b.videos || [],
    inclusions: hydrate(b.inclusions || []),
    blurb: b.feel || `${b.timing || 'Any time'}. For ${String(b.guests || 'everyone').toLowerCase()}.`,
  }));
  const breakBySlug = Object.fromEntries(allBreaks.map((b) => [b.slug, b]));

  const DURATIONS = DURATION_BASE.map((d) => {
    const src = breaksRaw.durations.find((x) => x.name.toLowerCase() === d.name.toLowerCase());
    return { ...d, length: src ? src.length : '', use: src ? src.use : '' };
  });

  // meal plans guests can pick when booking (stored with the stay content; falls back to the defaults
  // below when the live stay content has none yet, so older saved content still shows the choices)
  const mealsAll = stay.meals && stay.meals.length ? stay.meals : DEFAULT_MEALS;
  const mealPlans = mealsAll.filter((m) => m.active !== false);
  const mealBySlug = Object.fromEntries(mealPlans.map((m) => [m.slug, m]));
  // food menu (dishes), grouped by category; falls back to the sample menu until the admin saves one
  const menuAll = Array.isArray(stay.menu) ? stay.menu : DEFAULT_MENU;
  const menuItems = menuAll.filter((m) => m.active !== false);
  const menuBySlug = Object.fromEntries(menuItems.map((m) => [m.slug, m]));
  const menuGroups = MENU_CATEGORIES.map((c) => ({ name: c, items: menuItems.filter((m) => m.category === c) })).filter((g) => g.items.length);
  // festive season offers (Seasonal Breaks page); falls back to the defaults until the admin saves some
  const festive = breaksRaw.festive || FESTIVE_DEFAULT;
  const stayOptions = stay.options;
  const stayBySlug = Object.fromEntries(stayOptions.map((s) => [s.slug, s]));

  const corpTeam = corporate.teamBuilding.map((t) => ({ ...t, activity: actBySlug[t.slug] || null }));
  const corpNature = corporate.nature.map((n) => ({
    ...n,
    activity: activities.find((a) => a.name.toLowerCase() === n.name.replace(/\s*\(.*\)/, '').toLowerCase()) || null,
  }));

  // ---- pages (home) with safe defaults
  const pagesOut = {
    banners: {}, gallery: [], ...pages,
    seasonalBanner: { show: true, ...(pages.seasonalBanner || {}) },
  };

  return {
    site, TYPES, typeBySlug, activities, actBySlug, typeActivities, typeGroups, filterActivities,
    AGE_LABELS, DURATION_LABELS, breaks, allBreaks, breakBySlug, DURATIONS, destinations, stayOptions, stayBySlug, mealPlans, mealBySlug, mealsAll, menuAll, menuItems, menuBySlug, menuGroups, MENU_CATEGORIES, festive,
    corporate, corpTeam, corpNature, pages: pagesOut, plan,
    newActivities: activities.filter((a) => a.isNew),
    upcomingActivities: activities.filter((a) => a.isUpcoming),
    hydrate,
  };
}

const api = {};
const reload = () => { Object.assign(api, build()); return api; };
reload();
api.reload = reload;
api.TYPES = TYPES;

module.exports = api;
