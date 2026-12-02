# A24 master copy

A technical reconstruction of the A24 website experience
(<https://a24.raviklaassens.com/>) built as an independent React + TypeScript +
Vite application, with the original Three.js disc-gallery runtime, GSAP
transitions and locally hosted artwork and fonts.

**Not an official A24 site.** See [docs/THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md)
for provenance and rights that must be resolved before public distribution.

---

## Quick start

```bash
npm ci          # install exact versions from package-lock.json
npm run dev     # http://localhost:3000 (bound to 0.0.0.0 for previews)
```

Production:

```bash
npm run build   # dist/ + 404.html + routes.json + _redirects
npm start       # zero-dependency Node server on :3000
```

No environment variables are required.

---

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on port 3000 (host access enabled) |
| `npm run build` | Production build; emits `404.html`, `routes.json`, `_redirects` |
| `npm run preview` | Serves the build with `vite preview` on :4173 |
| `npm start` | Dependency-free production server with correct status codes |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run validate:content` | Validates every production record, asset reference, route and shared label (exact record + field on failure) |
| `npm test` | Asset audit + render tests + content architecture tests + content-editing acceptance test + production route/security suite |
| `npm run test:content` | 112 checks: catalog shape, lookup helpers, route/metadata generation, asset existence, validation guards, gallery/Index/detail/shelf consumers, the `index.html` preload script |
| `npm run test:content-edit` | 91 checks: a title/credit/year/artwork edit, an added test record, a removed field and a site-wide route edit propagate (or are rejected) through every consumer; data edits run in memory, the brief on-disk edits for the CLI/Vite-pipeline checks are restored and hash-verified |
| `npm run test:routes` | 226 HTTP checks against `server.mjs` (auto-started; run `npm run build` first) |
| `npm run test:routes:dev` | 202 routing checks against a running dev server on :3000 |
| `npm run test:render` | Server-renders the React tree for all 26 routes + 404 |
| `npm run test:hosts` | Verifies the Vite host allowlist (:3000, or `-- --port 4173`) |
| `npm run test:assets` | Verifies every referenced local asset + lists external hosts |
| `npm run build:static` | Build + real `dist/<route>/index.html` files for hosts without rewrite rules |

---

## Project layout

```
index.html                 app shell (metadata, font preloads)
src/
  App.tsx                  route resolution + runtime bootstrap
  types/production.ts      the production data model (ProductionRecord & friends)
  data/productions.ts      THE catalog: 24 typed records — all production content
  data/siteConfig.ts       THE site-wide config: brand, routes, labels, default page meta
  lib/productions.ts       selectors/helpers: FILMS/TELEVISION, by-slug, routes, credits,
                           metadata rows, links, trailer source, page meta
  lib/router.ts            route table, resolution, document metadata sync
  lib/localRouteResponder.tsx  synthetic page HTML for Barba transitions
  runtime/bootstrapEngine.ts   wires GSAP/Barba/Three globals, starts the runtime
  runtime/experienceCore.js    original experience runtime (do not refactor)
  components/              Navbar (Index), galleries, production page, 404, lightbox
  data/signatureSvg.ts     inline SVG paths
  styles/site.css          original-style stylesheet
public/                    fonts, images, media (all local; media/<films|tv>/<slug>/)
server.mjs                 production static server (real 404s, zero deps)
vite.routePlugin.ts        dev/preview 404 routing + build artifacts
scripts/                   content validation, content tests, route tests, asset audit, static prerender
docs/                      content editing/architecture/audit, routing, deployment, notices
```

---

## Content editing

All production content lives in **one** typed file, `src/data/productions.ts`
(12 films + 12 television). The same record drives its gallery entry, the Index
dropdown, the production page, the UP NEXT shelf, the document title and the
share metadata — nothing is duplicated in components. Site-wide labels, route
paths and default metadata live in `src/data/siteConfig.ts`.

```bash
# edit src/data/productions.ts (or siteConfig.ts), then:
npm run validate:content     # records, assets, routes, labels — exact record + field on failure
npm run test:content         # proves every consumer reads the records
npm run dev                  # HMR shows the change immediately
```

Start with [docs/CONTENT_EDITING.md](docs/CONTENT_EDITING.md) (how-to for every
kind of edit); the data model and data flow are in
[docs/CONTENT_ARCHITECTURE.md](docs/CONTENT_ARCHITECTURE.md).

Site-wide routes also have one source: `SITE_CONFIG.routes` drives the navbar,
the router and the inline preload script in `index.html` (placeholder tokens
there are replaced by `vite.routePlugin.ts` when the shell is served and built,
so the script stays synchronous and no route value is duplicated).

---

## Routing and 404 behaviour

26 routes: `/`, `/television` and 24 `/production/<slug>` pages.

| Environment | Valid route | Unknown route | Missing asset |
| --- | --- | --- | --- |
| `npm run dev` (:3000) | 200 | **404** + app's 404 page | **404** |
| `npm run preview` (:4173) | 200 | **404** + app's 404 page | **404** |
| `npm start` (`server.mjs`) | 200 | **404** + `404.html` | **404** |

Vite's default SPA fallback (which rewrites everything to `index.html` with 200)
is deliberately disabled (`appType: 'mpa'`) and replaced by explicit server-side
route handling. Query strings and trailing slashes are normalised; browser
back/forward, direct loads and refreshes all work.

Full details: [docs/ROUTING.md](docs/ROUTING.md).

---

## Security

- **Host allowlist** — `vite.config.ts` uses an exact allowlist, not a wildcard:
  the two preview hostnames derived from `E2B_SANDBOX_ID`
  (`3000-<id>.e2b.app`, `4173-<id>.e2b.app`), Vite's inherent
  `localhost`/loopback handling, and optional `PREVIEW_ALLOWED_HOSTS`. The
  `e2b.app` apex, other `*.e2b.app` subdomains and foreign hosts get **403**.
- **Production server** — `GET`/`HEAD` only (**405** otherwise),
  path-traversal in any encoding (**403**), null bytes / malformed encoding
  (**400**), and only `dist/` is reachable (project sources and `package.json`
  → **404**).
- All of the above is covered by the automated suites above; see
  `docs/DEPLOYMENT.md` §2a–2b.

## Deployment

Node hosting is supported out of the box (`npm start`). Static hosting needs the
rules generated at build time (`_redirects`) or the optional prerender step.
Platform requirements and limitations are documented in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Documentation

| Document | Contents |
| --- | --- |
| [docs/CONTENT_EDITING.md](docs/CONTENT_EDITING.md) | How to edit titles, credits, synopsis, reviews, awards, artwork, trailers, links; add/remove productions; validate |
| [docs/CONTENT_ARCHITECTURE.md](docs/CONTENT_ARCHITECTURE.md) | Data model, required/optional fields, site config, lookup helpers, consumers, asset conventions, data flow |
| [docs/CONTENT_AUDIT.md](docs/CONTENT_AUDIT.md) | Where every piece of content lived before/after Phase 2; regression proof |
| [docs/RUNTIME_ARCHITECTURE.md](docs/RUNTIME_ARCHITECTURE.md) | Protected runtime, startup, ownership, dependencies, provenance and lifecycle |
| [docs/RUNTIME_DOM_CONTRACT.md](docs/RUNTIME_DOM_CONTRACT.md) | Actual DOM readers/writers, content bindings and complete source inventory |
| [docs/RUNTIME_OPERATIONS.md](docs/RUNTIME_OPERATIONS.md) | Safe maintenance, diagnostics, contract tests and browser acceptance |
| [docs/ROUTING.md](docs/ROUTING.md) | Route table, normalisation, navigation lifecycle, Barba integration, 404 layers |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Requirements, Node/Netlify/Vercel/GitHub Pages hosting, checklist |
| [docs/EXTERNAL_DEPENDENCY_AUDIT.md](docs/EXTERNAL_DEPENDENCY_AUDIT.md) | Every external host, why it exists, whether it is essential |
| [docs/THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md) | Provenance, licences, unresolved rights |
| [docs/MANUAL_QA.md](docs/MANUAL_QA.md) | Exact browser checks that could not be automated here |
| `*.md` in the repo root | Phase-0 migration/parity audits, kept for history |

---

## Known limitations

- **Browser automation is unavailable in the development sandbox** (no Chromium
  binary, browser downloads blocked), so WebGL rendering, keyboard navigation,
  the trailer lightbox and Barba transition animations still need the manual pass
  in [docs/MANUAL_QA.md](docs/MANUAL_QA.md). Routing, status codes, host
  security, per-route React rendering and the whole content architecture are
  covered automatically (226 + 203 + 30 + 15 route checks, 112 content checks,
  91 content-editing checks, `validate:content`).
- **Trailer-lightbox labels are only partly centralised.** `TrailerLightbox`
  renders its initial labels from `SITE_CONFIG.labels.lightbox`, but the
  protected runtime (`src/runtime/experienceCore.js`) rewrites the play/pause
  and fullscreen controls with its own literals (`PAUSE`/`PLAY`/`OFFLINE`,
  `MAXIMIZE`/`MINIMIZE`) and offers no configuration hook. `pause` and
  `maximize` must therefore keep the runtime's values — `validate:content`
  rejects any other value. Phase 3 confirmed there is no safe configuration hook; future externalisation
  requires legitimate source-level changes, not a second DOM writer (see
  docs/RUNTIME_ARCHITECTURE.md).
- The build is a single self-contained `index.html` (~2 MB / ~626 kB gzip), so
  the 404 document is the same size, and `build:static` duplicates it per route.
- Third-party trailer playback requires network access to YouTube; the rest of
  the site is fully local.

Runtime regression checks: `npm run test:runtime` (also included in `npm test`).
These are DOM/integration tests, not WebGL or visual browser verification.
