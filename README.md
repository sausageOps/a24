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
| `npm test` | Asset audit + the full production route/asset suite |
| `npm run test:routes` | 202 HTTP checks against `server.mjs` (auto-started) |
| `npm run test:routes:dev` | Same checks against a running dev server on :3000 |
| `npm run test:assets` | Verifies every referenced local asset + lists external hosts |
| `npm run build:static` | Build + real `dist/<route>/index.html` files for hosts without rewrite rules |

---

## Project layout

```
index.html                 app shell (metadata, font preloads)
src/
  App.tsx                  route resolution + runtime bootstrap
  lib/router.ts            route table, resolution, path normalisation, metadata
  lib/localRouteResponder.tsx  synthetic page HTML for Barba transitions
  runtime/bootstrapEngine.ts   wires GSAP/Barba/Three globals, starts the runtime
  runtime/experienceCore.js    original experience runtime (do not refactor)
  components/              Navbar, galleries, production page, 404, lightbox
  data/                    productions, site config, inline SVG
  styles/site.css          original-style stylesheet
public/                    fonts, images, media (all local)
server.mjs                 production static server (real 404s, zero deps)
vite.routePlugin.ts        dev/preview 404 routing + build artifacts
scripts/                   route tests, asset audit, static prerender
docs/                      routing, deployment, dependency and notices docs
```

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

## Deployment

Node hosting is supported out of the box (`npm start`). Static hosting needs the
rules generated at build time (`_redirects`) or the optional prerender step.
Platform requirements and limitations are documented in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Documentation

| Document | Contents |
| --- | --- |
| [docs/ROUTING.md](docs/ROUTING.md) | Route table, normalisation, navigation lifecycle, Barba integration, 404 layers |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Requirements, Node/Netlify/Vercel/GitHub Pages hosting, checklist |
| [docs/EXTERNAL_DEPENDENCY_AUDIT.md](docs/EXTERNAL_DEPENDENCY_AUDIT.md) | Every external host, why it exists, whether it is essential |
| [docs/THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md) | Provenance, licences, unresolved rights |
| `*.md` in the repo root | Phase-0 migration/parity audits, kept for history |

---

## Known limitations

- **Browser automation is unavailable in the development sandbox** (no Chromium
  binary, downloads blocked), so visual/interaction checks (Three.js disc
  gallery, keyboard navigation, trailer lightbox, Barba transitions) are verified
  manually in the preview rather than by an automated test. Routing, status codes
  and asset delivery are covered by the 202-check HTTP suite.
- The build is a single self-contained `index.html` (~2 MB / ~626 kB gzip), so
  the 404 document is the same size, and `build:static` duplicates it per route.
- Third-party trailer playback requires network access to YouTube; the rest of
  the site is fully local.
