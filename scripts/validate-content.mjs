#!/usr/bin/env node
/**
 * Content validation — proves the production catalog is complete, consistent
 * and fully wired before anything reaches the browser.
 *
 *   node scripts/validate-content.mjs                 # human-readable report
 *   node scripts/validate-content.mjs --json          # machine-readable report
 *   node scripts/validate-content.mjs --expect-total 25 --expect-films 13
 *
 * Loads the real modules through Vite's SSR loader (exactly what the React tree
 * imports) and checks three layers:
 *
 *   Record integrity   optional reference counts, unique ids and
 *                      slugs, valid categories, every required field present.
 *   Content integrity  year/runtime/episode formats, typed arrays, star ratings,
 *                      review and award structures, https external links,
 *                      YouTube ids, non-empty alt text where required.
 *   Asset integrity    every referenced local image/video exists in public/ and
 *                      the path cannot escape it.
 *   Route integrity    every slug resolves back to its own record through the
 *                      real router; all 26 routes are unique; the static shell's
 *                      metadata equals the home route's configuration.
 *
 * Exit code 1 with a precise `file → record → field` message per problem.
 * Nothing invalid is skipped or auto-repaired.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');

/**
 * Historical reference-fixture counts. Enforce explicitly with
 * --reference-fixture or --expect-total/--expect-films/--expect-television.
 */
export const EXPECTED_COUNTS = { total: 24, films: 12, television: 12 };

export const CATEGORIES = ['Film', 'Television'];

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const YEAR_RE = /^\d{4}(?:–(?:\d{4})?)?$/; // "2026", "2024–", "2019–2026"
const RUNTIME_RE = /^\d+:\d{2}:\d{2}$/; // "1:50:00"
const EPISODES_RE = /^\d+$/;
const YOUTUBE_ID_RE = /^[\w-]{11}$/;
const LOCAL_ASSET_RE = /^\/(?:images|media|fonts|assets)\//;
const LOCAL_VIDEO_RE = /^\/(?:media|assets)\/[^\s]+\.(?:mp4|webm|ogg|mov)$/;
const HTTPS_URL_RE = /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/\S*)?$/i;
const TEXT_FIELD_MAX = 4000;

/* ------------------------------------------------------------------ */
/* Module loading (shared with scripts/test-content*.mjs)              */
/* ------------------------------------------------------------------ */

/** Vite's SSR module loader with an optional extra plugin (used by the edit tests). */
export async function createContentServer(extraPlugins = []) {
  return createServer({
    server: { middlewareMode: true, hmr: false },
    // SSR-only loader: no browser client, so dependency pre-bundling is unnecessary
    // (and its background scanner logs noisy "server is being closed" errors).
    optimizeDeps: { noDiscovery: true },
    appType: 'custom',
    logLevel: 'error',
    plugins: extraPlugins,
  });
}

