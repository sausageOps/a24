# Known technical limitations

This is a partial Phase 8 handover, not a claim of complete independence.

- Only Film and Television are supported categories. Types, router, shell,
  validation and the runtime's gallery transitions make two-category
  assumptions. A third category needs coordinated engineering and browser
  regression work; there is no verified add/remove-category procedure yet.
- Navigation has two fixed gallery links and a runtime-owned Index. Labels and
  destinations can be edited, but ordering, visibility and arbitrary landing
  pages are not yet configurable. The production-page Index defaults to films.
- The compiled experience contains hardcoded A24 intro text and page labels,
  plus interaction and lifecycle assumptions. Logo, brand accessible name,
  favicon, home metadata and navigation labels can be configured, but complete
  visual rebranding is not yet achieved. See `RUNTIME_ARCHITECTURE.md` and
  `RUNTIME_DOM_CONTRACT.md` before changing the boundary.
- Content validation permits a variable number of records but requires at least
  one item in each gallery, two reviews, required credit fields, and a trailer.
  The reference regression suites still pin the original dataset; intentional
  replacement requires adapting those fixture-specific tests.
- Font declarations and preload links are duplicated; colors and typography
  are not yet completely centralized. Assets and runtime-generated resources
  are not all covered by the text-based asset scanner.
- A YouTube trailer requires the external player; local videos avoid that
  dependency. External destination links and the author's credit remain editable
  reference content. Historical docs and third-party notices are preserved.
- `npm run test:e2e` exceeded the 30-minute execution limit in this environment;
  75 tests passed before timeout and the remainder were not verified in that run.
  CI and the complete acceptance tests must be checked separately.
