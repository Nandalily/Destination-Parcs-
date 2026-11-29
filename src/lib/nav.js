'use strict';
const d = require('./data');

// Five menu items and the Book Now button. Each dropdown has 8 links or fewer.
// Built per request so admin edits (new breaks, etc.) show up straight away.
const build = () => [
  {
    key: 'destinations', label: 'Destinations', href: '/destinations',
    links: [
      { label: 'All Destinations', href: '/destinations' },
      // Each destination that has stays gets its own Accommodation, Rooms and Availability pages.
      ...d.destinations.slice(0, 2).map((x) => ({
        label: x.name, href: `/destinations/${x.slug}`,
        flyout: x.bookable ? [
          { label: 'Accommodation Overview', href: `/destinations/${x.slug}#stay` },
          { label: 'Room Types & Rates', href: `/destinations/${x.slug}/rooms` },
          { label: 'Availability Calendar', href: `/destinations/${x.slug}/availability` },
        ] : undefined,
      })),
      { label: 'Camping or Glamping', href: '/stay/camping-and-glamping' },
      { label: 'Rendezvous Spaces', href: '/destinations/rendezvous-spaces' },
    ],
  },
  {
    key: 'things-to-do', label: 'Things To Do', href: '/things-to-do',
    links: [
      { label: 'Browse All Activities', href: '/things-to-do' },
      { label: 'Activity By Type', href: '/things-to-do', flyout: d.TYPES.map((t) => ({ label: t.name, href: `/things-to-do/type/${t.slug}`, count: d.typeActivities(t.slug).length })) },
      { label: 'Food & Drinks', href: '/things-to-do/food-and-drinks' },
      { label: 'New Activities', href: '/things-to-do/new' },
      { label: 'Upcoming Activities', href: '/things-to-do/upcoming' },
    ],
  },
  {
    key: 'breaks', label: 'Breaks & Packages', href: '/breaks',
    links: [
      { label: 'Seasonal Breaks', href: '/breaks/seasonal', flyout: d.breaks.seasonal.map((b) => ({ label: b.name, href: `/breaks/${b.slug}` })) },
      { label: 'Family & Child-Friendly Breaks', href: '/breaks/family' },
      { label: 'Signature Experiences', href: '/breaks/signature', flyout: d.breaks.signature.map((b) => ({ label: b.name, href: `/breaks/${b.slug}` })) },
      { label: 'Break Durations', href: '/breaks/durations', flyout: d.DURATIONS.map((x) => ({ label: x.name, href: `/breaks/durations#${x.slug}` })) },
    ],
  },
  {
    // Events keeps key "corporate" so its pages stay highlighted.
    key: 'corporate', label: 'Events', href: '/corporate',
    links: [
      { label: 'Meetings & Retreats', href: '/corporate/meetings-and-retreats' },
      { label: 'Team Building & Challenges', href: '/corporate/team-building' },
      { label: 'Nature & CSR Outings', href: '/corporate/nature-and-csr' },
      { label: 'Weddings & Celebrations', href: '/corporate/weddings-and-celebrations' },
      { label: 'Conferences & Venues', href: '/corporate/conferences-and-venues' },
      { label: 'Corporate Planning Checklist', href: '/corporate/checklist' },
      { label: 'Request a Quote', href: '/corporate/quote' },
    ],
  },
  {
    // One page; the dropdown jumps to its sections.
    key: 'plan', label: 'Plan Your Visit', href: '/plan-your-visit', alsoActive: ['account'],
    links: [
      { label: 'How to Get There', href: '/plan-your-visit#get-there' },
      { label: 'What to Bring', href: '/plan-your-visit#bring' },
      { label: 'What to Expect', href: '/plan-your-visit#expect' },
      { label: 'Opening Hours', href: '/plan-your-visit#hours' },
      { label: 'Safety Tips', href: '/plan-your-visit#safety' },
      { label: 'FAQs', href: '/plan-your-visit#faqs' },
      { label: 'Contact & Directions', href: '/plan-your-visit#contact' },
      { label: 'My Profile', href: '/plan-your-visit#profile' },
    ],
  },
];

module.exports = build;
