# Manual browser QA — remaining checks for the project owner

## Why this is manual

Browser automation is **not possible in this development sandbox**. Verified
evidence (not an assumption):

| Evidence | Result |
| --- | --- |
| `chromium`, `chrome`, `firefox`, `headless_shell` on `PATH` | not found |
| Filesystem search for browser binaries (depth 4) | none |
| Playwright / Puppeteer browser caches (`~/.cache/ms-playwright`, `~/.cache/puppeteer`) | absent |
| `https://cdn.playwright.dev` (Playwright browser CDN) | unreachable (HTTP 000) |
| `https://storage.googleapis.com` (Puppeteer Chrome host) | unreachable (HTTP 000) |

Only `registry.npmjs.org`, `pypi.org`, `files.pythonhosted.org`, `github.com`,
`codeload.github.com` and `api.github.com` are reachable, so a browser binary
cannot be installed. The checks below therefore remain **manual**; nothing in
this document was auto-verified.

Automated coverage that *is* in place (`npm test`, `npm run test:hosts`): HTTP
status codes for all 26 routes, 404/403/405/400 behaviour, asset delivery and
MIME types, host allowlisting, and server-rendered React trees for every route.

---

## Checklist (15 items)

| # | Check | Steps | Expected result |
| --- | --- | --- | --- |
| 1 | Films homepage | Open `/` | Disc gallery renders (lead disc **Backrooms**) with info panel (director/year/starring) and two review quotes; `document.title` = `A24 — Films`; nav shows Films as current |
| 2 | Television gallery | Click **Television** | TV discs render (lead **Hazbin Hotel**), URL `/television`, title `A24 — Television`, Films/Television state updated |
| 3 | Production detail page | Click the active disc, or pick a title from **Index** | Detail page with hero title, credit groups, synopsis, metadata, awards slots; URL `/production/<slug>`; title `A24 — <Title>` |
| 4 | Index dropdown | Click **Index** | Dropdown opens listing the current category; its list scrolls; clicking an entry navigates to that production |
| 5 | Gallery navigation | Drag horizontally, scroll wheel, press ← / → | Discs rotate and snap; the lead info panel + testimonial update to the active title |
| 6 | Three.js disc rendering | Watch the homepage canvas during step 5 | Discs render with artwork, edge highlights and reflections; no black/blank canvas; no WebGL warnings |
| 7 | Barba page transitions | Films → Television; Films → production; production → back | Disc-flip and disc-flight animations play smoothly; no white flash; only one page container in the DOM afterwards |
| 8 | Browser back / forward | Visit 3 pages, then Back ×2, Forward ×2 | Each page restores with the correct URL **and** title, without a full-page reload flash |
| 9 | Direct route refresh | On `/production/backrooms`, press F5 | Same production page reloads; no redirect to the homepage |
| 10 | Invalid URL and 404 | Type `/definitely-not-a-route` in the address bar, press Enter | 404 page renders ("404 \| Empty \| Shelf"); DevTools → Network → the **document request status is 404**; title `A24 — 404` |
| 11 | 404 random production | On the 404 page, click / scroll the shelf ("Spin the disc") | A random production disc appears; clicking it navigates to that production page |
| 12 | Trailer lightbox and controls | On a production page, open the trailer | YouTube iframe loads inside the lightbox; play/pause, mute/sound, timeline scrubbing, maximize and **Close** all work |
| 13 | Keyboard navigation | Tab through nav, dropdown and 404 page; Enter on links | Focus is visible and ordered; Enter activates links; no focus traps outside the lightbox |
| 14 | Responsive layouts | DevTools device toolbar at 390 × 844 (mobile) and 768 × 1024 (tablet), plus desktop | Layout, nav, dropdown and disc canvas adapt; no horizontal overflow; touch drag works on the gallery |
| 15 | Console and network | Keep DevTools open through checks 1–14 | No uncaught errors; no failed requests except known-optional YouTube trailer assets when offline |

### Notes for item 15

Expected console noise that is **not** a defect: Vite HMR messages in dev, and
a blocked YouTube request if you open a trailer without internet access.

---

## Reporting a failure

Include: URL, browser and version, console output, the DevTools Network entry for
the document request (status), and a screenshot. Checks 5–7 and 11–12 exercise
the original runtime (`src/runtime/experienceCore.js`), which this phase must not
modify.
