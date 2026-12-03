// Where the "Catalog" button of each group in "My items" goes (src/scripts/quote-cart.js): the page you add
// more of that kind from. Services with no catalog of their own go to the nearest page that has some.
export const CATALOGS = {
  Chandeliers: '/chandelier-pendant-catalog',
  'Decor Lighting': '/catalog/table-lighting-decor-catalog',
  Drapes: '/drape-walls-backdrops-canopies',
  'Dance Floor Lighting': '/led-lighting-catalog',
  Gobos: '/led-lighting-catalog',
  'Silk Florals & Trees': '/silk-florals',
  Uplighting: '/led-lighting-catalog',
  'LED Dance Floor': '/led-dance-floor',
  Decor: '/hanging-decor',
  'String Lighting': '/catalog/string-lighting-catalog',
  'Pin Spots': '/led-lighting-catalog',
  'Special Effects': '/catalog/special-effects',
  Video: '/catalog/event-wedding-band-video',
  'Live Audio': '/live-audio',
  Staging: '/stages',
  'Package looks': '/wedding-decor-package-cost',
};
export const catalogFor = (service) => (Object.hasOwn(CATALOGS, service) ? CATALOGS[service] : '/catalog');
