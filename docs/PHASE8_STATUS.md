# Phase 8 status — partial, not acceptance complete

Baseline `6eb3e6b` is the Phase 7 merge. The working tree was clean at
inspection; the local checkout is shallow. Neither the reference catalog nor
`experienceCore.js` was changed. This work does not constitute a complete
technical-independence handover; see `KNOWN_LIMITATIONS.md`.

## Checks performed

- Brand: component fixture changes the accessible brand name and logo reference;
  the real Vite shell pipeline fixture changes the home title and favicon and
  verifies injection and escaping. These are partial checks, not a complete
  browser rebrand acceptance test. Runtime intro branding is still hardcoded.
- Content and artwork: `test:content-edit` passes 95 checks including temporary
  content and artwork replacement, add/remove fixture, routing, metadata and
  shell changes; it verifies restoration hashes. This covers existing categories
  only. A third category is not supported and was not acceptance-tested.
- Default content validation accepts a changed record count; the explicit
  `--reference-fixture` mode validates the original 24/12/12 count.
- `npm test` passed; `npm run test:visual` passed 9/9. The full `test:e2e`
  invocation reached 75 passes and then exceeded the 30-minute command limit;
  the remaining browser tests did not run. Accessibility scans among those 75
  passed. No new performance measurement was run.
- A clean GitHub clone of this branch was installed with `npm ci`; typecheck,
  content validation, `npm test`, and its production build passed. Dev (port
  3001, to avoid the existing preview) and Vite production preview (4173)
  returned 200 for `/` and `/production/tony` and 404 for an unknown route.
  The dev override port required `PREVIEW_ALLOWED_HOSTS` for the sandbox host.
  Browser testing of that clone was not performed.
- CI status must be checked on the pull request; it is not inferred from local
  tests. Licensing review is deferred and existing notices are retained.

## Continuation on PR #8

The branch and PR head were confirmed at `b5d8ae2`; the working tree was clean
and `origin/main` remained the Phase 7 merge. The pre-existing CI run on that
head reported all checks successful, including six E2E shards and visual tests.
The 404 shelf's source list now derives from the configured existing gallery
routes, and route-root validation rejects malformed, reserved and conflicting
paths. A component test exercises a changed source and content tests exercise
invalid roots. The protected runtime still has the namespace, preloader and
fallback assumptions documented in `KNOWN_LIMITATIONS.md`; these changes do
not implement a third category or complete rebranding. The continuation's
verification results must be checked separately from the earlier CI run.

Continuation verification: `npm test` passed (including 58 unit, 159 component,
120 content, 95 content-edit, 19 build, 226 route and 104 HTTP checks),
`npm run test:visual` passed 9/9, and `npx playwright test
--project=chromium-desktop tests/e2e/not-found.spec.ts` passed 9/9. These do not
constitute a full browser run or a third-category acceptance test. The earlier
clean-clone result applies to the previous PR head, not this continuation.

A fresh GitHub clone of continuation commit `bd9267d` passed `npm ci`,
`npm run typecheck`, `npm run validate:content` and `npm test` (including the
production build). On that clone, dev on port 3001 and Vite preview on 4173
returned 200 for `/`, `/production/tony` and `/images/favicon.png`, and 404 for
an unknown page and missing image. The sandbox's override dev port required an
explicit allowed host. Full E2E and visual tests were not run in the clone.

## Category/runtime continuation (still incomplete)

`getCategories()` now drives gallery resolution, category navigation, gallery
rendering and 404 sources. `additionalCategories` supports records with a new
content-category string and one of the two existing runtime namespaces. The
built-in categories remain required. Route validation checks identifiers,
content mappings, reserved paths, duplicates and nested-route collisions.
`npm run test:category-acceptance` creates a disposable copy, adds a temporary
third category/record and changed brand labels, validates and builds it, then
runs browser tests. It restores the copy, rebuilds and checks stale routes return
404; the working catalog is never edited. Four fixture browser checks and one
removal check passed locally.

The runtime was changed only at explicit configuration reads, documented with
before/after hashes in `RUNTIME_ARCHITECTURE.md`. The preloader side caption,
gallery keyboard help and offline lightbox labels were verified in the fixture
browser. Other rebranding, namespace and fallback limitations remain; see
`KNOWN_LIMITATIONS.md`. `npm test` passed, server suites passed 5/5 and visual
baselines passed 9/9 on the continuation. Full current-head CI must be checked
separately; no current-head full local E2E result is asserted here.

The subsequent shelf work maps configured category content keys to shelf labels
and fallback destinations, and the detail-page Index uses its own category. A
browser fixture verifies a single-record additional category's Index and shelf
fallback. Local `npm test` and the 4 fixture plus 1 removal browser checks pass.
This does **not** satisfy replacement acceptance: built-in categories and other
hardcoded home/preload assumptions remain, and the full current-head browser,
visual, fresh-clone and CI verification is still required.

The home category is now explicitly configured by ID and validated. The logo,
initial 404 link and Index fallback use it; the additive-category browser fixture
also follows a changed home link. This is partial: the static shell metadata and
runtime still have built-in assumptions, and both original categories are still
mandatory. A complete replacement fixture has not yet been implemented.

## Replaceable-category continuation

`SITE_CONFIG.categories` is the complete registry, and `homeCategoryId` selects
the home destination. Gallery identity is separate from the two compiled runtime
presentation profiles. A disposable browser fixture replaces both defaults with
Photography and Journal and restores the original configuration and catalog.
This does not complete the broader brand-editability work; typography and colours
remain limitations. Current-head CI results must be checked separately.

## Brand and asset continuation

`SITE_CONFIG.theme` now supplies core swatches, font families, WOFF2 files,
weights, preload selection and the grain/grid textures. The shell injects these
settings and production builds generate route-specific metadata documents.
Disposable browser checks exercise identity, fonts, colors and metadata at three
viewports. This does not centralize every compiled-runtime string, CSS value or
dynamic asset; see `KNOWN_LIMITATIONS.md`.

## Technical editability continuation

Development HTML responses are transformed by Vite and then receive resolved
route metadata before delivery. Built root metadata follows the root route even
when the configured home destination is elsewhere. Disposable raw-HTTP tests
exercise that case, including 404 and the Vite HMR client. The typed runtime
bridge now also configures the shelf return label, gallery position announcement,
Index fallback, trailer accessible name and ticker/caption. The ticker remains
restricted to an optional A and one to three digits.

## Practical editability review

Production identity, category, year, synopsis and disc artwork remain required.
Credits, metadata rows, search description, reviews, awards, external links,
trailer, poster and vector are optional; absent description and social image
fall back to the synopsis and disc. Supplied local assets are validated. The
typed bridge additionally controls navigation, carousel and star-rating labels.
The normal brand theme tokens already drive swatches, font faces and textures;
procedural rendering and incidental CSS colors remain implementation details.
