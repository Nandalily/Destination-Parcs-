'use strict';
// Starting content for the Festive Season Offers on the Seasonal Breaks page.
// Once the admin saves Festive offers, the saved version wins over this.
module.exports = {
  show: true,
  title: 'Festive Season Offers',
  dates: '1 December 2026 to 10 January 2027',
  intro: 'Stay at The Farm over the festive season. Choose a package, then book online or message our manager.',
  image: '/images/festive/flyer-1.jpg',
  contact: { name: 'Martin Musoke, Manager', phone: '+256 784 083583', address: 'The Farm, along Mityana Road, Bujuuko, Uganda' },
  offers: [
    { key: 'christmas-special', name: 'Christmas Special', price: 'UGX 1,750,000 / couple', dates: '23 to 26 December 2026', image: '/images/festive/flyer-2.jpg', show: true,
      details: ['Three nights\' accommodation with daily breakfast', 'X-Mas Cooking Academy: guests prepare part of the festive meal', 'Christmas Day lunch and Christmas Eve campfire dinner', 'Face painting and kids\' activities, with a Santa visit', 'Forest Nature Walk, Archery Mini Crossbow and Football Fun Challenge', 'Late check-out on 26 December'] },
    { key: 'new-year-special', name: 'New Year Special', price: 'UGX 1,950,000 / couple', dates: '30 December 2026 to 2 January 2027', image: '/images/festive/flyer-3.jpg', show: true,
      details: ['Three nights\' accommodation with daily breakfast', 'New Year\'s Eve campfire gala dinner and midnight countdown', 'Compass & Night Hike and Silent Trust Walk', 'Cycling & Off-Road Explorer and Tree Discovery Experience', 'New Year\'s Day brunch', 'Late check-out on 2 January'] },
    { key: 'family-fun-package', name: 'Family Fun Package', price: 'UGX 550,000 / family / night', dates: '1 to 31 December 2026', image: '/images/festive/flyer-4.jpg', show: true,
      details: ['Family accommodation for 2 adults and up to 2 children, with breakfast', 'Face Painting, Build Nature House, Football Fun Challenge and Crazy Pool Table for the kids', 'Archery Mini Crossbow and Forest Nature Walk for the whole family', 'Interactive Forest Challenge as a family team activity'] },
    { key: 'weekend-nature-getaway', name: 'Weekend Nature Getaway', price: 'UGX 600,000 / room / 2 nights', dates: 'Fridays to Sundays, 4 to 20 December 2026', image: '/images/festive/flyer-5.jpg', show: true,
      details: ['Two nights\' accommodation with daily breakfast', 'Saturday evening dinner around the Fire Building & Camp Fire experience', 'Forest Nature Walk and Tree Discovery Experience', 'Cycling & Off-Road Explorer on Sunday morning', 'Late check-out at 2:00 pm on Sunday'] },
    { key: 'festive-adventure-stay', name: 'Festive Adventure Stay', price: 'From UGX 250,000 per night', dates: '1 to 31 December 2026', image: '/images/festive/flyer-6.jpg', show: true,
      details: ['Overnight accommodation in a cottage or tent, with breakfast', 'Two complimentary activities per guest from the Festive Activities list', 'Complimentary Wi-Fi and secure parking', 'Welcome drink on arrival'] },
  ],
};
