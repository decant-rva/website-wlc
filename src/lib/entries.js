import { getCollection } from 'astro:content';

let cache;

/** Every content entry, keyed by its public path. */
export async function allEntries() {
  if (!cache) {
    const lists = await Promise.all(['pages', 'posts', 'products'].map((c) => getCollection(c)));
    cache = new Map(lists.flat().map((e) => [e.data.path, e]));
    if (cache.size !== lists.flat().length) throw new Error('Two content files share the same path');
  }
  return cache;
}

/** First photo ID referenced in an entry body, for listing cards. */
export function firstPhoto(entry) {
  const m = (entry.body || '').match(/\(wix:([^)\s]+)\)/);
  return m ? decodeURIComponent(m[1]) : null;
}

export const LISTING = new Set(['blog-index', 'blog-category', 'blog-tag', 'store-category']);

const PARENT = { post: '/blog', product: '/catalog', 'store-category': '/catalog', catalog: '/catalog',
  'blog-category': '/blog', 'blog-tag': '/blog' };

// Pages whose place in the site is not in the menu: the page above each one.
const CATALOG_PAGES = ['/chandelier-pendant-catalog', '/drape-walls-backdrops-canopies', '/hanging-decor', '/led-lighting-catalog',
  '/catalog/string-lighting-catalog', '/catalog/silk-florals-catalog', '/catalog/standing-lighting-decor',
  '/catalog/table-lighting-decor-catalog', '/catalog/event-wedding-band-video', '/catalog/special-effects', '/stages'];
const ABOVE = { ...Object.fromEntries([...CATALOG_PAGES, '/silk-florals', '/led-dance-floor', '/live-audio'].map((p) => [p, '/catalog'])) };

// The catalog page a product is on: the first one above that links to it, or one found from its name.
const BY_NAME = [[/drape/, '/drape-walls-backdrops-canopies'], [/chandelier|art-light|pendant|katherine|townsend/, '/chandelier-pendant-catalog'],
  [/lamp/, '/catalog/table-lighting-decor-catalog'], [/stag(e|ing)|flag/, '/stages'], [/dance-floor/, '/led-dance-floor']];
function catalogOf(path, entries) {
  const links = (body) => {
    for (let i = body.indexOf(path); i >= 0; i = body.indexOf(path, i + 1)) if (!/[\w-]/.test(body[i + path.length] || '')) return true;
    return false;
  };
  return CATALOG_PAGES.find((p) => links(decodeLinks(entries.get(p)?.body || ''))) || BY_NAME.find(([re]) => re.test(path))?.[1];
}
// Links in a body may be percent-encoded (the accented product names); paths are not.
const decodeLinks = (body) => body.replace(/(?:%[0-9A-F]{2})+/gi, (m) => { try { return decodeURIComponent(m); } catch { return m; } });

/** Breadcrumb trail for a page: [{ name, path }], home first. Empty on the home page. */
export function trail(entry, entries, nav) {
  if (entry.data.path === '/') return [];
  const out = [{ name: 'Home', path: '/' }];
  let parentPath = ABOVE[entry.data.path] || PARENT[entry.data.template];
  if (entry.data.template === 'product') parentPath = catalogOf(entry.data.path, entries) || parentPath;
  if (!parentPath) {
    const group = nav.find((n) => (n.children || []).some((c) => c.href === entry.data.path));
    if (group) parentPath = group.href;
  }
  const parent = parentPath && entries.get(parentPath);
  // The page above, with everything above it.
  if (parent) out.push(...trail(parent, entries, nav).slice(1));
  const own = nav.flatMap((n) => [n, ...(n.children || [])]).find((n) => n.href === entry.data.path);
  out.push({ name: own ? own.label : entry.data.title.split(' | ')[0], path: entry.data.path });
  return out;
}

/** Posts, newest first. */
export async function latestPosts(n) {
  const entries = await allEntries();
  return [...entries.values()]
    .filter((e) => e.data.template === 'post')
    .sort((a, b) => String(b.data.schema?.datePublished || '').localeCompare(String(a.data.schema?.datePublished || '')))
    .slice(0, n);
}
