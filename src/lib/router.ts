import type { ProductionRecord } from '../types/production';
import { PRODUCTIONS, PRODUCTIONS_BY_SLUG } from '../data/productions';
import { SITE_CONFIG } from '../data/siteConfig';

export type ResolvedRoute =
  | { kind: 'films'; pathname: string; title: string; description: string }
  | { kind: 'television'; pathname: string; title: string; description: string }
  | {
      kind: 'production';
      pathname: string;
      production: ProductionRecord;
      title: string;
      description: string;
    }
  | { kind: 'not-found'; pathname: string; title: string; description: string };

export function normalizePathname(input: string): string {
  try {
    const url = new URL(input, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
    const clean = url.pathname.replace(/\/+$/, '') || '/';
    if (clean === '/index' || clean === '/index.html') return '/';
    return clean;
  } catch {
    const clean = (input.split('?')[0]?.split('#')[0] || '/').replace(/\/+$/, '') || '/';
    return clean === '/index' || clean === '/index.html' ? '/' : clean;
  }
}

export function resolveRoute(input: string): ResolvedRoute {
  const pathname = normalizePathname(input);

  if (pathname === '/') {
    return {
      kind: 'films',
      pathname: '/',
      title: SITE_CONFIG.filmsMeta.title,
      description: SITE_CONFIG.filmsMeta.description,
    };
  }

  if (pathname === '/television') {
    return {
      kind: 'television',
      pathname: '/television',
      title: SITE_CONFIG.televisionMeta.title,
      description: SITE_CONFIG.televisionMeta.description,
    };
  }

  const prodMatch = pathname.match(/^\/production\/([^/]+)$/);
  if (prodMatch) {
    const slug = decodeURIComponent(prodMatch[1]);
    const production = PRODUCTIONS_BY_SLUG[slug];
    if (production) {
      return {
        kind: 'production',
        pathname: `/production/${production.slug}`,
        production,
        title: production.pageTitle,
        description: production.metaDescription,
      };
    }
  }

  return {
    kind: 'not-found',
    pathname,
    title: SITE_CONFIG.notFoundMeta.title,
    description: SITE_CONFIG.notFoundMeta.description,
  };
}

/**
 * Every addressable route in the application: both gallery routes ("/" and
 * "/television") plus one detail route per production (24). Kept next to
 * `resolveRoute` so the client, the dev/preview server middleware and the
 * build-time route manifest all share one source of truth.
 */
export const ROUTE_PATHS: readonly string[] = [
  '/',
  '/television',
  ...PRODUCTIONS.map((production) => `/production/${production.slug}`),
];

/** Resolve every known route. Used by the build to emit `dist/routes.json`. */
export function listResolvedRoutes(): ResolvedRoute[] {
  return ROUTE_PATHS.map((path) => resolveRoute(path));
}

export function syncDocumentMetadata(route: ResolvedRoute): void {
  if (typeof document === 'undefined') return;
  document.title = route.title;

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector<HTMLMetaElement>(selector);
    if (el) el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', route.description);
  setMeta('meta[property="og:title"]', route.title);
  setMeta('meta[property="og:description"]', route.description);
  setMeta('meta[name="twitter:title"]', route.title);
  setMeta('meta[name="twitter:description"]', route.description);
}
