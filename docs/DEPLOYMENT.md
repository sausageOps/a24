# Deployment requirements and hosting

Phase 1. What the project needs in order to run, and how each hosting model can
(or cannot) produce genuine HTTP 404 responses.

---

## 1. Requirements

| Item | Value |
| --- | --- |
| Node.js | Vite 7 requires 20.19+ or 22.12+ (developed and tested on 22.22.3) |
| Package manager | npm, lockfile `package-lock.json` (lockfileVersion 3) |
| Build tool | Vite 7.3.7 (`npm run build`) |
| Output | `dist/` — single self-contained `index.html` (~2 MB, ~626 kB gzip) + `fonts/`, `images/`, `media/` (12 MB total) |
| Environment variables | **None required.** No API keys, no secrets, no remote endpoints. `.env` is not used |
| `PORT` / `HOST` | Optional, read only by `server.mjs` (defaults `3000` / `0.0.0.0`) |
| `E2B_SANDBOX_ID` | Provided by the sandbox. Used to derive the two exact preview hostnames; absent on a normal machine, in which case only loopback works |
| `PREVIEW_ALLOWED_HOSTS` | Optional, comma-separated extra hostnames for the **dev/preview** servers (e.g. `staging.example.com`) |

### Reproducible start from a clean clone

```bash
npm ci            # exact versions from the lockfile
npm run typecheck # tsc --noEmit
npm run dev       # http://localhost:3000
```

```bash
npm run build     # dist/ + 404.html + routes.json + _redirects
npm start         # production server on http://localhost:3000
npm test          # fast suite: typechecks, unit/component tests, build, routes, HTTP security
npm run test:e2e  # browser tests against the production build (see docs/TESTING.md)
```

Verification commands:

```bash
npm run test:routes       # boots server.mjs, runs 202 HTTP checks
npm run test:routes:dev   # same checks against a running dev server (:3000)
npm run test:assets       # local assets exist + external host inventory
```

---

## 2. Node hosting — recommended, genuine 404s

`server.mjs` is a dependency-free static server that answers status codes itself.

```bash
npm ci && npm run build && npm start
```

| Request | Status |
| --- | --- |
| valid route (26) | 200 + `dist/index.html` |
| unknown route | **404** + `dist/404.html` |
| missing asset | **404** plain text |
| existing file | 200 with MIME type |

Notes

- Works behind any reverse proxy/CDN; the proxy must **not** add an
  "always rewrite to /index.html" rule (that reintroduces the bug).
- Long-cache the `media/`, `images/`, `fonts/` files at the CDN; keep HTML
  `no-cache` (the server already sets `Cache-Control`).
- `dist/routes.json` is required at runtime; it is produced by every build.

---

## 2a. Dev/preview host allowlist (security)

`vite.config.ts` no longer uses `allowedHosts: true`. The allowlist is:

The allowlist is **exact — there is no wildcard**:

| Allowed entry | Source |
| --- | --- |
| `3000-${E2B_SANDBOX_ID}.e2b.app` | Dev-server preview host, derived at config time from the real sandbox id |
| `4173-${E2B_SANDBOX_ID}.e2b.app` | `vite preview` host, derived the same way |
| `localhost`, `*.localhost`, `127.0.0.1`, `[::1]`, LAN IPs | Vite 7 built-in (`isHostAllowedInternal` short-circuits IP literals and localhost), so nothing is listed for loopback |
| `PREVIEW_ALLOWED_HOSTS` entries | Explicit custom/staging hostnames |

Rejected with **403 `Blocked request`**: the `e2b.app` apex, any other
`*.e2b.app` subdomain (wrong port prefix, non-numeric prefix, sandbox id without
a port prefix), any other sandbox id, and every foreign or lookalike host.

Notes

- Without `E2B_SANDBOX_ID` (normal local clone) only loopback works; add your
  own hostnames through `PREVIEW_ALLOWED_HOSTS`.
- Changing the served ports requires updating `DEV_PORT` / `PREVIEW_PORT` in
  `vite.config.ts`, because the preview hostnames embed the port.