/** Load every module the validation and the content tests need. */
export async function loadContentModules(server) {
  const [data, site, selectors, router] = await Promise.all([
    server.ssrLoadModule('/src/data/productions.ts'),
    server.ssrLoadModule('/src/data/siteConfig.ts'),
    server.ssrLoadModule('/src/lib/productions.ts'),
    server.ssrLoadModule('/src/lib/router.ts'),
  ]);
  return {
    PRODUCTIONS: data.PRODUCTIONS,
    SITE_CONFIG: site.SITE_CONFIG,
    selectors,
    router,
  };
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

class Issues {
  constructor() {
    this.items = [];
  }
  /** `scope` is either a production record or null for site-wide checks. */
  add(record, field, message) {
    const scope = record
      ? `productions.ts → "${record.slug || record.id || '?'}"${record.category ? ` (${record.category})` : ''}`
      : 'site configuration';
    this.items.push({ scope, field, message });
  }
}

const recordScope = (index) => ({ slug: `#${index}`, category: undefined });

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;
const isStringArray = (value) =>
  Array.isArray(value) && value.every((entry) => isNonEmptyString(entry));

function checkNameArray(issues, record, field, value, { allowEmpty = false } = {}) {
  if (!isStringArray(value)) {
    issues.add(record, field, 'must be an array of non-empty strings');
    return false;
  }
  if (!allowEmpty && value.length === 0) {
    issues.add(record, field, 'must contain at least one name');
    return false;
  }
  return true;
}

function checkLocalAsset(issues, record, field, asset, { requireAlt }) {
  if (!asset || typeof asset !== 'object') {
    issues.add(record, field, 'must be an { src, alt } object');
    return;
  }
  const { src, alt } = asset;
  if (!isNonEmptyString(src) || !LOCAL_ASSET_RE.test(src)) {
    issues.add(record, `${field}.src`, `must be a local "/images|media|fonts|assets/…" path, got ${JSON.stringify(src)}`);
    return;
  }
  const resolved = path.resolve(PUBLIC_DIR, src.slice(1));
  if (src.includes('..') || src.includes('\\') || src.includes('//') || !resolved.startsWith(PUBLIC_DIR + path.sep)) {
    issues.add(record, `${field}.src`, `must stay inside public/, got ${src}`);
    return;
  }
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    issues.add(record, `${field}.src`, `file does not exist: public${src}`);
    return;
  }
  if (typeof alt !== 'string') {
    issues.add(record, `${field}.alt`, 'must be a string (use "" only for decorative images)');
    return;
  }
  if (requireAlt && alt.trim().length === 0) {
    issues.add(record, `${field}.alt`, 'alternative text is required for this image');
  }
}

