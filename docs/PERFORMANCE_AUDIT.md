# Performance audit (Phase 7)

Date: 2026-12-03. Environment: production build served by `server.mjs`,
Chromium 158, two CPUs, software WebGL (no GPU). These are single-run lab
measurements for comparison, not field data, a performance budget, or a claim
of improvement.

## Method

A temporary Playwright measurement loaded each route through the same
`gotoRoute` readiness helper used by the browser suite, waited two seconds for
the scene, and read the Navigation, Paint, Largest Contentful Paint,
Long Task and Resource Timing APIs plus DOM node count and Chromium's
`performance.memory`. The helper's `ready` time includes the gallery intro;
it is not a standard web vital.

| Route | Ready | FCP | LCP | Long tasks (count / total / max) | Resource transfer | DOM nodes | JS heap used |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| `/` | 6,834 ms | 292 ms | 5,936 ms | 7 / 1,635 ms / 811 ms | 1.35 MB + 2.06 MB document | 656 | 19.3 MB |
| `/television` | 7,413 ms | 304 ms | 9,556 ms | 6 / 1,901 ms / 1,528 ms | 1.38 MB + 2.06 MB document | 665 | 16.1 MB |
| `/production/tony` | 405 ms | 208 ms | 364 ms | 8 / 653 ms / 111 ms | 0.58 MB + 2.06 MB document | 483 | 21.7 MB |
| `/definitely-not-a-route` | 688 ms | 184 ms | 184 ms | 7 / 2,010 ms / 1,470 ms | 0.39 MB + 2.06 MB document | 318 | 12.7 MB |

The document is the single-file application bundle (2,063,406 bytes; the
2,063,706-byte transfer figure includes HTTP overhead). Gallery routes
preload their disc artwork, which dominates resource transfer. Production
routes load only the artwork they use and reach LCP much sooner in this
environment. No code was changed to improve these numbers in Phase 7.

## Interpretation limits

- Software WebGL makes gallery startup and long tasks much slower and less
  representative than a real GPU.
- One run cannot establish variance, regressions, or a budget. Repeat the
  same measurement on the same hardware before comparing.
- This is not a memory-leak test. Repeated open/close and repeated-navigation
  tests check for duplicated nodes, canvases, players and listeners; a
  long-session heap profile remains a manual task.
