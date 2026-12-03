'use strict';
/* مجموعة أيقونات خطّية خفيفة (24×24) */
const ICONS = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  dumbbell: '<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="3.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 13h18"/>',
  wallet: '<path d="M4 8V6.5A2.5 2.5 0 0 1 6.5 4H17v4"/><rect x="3" y="7.5" width="18" height="12.5" rx="3.5"/><path d="M16 13.8h2"/>',
  cap: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6 11.3V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.7"/>',
  play: '<rect x="3" y="4" width="18" height="13" rx="3.5"/><path d="M10.3 8.4v4.2l3.6-2.1z"/><path d="M8 20.5h8"/>',
  sliders: '<path d="M4 6h9M19 6h1M4 12h3M13 12h7M4 18h11M21 18h-1"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5 9.5 17 19 7.5"/>',
  trash: '<path d="M4 7h16M10 11v5.5M14 11v5.5M6 7l.9 12.2A1.5 1.5 0 0 0 8.4 20.6h7.2a1.5 1.5 0 0 0 1.5-1.4L18 7M9 7V4.5h6V7"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.8 1.8H4.2z"/><path d="M10 21h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M20 14.6A8 8 0 0 1 9.4 4 8 8 0 1 0 20 14.6z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.2 2"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chevL: '<path d="M14.5 5 7.5 12l7 7"/>',
  chevR: '<path d="M9.5 5l7 7-7 7"/>',
  download: '<path d="M12 4v11M7.5 11 12 15.5l4.5-4.5M5 20h14"/>',
  upload: '<path d="M12 16V5M7.5 9 12 4.5 16.5 9M5 20h14"/>',
  flame: '<path d="M12 3c.8 3.8 5 5.2 5 10a5 5 0 0 1-10 0c0-2 .9-3.2 2-4.2 0 1.8.9 3 2 3 .3-2.600-.6-5 1-8.800z"/>',
  repeat: '<path d="M4 11V9a3 3 0 0 1 3-3h11l-2.500-2.500M20 13v2a3 3 0 0 1-3 3H6l2.500 2.500"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r=".9" fill="currentColor"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  edit: '<path d="M4 20l.9-4L16.5 4.400a2.100 2.100 0 0 1 3 3L7.900 19.100z"/><path d="M14.500 6.500l3 3"/>',
  spark: '<path d="M12 3.500l2.300 5.200 5.200 2.300-5.200 2.300L12 18.500l-2.300-5.200L4.500 11l5.200-2.300z"/>',
  dots: '<circle cx="5.500" cy="12" r="1.300" fill="currentColor"/><circle cx="12" cy="12" r="1.300" fill="currentColor"/><circle cx="18.500" cy="12" r="1.300" fill="currentColor"/>',
  coins: '<ellipse cx="9" cy="7" rx="5.500" ry="3"/><path d="M3.500 7v4c0 1.700 2.500 3 5.500 3s5.500-1.300 5.500-3V7"/><path d="M14.500 10.500c3 0 6-1 6-2.800M20.500 7.700v8.800c0 1.700-2.700 3-6 3-1.500 0-2.800-.3-3.900-.8"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  alert: '<path d="M12 4 2.800 19.500h18.400z"/><path d="M12 10v4.500M12 17.300v.1"/>',
  user: '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20c.7-3.700 3.700-5.500 7.500-5.500s6.800 1.800 7.500 5.500"/>',
  phone: '<rect x="6.500" y="2.500" width="11" height="19" rx="3"/><path d="M10.500 18.500h3"/>',
  layers: '<path d="M12 3.500 3 8.500l9 5 9-5z"/><path d="M3 12.500l9 5 9-5M3 16.500l9 5 9-5"/>',
  book: '<path d="M5 4.500h10.500A2.500 2.500 0 0 1 18 7v13H7.500A2.500 2.500 0 0 1 5 17.500z"/><path d="M5 17.500A2.500 2.500 0 0 1 7.500 15H18"/>'
};

function icon(name, size = 20, cls = '') {
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}