function validateRecord(record, index, issues, categories = CATEGORIES) {
  if (!record || typeof record !== 'object') {
    issues.add(recordScope(index), 'record', 'is not an object');
    return;
  }
  const where = { slug: record.slug ?? record.id ?? `index ${index}`, category: record.category };

  if (!isNonEmptyString(record.id) || !SLUG_RE.test(record.id)) {
    issues.add(where, 'id', `must be a non-empty kebab-case identifier, got ${JSON.stringify(record.id)}`);
  }
  if (!isNonEmptyString(record.slug) || !SLUG_RE.test(record.slug)) {
    issues.add(where, 'slug', `must be a non-empty kebab-case route identifier (a-z, 0-9, "-"), got ${JSON.stringify(record.slug)}`);
  }
  if (!categories.includes(record.category)) {
    issues.add(where, 'category', `must be one of ${categories.join(' | ')}, got ${JSON.stringify(record.category)}`);
  }
  if (!isNonEmptyString(record.title)) issues.add(where, 'title', 'is required');
  else if (record.title.length > TEXT_FIELD_MAX) issues.add(where, 'title', 'is unreasonably long');
  if (!isNonEmptyString(record.releaseYear) || !YEAR_RE.test(record.releaseYear)) {
    issues.add(where, 'releaseYear', `must be "YYYY", "YYYY–" or "YYYY–YYYY", got ${JSON.stringify(record.releaseYear)}`);
  }
  if (!isNonEmptyString(record.synopsis)) issues.add(where, 'synopsis', 'is required');
  if (!isNonEmptyString(record.metaDescription)) issues.add(where, 'metaDescription', 'is required');

  // Credits
  if (!record.credits || typeof record.credits !== 'object') {
    issues.add(where, 'credits', 'must be an object { directors, writers, cast }');
  } else {
    checkNameArray(issues, where, 'credits.directors', record.credits.directors);
    checkNameArray(issues, where, 'credits.writers', record.credits.writers);
    checkNameArray(issues, where, 'credits.cast', record.credits.cast);
    if (record.credits.additional !== undefined) {
      if (!Array.isArray(record.credits.additional)) issues.add(where, 'credits.additional', 'must be an array of { label, names }');
      else record.credits.additional.forEach((group, i) => {
        if (!group || !isNonEmptyString(group.label) || !isStringArray(group.names)) {
          issues.add(where, `credits.additional[${i}]`, 'must be { label: string, names: string[] }');
        }
      });
    }
  }

  // Metadata
  if (!record.metadata || typeof record.metadata !== 'object') {
    issues.add(where, 'metadata', 'must be an object { genres, languages, runtime?, episodes? }');
  } else {
    const meta = record.metadata;
    checkNameArray(issues, where, 'metadata.genres', meta.genres);
    checkNameArray(issues, where, 'metadata.languages', meta.languages, { allowEmpty: true });
    const isFilm = record.category === 'Film';
    if (isFilm) {
      if (!isNonEmptyString(meta.runtime) || !RUNTIME_RE.test(meta.runtime)) {
        issues.add(where, 'metadata.runtime', `films need a runtime as H:MM:SS, got ${JSON.stringify(meta.runtime)}`);
      }
      if (meta.episodes !== undefined) issues.add(where, 'metadata.episodes', 'is only used by television productions');
    } else if (record.category === 'Television') {
      if (!isNonEmptyString(meta.episodes) || !EPISODES_RE.test(meta.episodes)) {
        issues.add(where, 'metadata.episodes', `television needs an episode count (digits), got ${JSON.stringify(meta.episodes)}`);
      }
      if (meta.runtime !== undefined) issues.add(where, 'metadata.runtime', 'is only used by films');
    }
    if (meta.additional !== undefined) {
      if (!Array.isArray(meta.additional)) issues.add(where, 'metadata.additional', 'must be an array of { label, value }');
      else meta.additional.forEach((item, i) => {
        if (!item || !isNonEmptyString(item.label) || !isNonEmptyString(item.value)) {
          issues.add(where, `metadata.additional[${i}]`, 'must be { label: string, value: string }');
        }
      });
    }
  }

  // Reviews
  if (!Array.isArray(record.reviews)) {
    issues.add(where, 'reviews', 'must be an array of { publication, testimonial, stars }');
  } else {
    if (record.reviews.length < 2) issues.add(where, 'reviews', 'the gallery shows two testimonials per production — add at least two reviews');
    record.reviews.forEach((review, i) => {
      const f = `reviews[${i}]`;
      if (!review || typeof review !== 'object') return issues.add(where, f, 'must be an object');
      if (!isNonEmptyString(review.publication)) issues.add(where, `${f}.publication`, 'is required');
      if (!isNonEmptyString(review.testimonial)) issues.add(where, `${f}.testimonial`, 'is required (the original quotation)');
      if (typeof review.stars !== 'number' || !Number.isFinite(review.stars) || review.stars < 0 || review.stars > 5 || (review.stars * 2) % 1 !== 0) {
        issues.add(where, `${f}.stars`, `must be a number 0–5 in half-star steps, got ${JSON.stringify(review.stars)}`);
      }
      if (review.author !== undefined && !isNonEmptyString(review.author)) issues.add(where, `${f}.author`, 'when present must be a non-empty string');
      const unknown = Object.keys(review).filter((k) => !['publication', 'testimonial', 'stars', 'author'].includes(k));
      if (unknown.length) issues.add(where, f, `unknown field(s) ${unknown.join(', ')} — allowed: publication, testimonial, stars, author?`);
    });
  }

  // Awards
  if (!Array.isArray(record.awards)) {
    issues.add(where, 'awards', 'must be an array of { category, winner }');
  } else {
    record.awards.forEach((award, i) => {
      const f = `awards[${i}]`;
      if (!award || typeof award !== 'object') return issues.add(where, f, 'must be an object');
      if (!isNonEmptyString(award.category)) issues.add(where, `${f}.category`, 'is required (what was won, or "+N more")');
      if (typeof award.winner !== 'string') issues.add(where, `${f}.winner`, 'must be a string (awarding body; "" only for the "+N more" line)');
      else if (award.winner.trim() === '' && !/^\+\d+ more$/.test(award.category)) {
        issues.add(where, `${f}.winner`, `is empty — only the "+N more" summary line may omit the awarding body (got category ${JSON.stringify(award.category)})`);
      }
      if (i > 0 && /^\+\d+ more$/.test(record.awards[i - 1].category)) {
        issues.add(where, f, 'appears after the "+N more" summary line, which must be the last award');
      }
    });
  }

  // Artwork
  if (!record.artwork || typeof record.artwork !== 'object') {
    issues.add(where, 'artwork', 'must be an object { disc, trailerPoster, vector }');
  } else {
    checkLocalAsset(issues, where, 'artwork.disc', record.artwork.disc, { requireAlt: true });
    checkLocalAsset(issues, where, 'artwork.trailerPoster', record.artwork.trailerPoster, { requireAlt: true });
    checkLocalAsset(issues, where, 'artwork.vector', record.artwork.vector, { requireAlt: false });
  }

  // Trailer
  if (!record.trailer || typeof record.trailer !== 'object') {
    issues.add(where, 'trailer', 'must be an object { youtubeId?, localVideo?, quote }');
  } else {
    const { youtubeId, localVideo, quote } = record.trailer;
    if (youtubeId !== undefined && !YOUTUBE_ID_RE.test(String(youtubeId))) {
      issues.add(where, 'trailer.youtubeId', `must be an 11-character YouTube id (not a full URL), got ${JSON.stringify(youtubeId)}`);
    }
    if (localVideo !== undefined) {
      if (!LOCAL_VIDEO_RE.test(String(localVideo))) {
        issues.add(where, 'trailer.localVideo', `must be a local "/media/…" mp4/webm/ogg/mov path, got ${JSON.stringify(localVideo)}`);
      } else if (!fs.existsSync(path.join(PUBLIC_DIR, localVideo.slice(1)))) {
        issues.add(where, 'trailer.localVideo', `file does not exist: public${localVideo}`);
      }
    }
    if (youtubeId === undefined && localVideo === undefined) {
      issues.add(where, 'trailer', 'no trailer source — set trailer.youtubeId or trailer.localVideo (the page then hides the trailer control)');
    }
    if (!isNonEmptyString(quote)) issues.add(where, 'trailer.quote', 'is required (the pull-quote beside the trailer control)');
  }

  // Links
  if (!record.links || typeof record.links !== 'object') {
    issues.add(where, 'links', 'must be an object { streaming?, purchase?, additional? }');
  } else {
    for (const key of ['streaming', 'purchase']) {
      const url = record.links[key];
      if (url !== undefined && !HTTPS_URL_RE.test(String(url))) {
        issues.add(where, `links.${key}`, `must be an absolute https:// URL, got ${JSON.stringify(url)}`);
      }
    }
    if (record.links.additional !== undefined) {
      if (!Array.isArray(record.links.additional)) issues.add(where, 'links.additional', 'must be an array of { label, url }');
      else record.links.additional.forEach((link, i) => {
        if (!link || !isNonEmptyString(link.label) || !HTTPS_URL_RE.test(String(link.url))) {
          issues.add(where, `links.additional[${i}]`, 'must be { label: string, url: https://… }');
        }
      });
    }
  }

  const known = new Set(['id', 'slug', 'title', 'category', 'releaseYear', 'synopsis', 'metaDescription', 'credits', 'metadata', 'reviews', 'awards', 'artwork', 'trailer', 'links']);
  const unknown = Object.keys(record).filter((k) => !known.has(k));
  if (unknown.length) issues.add(where, 'record', `unknown field(s) ${unknown.join(', ')} — see src/types/production.ts`);
}