Verify with a running server:

```bash
npm run test:hosts                    # dev server on :3000 (15 checks)
npm run test:hosts -- --port 4173     # preview server (15 checks)
```

## 2b. Production server security guards (`server.mjs`)

| Guard | Behaviour | Test |
| --- | --- | --- |
| Method allowlist | `GET`/`HEAD` only; everything else **405** with `Allow: GET, HEAD` | `test:routes` |
| Path traversal (literal, encoded, double-encoded, backslash, leading `//`) | **403**, checked on the raw request target before URL normalisation can collapse `..` | `test:routes` |
| Null byte / malformed percent-encoding | **400** | `test:routes` |
| Directory boundary | Only `dist/` is served; `package.json`, `server.mjs`, `src/**` → **404** (path resolution is re-checked against the dist root) | `test:routes` |
| Response headers | `X-Content-Type-Options: nosniff` on every response | `test:routes` |

## 3. Static hosting

The build ships `dist/404.html`, `dist/routes.json` and `dist/_redirects`.
Static hosts differ in what they can do with a client-routed SPA:

### 3.1 Netlify (or any host that reads `_redirects`)

The generated `dist/_redirects` maps each of the 26 routes (with and without a
trailing slash) to `/index.html` with status **200**, then falls through to
`/404.html` with status **404**. Real files always win, so assets are never
rewritten. No extra configuration is needed beyond publishing `dist/`.

### 3.2 Vercel

Static output needs rewrites for the 26 valid routes; unknown paths then get
Vercel's own genuine 404. Example `vercel.json` (generated from
`dist/routes.json`):

```json
{
  "rewrites": [
    { "source": "/television", "destination": "/index.html" },
    { "source": "/production/backrooms", "destination": "/index.html" }
  ]
}
```

Add one entry per route (26 total). Whether a custom `404.html` document is used
depends on the current Vercel static behaviour — verify on the target project;
the status code is genuine either way. Alternatively deploy `server.mjs` on a
Node runtime and skip the rewrites.

### 3.3 GitHub Pages / S3 / CloudFront (no dynamic rules)

These hosts cannot answer a route that has no file with 200. Use the optional
prerender step, which writes a real document per route:

```bash
npm run build:static
```

Result: `dist/`, `dist/television/index.html`,
`dist/production/<slug>/index.html` (26 documents), `dist/404.html`,
`.nojekyll`. Then:

- GitHub Pages serves the route files with 200 and `404.html` with a real 404.
- S3/CloudFront: set the error document to `404.html` (403/404 → 404).
- Cost: each prerendered document is a copy of the single-file build
  (~2 MB each, ~49 MB total). That is the trade-off of the existing
  single-file build; do not run this step for Node or Netlify hosting.

> Sub-path hosting (e.g. `username.github.io/repo/`) requires setting `base` in
> `vite.config.ts`; absolute asset paths (`/images/...`) would otherwise miss.

### 3.4 Hosts with no rules and no prerender

Deep links cannot return 200 there — that is a platform limitation, not
something a React component can fix. Either use `build:static` or move to a host
that supports rewrite rules.

---

## 4. Do not do this

- ❌ `/*  /index.html  200` (or any equivalent catch-all) — this is exactly the
  defect Phase 1 removed: every invalid URL and every missing asset would report
  success.
- ❌ Serving `index.html` for file-like requests (`.js`, `.css`, `.png`, `.woff2`).
- ❌ Relying on a React "404" component for status codes — the status must come
  from the server.

---

## 5. Deployment checklist

1. `npm ci && npm run typecheck && npm run build`
2. `npm run test:routes` → 202/202
3. Confirm `dist/404.html`, `dist/routes.json`, `dist/_redirects` exist
4. Deploy `dist/` (static) or run `npm start` (Node)
5. After deploy, verify with real requests:
   - `GET /` → 200
   - `GET /television` → 200
   - `GET /production/backrooms` → 200
   - `GET /does-not-exist` → **404**
   - `GET /images/nope.png` → **404** (not HTML)
