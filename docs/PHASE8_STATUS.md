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