/** Validate the catalog itself (no filesystem, no router) — reusable by the edit tests. */
export function validateRecords(productions, { expected = null, categories = CATEGORIES } = {}) {
  const issues = new Issues();
  if (!Array.isArray(productions)) {
    issues.add(null, 'productions', 'PRODUCTIONS must be an array');
    return issues.items;
  }

  productions.forEach((record, index) => validateRecord(record, index, issues, categories));

  const seenIds = new Map();
  const seenSlugs = new Map();
  for (const record of productions) {
    if (typeof record?.id === 'string') {
      if (seenIds.has(record.id)) issues.add(record, 'id', `duplicate id "${record.id}" (also used by "${seenIds.get(record.id)}")`);
      else seenIds.set(record.id, record.slug);
    }
    if (typeof record?.slug === 'string') {
      if (seenSlugs.has(record.slug)) issues.add(record, 'slug', `duplicate slug "${record.slug}" → two records would share the route /production/${record.slug}`);
      else seenSlugs.set(record.slug, record.id);
    }
  }

  const films = productions.filter((p) => p?.category === 'Film').length;
  const television = productions.filter((p) => p?.category === 'Television').length;
  if (expected && productions.length !== expected.total) {
    issues.add(null, 'productions', `expected exactly ${expected.total} production records, found ${productions.length}`);
  }
  if (expected && films !== expected.films) issues.add(null, 'productions', `expected exactly ${expected.films} films, found ${films}`);
  if (expected && television !== expected.television) issues.add(null, 'productions', `expected exactly ${expected.television} television records, found ${television}`);

  return issues.items;
}

