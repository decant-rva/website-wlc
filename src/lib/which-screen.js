// Which screen a visitor needs, for /catalog/event-wedding-band-video.
//
// Three answers (inside or outside, daylight or dark, how many people) pick one of three products.
// What the product pages say decides it: video walls "can work in direct sunlight", projectors are
// "best inside", TVs "can be set up at any indoor location". Where the pages do not decide (how big a
// crowd outgrows a TV, a bright room with a big crowd) the choice is ours and is a starting point
// for a quote, not a promise. Digital signage is not an answer here: it runs on any of the three.

/** The three screens the chooser can land on. */
export const SCREENS = {
  wall: { name: 'Video Wall', href: '/product-page/video-wall', cta: 'See the Video Wall' },
  proj: { name: 'Projections', href: '/product-page/projections', cta: 'See Projections' },
  tv: { name: 'TV Rental', href: '/product-page/tv-rental', cta: 'See TV Rental' },
};

/** The questions, in page order: the form field, the legend, and each answer's value and label. */
export const QUESTIONS = [
  ['place', 'Inside or outside?', [['in', 'Inside'], ['out', 'Outside']]],
  ['light', 'Sun up or sun down?', [['day', 'Daylight'], ['dark', 'After dark']]],
  ['crowd', 'Who needs to see it?', [['few', 'A few tables'], ['full', 'A full room'], ['big', 'A big crowd']]],
];

/** The answers the page starts on. */
export const START = { place: 'out', light: 'day', crowd: 'full' };

/**
 * The screen for a set of answers, with the reason and a short aside.
 * An answer it does not know counts as the starting one. It refers to nothing outside itself,
 * because the page inlines its source for the form.
 * @param {string} place 'in' or 'out'
 * @param {string} light 'day' or 'dark'
 * @param {string} crowd 'few', 'full' or 'big'
 * @returns {{pick:'wall'|'proj'|'tv',why:string,also:string}}
 */
export function pickScreen(place, light, crowd) {
  const inside = place === 'in';
  const dark = light === 'dark';
  const size = crowd === 'few' || crowd === 'big' ? crowd : 'full';
  if (!inside) {
    if (dark) {
      return {
        pick: 'wall',
        why: "Video walls are great for concerts and outdoor video. They're modular, so the wall can be as big as the crowd needs.",
        also: 'Projectors are best inside.',
      };
    }
    return {
      pick: 'wall',
      why: "Video walls are exceptionally bright and can work in direct sunlight. They're modular too, so we can build one to fit your space.",
      also: "Skip the projector out here. They're best inside.",
    };
  }
  if (size === 'few') {
    return {
      pick: 'tv',
      why: 'Our TVs travel in protective boxes and set up at any indoor location. Put them on stands, on tables, or hang them from truss at any height.',
      also: 'Great for photo albums and signage too.',
    };
  }
  if (size === 'big' && !dark) {
    return {
      pick: 'wall',
      why: "A big crowd in a bright room is where a video wall earns its keep. It's exceptionally bright, and it's modular, so it scales with the room.",
      also: 'Room goes dark for the program? Projection works too.',
    };
  }
  return {
    pick: 'proj',
    why: 'Large scale projections are a great fit for meetings, awards ceremonies and special event features. Projectors are best inside.',
    also: dark ? "A dark room is a projector's best friend." : 'Lots of windows? Ask us about a video wall.',
  };
}
