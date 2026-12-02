# Manual browser QA — exact remaining checks

The development sandbox has **no browser binary** and browser downloads are
blocked (Playwright's CDN / Puppeteer's storage host are not reachable), so the
following checks could not be automated here. Everything listed below must be
confirmed once in a real browser at the live preview URL (port 3000).

What *is* automated (see `docs/ROUTING.md`): HTTP status codes for all 26 routes,
404/403/405/400 behaviour, asset delivery and MIME types, host allowlist, and
server-rendered React trees for every route.

---

## Checklist

| # | Check | Steps | Expected |
| --- | --- | --- | --- |
| 1 | Films homepage | Open `/` | Disc gallery renders (lead disc **Backrooms**), info panel with director/year/starring, two review quotes; `document.title` = `A24 — Films`; no console errors |
| 2 | Television page | Click **Television** in the nav | Barba disc-flip transition, TV discs (lead **Hazbin Hotel**), URL `/television`, title `A24 — Television` |
| 3 | Production detail | Click the active disc, or pick a title from **Index** | Detail page with hero title, credits, synopsis, awards slots; URL `/production/<slug>`; title `A24 — <Title>` |
| 4 | Index dropdown | Click **Index** | Dropdown lists the current category; list scrolls; clicking an entry navigates to that production |
| 5 | Gallery navigation | Drag, wheel, arrow keys on the homepage | Discs rotate/snap, active disc updates the info panel and testimonial |
| 6 | Barba transitions | Films → Television → back to Films; Films → production → back | Disc-flip and disc-flight animations play; no white flash; no double-rendered container |
| 7 | Back / forward | Navigate 3 pages, then browser Back ×2 and Forward ×2 | Each page restores with correct URL **and** title; no full reload flash |
| 8 | 404 direct URL | Type `/definitely-not-a-route` in the address bar and press Enter | 404 page renders ("404 \| Empty \| Shelf"); DevTools → Network → document request status is **404** (not 200); title `A24 — 404` |
| 9 | 404 random shelf | On the 404 URL, click / scroll the shelf ("Spin the disc") | A random production disc appears in the shelf; clicking it navigates to that production page |
| 10 | Deep-link refresh | On `/production/backrooms`, press F5 | Same production page reloads (no redirect to `/`) |
| 11 | Query string / trailing slash | Open `/television/?x=1` | Television page loads; URL normalises and works |
| 12 | Trailer lightbox (network) | On a production page, press play | YouTube iframe loads inside the lightbox; **Close** returns to the page |
| 13 | Responsive layout | DevTools device toolbar at 390 × 844 and 768 × 1024 | Layout, nav and disc canvas adapt; no horizontal overflow |
| 14 | Keyboard focus | Tab through nav and 404 page | Focus rings visible; Enter activates links |
| 15 | Host protection | (Optional) request the URL with a foreign Host header | Vite answers **403** `Blocked request` — already automated |

---

## Reporting a failure

Include: URL, browser + version, console output, the DevTools Network entry for
the document request (status), and a screenshot. Items 6–9 involve the original
runtime (`src/runtime/experienceCore.js`), which this phase must not modify.