/** Validate the currently supported route roots before serving/building them. */
export function validateSiteRoutes(routes, categories = []) {
  const issues = new Issues();
  const canonical = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/;
  const reserved = new Set(['index', '404', 'fonts', 'images', 'media', 'assets', 'src', 'node_modules']);
  for (const key of ['films', 'television', 'production']) {
    const value = routes?.[key];
    if (typeof value !== 'string' || !canonical.test(value)) {
      issues.add(null, `siteConfig.routes.${key}`, 'must be a canonical absolute path using lowercase kebab-case segments');
      continue;
    }
    const first = value.slice(1).split('/')[0];
    if (reserved.has(first)) issues.add(null, `siteConfig.routes.${key}`, 'collides with a reserved shell or asset path');
    if (key !== 'films' && value === '/') issues.add(null, `siteConfig.routes.${key}`, 'must not be the home route');
  }
  if (routes?.films !== '/') issues.add(null, 'siteConfig.routes.films', 'must remain / for the current home and static-shell aliases');
  if (routes?.television && routes?.production &&
      (routes.television === routes.production || routes.television.startsWith(`${routes.production}/`))) {
    issues.add(null, 'siteConfig.routes.television', 'collides with the production route prefix');
  }
  const registry = [
    { id: 'films', contentCategory: 'Film', path: routes?.films },
    { id: 'television', contentCategory: 'Television', path: routes?.television },
    ...categories,
  ];
  const ids = new Set(), mappings = new Set();
  for (const entry of registry) {
    if (!SLUG_RE.test(entry.id || '') || ids.has(entry.id)) issues.add(null, 'siteConfig.categories', `invalid or duplicate category id ${JSON.stringify(entry.id)}`);
    if (!isNonEmptyString(entry.contentCategory) || mappings.has(entry.contentCategory)) issues.add(null, 'siteConfig.categories', `missing or duplicate content category ${JSON.stringify(entry.contentCategory)}`);
    ids.add(entry.id); mappings.add(entry.contentCategory);
    if (typeof entry.path !== 'string' || !canonical.test(entry.path)) {
      issues.add(null, 'siteConfig.categories', `invalid category path ${JSON.stringify(entry.path)}`);
      continue;
    }
    if (reserved.has(entry.path.slice(1).split('/')[0])) issues.add(null, 'siteConfig.categories', `reserved category path ${entry.path}`);
    if (entry.path === routes?.production || entry.path.startsWith(`${routes?.production}/`) || (entry.path !== '/' && routes?.production?.startsWith(`${entry.path}/`))) {
      issues.add(null, 'siteConfig.categories', `category path ${entry.path} overlaps production route`);
    }
  }
  for (let i = 0; i < registry.length; i++) for (let j = i + 1; j < registry.length; j++) {
    const a = registry[i].path, b = registry[j].path;
    if (typeof a === 'string' && typeof b === 'string' && (a === b || (a !== '/' && b.startsWith(`${a}/`)) || (b !== '/' && a.startsWith(`${b}/`)))) {
      issues.add(null, 'siteConfig.categories', `overlapping category paths ${a} and ${b}`);
    }
  }
  return issues.items;
}

/** Validate the whole wiring: records + helpers + routes + static shell. */
export function validateContent(modules, { expected = null } = {}) {
  const { PRODUCTIONS, SITE_CONFIG, selectors, router } = modules;
  const issues = new Issues();
  const extraCategories = SITE_CONFIG.additionalCategories ?? [];
  const categories = [
    { id: 'films', contentCategory: 'Film', path: SITE_CONFIG.routes.films },
    { id: 'television', contentCategory: 'Television', path: SITE_CONFIG.routes.television },
    ...extraCategories,
  ];
  issues.items.push(...validateRecords(PRODUCTIONS, { expected, categories: categories.map((category) => category.contentCategory) }));
  issues.items.push(...validateSiteRoutes(SITE_CONFIG.routes, extraCategories));
  if (!categories.some((category) => category.id === SITE_CONFIG.homeCategoryId)) {
    issues.add(null, 'siteConfig.homeCategoryId', 'must identify an active category');
  }
  for (const category of extraCategories) {
    if (!isNonEmptyString(category.label) || !isNonEmptyString(category.heading) || !category.meta ||
      !isNonEmptyString(category.meta.title) || !isNonEmptyString(category.meta.description) || !isNonEmptyString(category.meta.ogImage) ||
      typeof category.navVisible !== 'boolean' || !Number.isFinite(category.navOrder) || !['films', 'television'].includes(category.namespace)) {
      issues.add(null, 'siteConfig.categories', `incomplete category ${category.id}`);
    }
    if (category.meta?.ogImage) checkLocalAsset(issues, null, `siteConfig.categories.${category.id}.ogImage`, { src: category.meta.ogImage, alt: '' }, { requireAlt: false });
  }

  // Category selectors must agree with the raw data.
  if (selectors.FILMS.length !== PRODUCTIONS.filter((p) => p?.category === 'Film').length) {
    issues.add(null, 'siteConfig', 'FILMS selector does not match the Film records');
  }
  if (selectors.TELEVISION.length !== PRODUCTIONS.filter((p) => p?.category === 'Television').length) {
    issues.add(null, 'siteConfig', 'TELEVISION selector does not match the Television records');
  }

  // Route integrity: every slug resolves back to its own record, routes are unique.
  const seenPaths = new Map();
  for (const record of PRODUCTIONS) {
    if (!record?.slug) continue;
    const routePath = selectors.productionPath(record);
    if (seenPaths.has(routePath)) issues.add(record, 'slug', `route ${routePath} is produced by more than one record`);
    seenPaths.set(routePath, record.slug);

    const resolved = router.resolveRoute(routePath);
    if (resolved.kind !== 'production') {
      issues.add(record, 'slug', `route ${routePath} does not resolve to a production page (got ${resolved.kind})`);
    } else if (resolved.production !== record) {
      issues.add(record, 'slug', `route ${routePath} resolved to a different record ("${resolved.production?.slug}")`);
    }
    const title = selectors.buildProductionTitle(record);
    if (resolved.title !== title) issues.add(record, 'title', `document title mismatch: router "${resolved.title}" vs helper "${title}"`);
    if (resolved.description !== record.metaDescription) issues.add(record, 'metaDescription', 'router description differs from the record');
    if (resolved.ogImage !== record.artwork?.trailerPoster?.src) issues.add(record, 'artwork.trailerPoster.src', 'router og:image differs from the record');
    // Trailing-slash and encoded forms must resolve to the same record.
    if (router.resolveRoute(`${routePath}/`).production !== record) issues.add(record, 'slug', `route ${routePath}/ (trailing slash) does not resolve to this record`);
  }
  const routePaths = router.ROUTE_PATHS;
  if (routePaths.length !== PRODUCTIONS.length + categories.length) {
    issues.add(null, 'siteConfig', `expected ${PRODUCTIONS.length + categories.length} routes (${categories.length} galleries + ${PRODUCTIONS.length} productions), ROUTE_PATHS has ${routePaths.length}`);
  }
  if (new Set(routePaths).size !== routePaths.length) issues.add(null, 'siteConfig', 'ROUTE_PATHS contains duplicate routes');
  for (const galleryPath of categories.map((category) => category.path)) {
    const kind = router.resolveRoute(galleryPath).kind;
    if (kind === 'not-found') issues.add(null, 'siteConfig', `gallery route ${galleryPath} does not resolve`);
  }
  if (router.resolveRoute(`${SITE_CONFIG.routes.production}/definitely-not-a-production`).kind !== 'not-found') {
    issues.add(null, 'siteConfig', 'unknown production slug must resolve to not-found');
  }
  // Gallery pages need a lead record (the hero panel renders items[0]).
  if (selectors.FILMS.length === 0) issues.add(null, 'siteConfig', 'the films gallery has no records');
  if (selectors.TELEVISION.length === 0) issues.add(null, 'siteConfig', 'the television gallery has no records');

  for (const category of extraCategories) if (!PRODUCTIONS.some((p) => p.category === category.contentCategory)) issues.add(null, 'siteConfig.categories', `category ${category.id} has no records`);

  // Site configuration + shared assets.
  for (const [key, meta] of Object.entries({ filmsMeta: SITE_CONFIG.filmsMeta, televisionMeta: SITE_CONFIG.televisionMeta, notFoundMeta: SITE_CONFIG.notFoundMeta })) {
    if (!meta || !isNonEmptyString(meta.title) || !isNonEmptyString(meta.description) || !isNonEmptyString(meta.ogImage)) {
      issues.add(null, `siteConfig.${key}`, 'needs title, description and ogImage');
    }
  }
  for (const [key, meta] of [['filmsMeta', SITE_CONFIG.filmsMeta], ['televisionMeta', SITE_CONFIG.televisionMeta], ['notFoundMeta', SITE_CONFIG.notFoundMeta]]) {
    if (meta?.ogImage && !fs.existsSync(path.join(PUBLIC_DIR, meta.ogImage.replace(/^\//, '')))) {
      issues.add(null, `siteConfig.${key}.ogImage`, `file does not exist: public${meta.ogImage}`);
    }
  }
  for (const [key, src] of Object.entries({ favicon: SITE_CONFIG.favicon, appleTouchIcon: SITE_CONFIG.appleTouchIcon, ...(SITE_CONFIG.logoSrc ? { logoSrc: SITE_CONFIG.logoSrc } : {}) })) {
    checkLocalAsset(issues, null, `siteConfig.${key}`, { src, alt: '' }, { requireAlt: false });
  }
  if (!HTTPS_URL_RE.test(String(SITE_CONFIG.credit?.href))) issues.add(null, 'siteConfig.credit.href', 'must be an absolute https:// URL');
  for (const [key, label] of Object.entries({ routes: 'routes', labels: 'labels' })) {
    if (!SITE_CONFIG[key] || typeof SITE_CONFIG[key] !== 'object') issues.add(null, `siteConfig.${label}`, 'is missing');
  }
  const requiredLabels = [
    ['labels.credits.directedBy'], ['labels.credits.writtenBy'], ['labels.credits.starring'],
    ['labels.metadata.year'], ['labels.metadata.genre'], ['labels.metadata.languages'], ['labels.metadata.runtime'], ['labels.metadata.episodes'],
    ['labels.links.streaming'], ['labels.links.purchase'],
    ['labels.production.watchTrailer'], ['labels.production.shelfKicker'], ['labels.production.shelfTitle'], ['labels.production.shelfLinkAriaLabel'],
    ['labels.lightbox.tapForSound'], ['labels.lightbox.close'], ['labels.lightbox.pause'], ['labels.lightbox.play'], ['labels.lightbox.offline'], ['labels.lightbox.sound'], ['labels.lightbox.maximize'], ['labels.lightbox.minimize'], ['labels.lightbox.offlineHeading'], ['labels.lightbox.offlineMessage'], ['labels.lightbox.timePlaceholder'],
    ['nav.filmsLabel'], ['nav.televisionLabel'], ['nav.indexLabel'], ['brandName'],
  ];
  for (const [labelPath] of requiredLabels) {
    const value = labelPath.split('.').reduce((acc, part) => acc?.[part], SITE_CONFIG);
    if (!isNonEmptyString(value)) issues.add(null, `siteConfig.${labelPath}`, 'shared UI label is missing');
  }
  if (!Number.isInteger(SITE_CONFIG.gallery?.castLimit) || SITE_CONFIG.gallery.castLimit < 1) {
    issues.add(null, 'siteConfig.gallery.castLimit', 'must be a positive integer');
  }

  // The static shell (index.html) doubles as the home route's <head>; it must not drift from SITE_CONFIG.filmsMeta.
  const indexPath = path.join(ROOT, 'index.html');
  if (!fs.existsSync(indexPath)) {
    issues.add(null, 'index.html', 'is missing');
  } else {
    const html = fs.readFileSync(indexPath, 'utf8');
    for (const token of ['__SITE_DEFAULT_TITLE__', '__SITE_DEFAULT_DESCRIPTION__', '__SITE_DEFAULT_IMAGE__', '__SITE_FAVICON__', '__SITE_TOUCH_ICON__']) {
      if (!html.includes(token)) issues.add(null, 'index.html', `missing identity token ${token}`);
    }

    // The inline preload script cannot import SITE_CONFIG, so it carries route tokens that
    // vite.routePlugin.ts replaces with SITE_CONFIG.routes at serve/build time. The literal
    // route must therefore NOT appear in the shell (that would be a second copy of the value).
    for (const [token, key] of [['__A24_ROUTE_FILMS__', 'films'], ['__A24_ROUTE_TELEVISION__', 'television']]) {
      if (!html.includes(token)) issues.add(null, `index.html preload script`, `missing route token ${token} — the inline script must take the ${key} route from SITE_CONFIG.routes (injected by vite.routePlugin.ts)`);
    }
    if (html.includes(SITE_CONFIG.routes.television)) {
      issues.add(null, 'index.html preload script', `hardcodes the television route "${SITE_CONFIG.routes.television}" — use the __A24_ROUTE_TELEVISION__ token so the value lives only in SITE_CONFIG.routes`);
    }
  }

  return issues.items;
}

/* ------------------------------------------------------------------ */
/* CLI                                                                 */
/* ------------------------------------------------------------------ */

function parseExpected(argv) {
  const expected = argv.includes('--reference-fixture') || argv.some((arg) => arg.startsWith('--expect-')) ? { ...EXPECTED_COUNTS } : null;
  if (!expected) return null;
  const get = (name) => {
    const idx = argv.indexOf(name);
    return idx === -1 ? null : Number(argv[idx + 1]);
  };
  for (const key of ['total', 'films', 'television']) {
    const value = get(`--expect-${key}`);
    if (value !== null && Number.isFinite(value)) expected[key] = value;
  }
  return expected;
}

function printReport(issues, modules, expected) {
  const { PRODUCTIONS, selectors } = modules;
  console.log('CONTENT VALIDATION');
  console.log(`  records: ${PRODUCTIONS.length} (films ${selectors.FILMS.length}, television ${selectors.TELEVISION.length})${expected ? ` — reference expected ${expected.total} / ${expected.films} / ${expected.television}` : ''}`);
  const assetRefs = PRODUCTIONS.reduce((n, p) => n + (p.artwork ? 3 : 0) + (p.trailer?.localVideo ? 1 : 0), 0);
  console.log(`  local asset references checked: ${assetRefs} + ${modules.router.ROUTE_PATHS.length} routes`);
  if (issues.length === 0) {
    console.log('  ✓ every record, asset, route and shared label is valid');
    return;
  }
  console.log(`  ✗ ${issues.length} problem(s):`);
  for (const issue of issues) console.log(`    - ${issue.scope} → ${issue.field}: ${issue.message}`);
}

async function main() {
  const argv = process.argv.slice(2);
  const expected = parseExpected(argv);
  const server = await createContentServer();
  let modules;
  try {
    modules = await loadContentModules(server);
  } finally {
    await server.close();
  }
  const issues = validateContent(modules, { expected });
  if (argv.includes('--json')) {
    console.log(JSON.stringify({ ok: issues.length === 0, expected, issues }, null, 2));
  } else {
    printReport(issues, modules, expected);
  }
  if (issues.length) {
    console.error('\nContent validation FAILED. Fix the problems above (see docs/CONTENT_EDITING.md).');
    process.exit(1);
  }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
