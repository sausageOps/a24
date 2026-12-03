# Known technical limitations

This is a partial Phase 8 handover, not a claim of complete independence.

- Categories can replace the default entries, but each gallery must select one
  of the existing `films` or `television` runtime presentation profiles. Arbitrary
  profiles and custom non-category page links are not supported.
- The home category and detail Index are configuration-driven. The initial
  category registry requires at least one record per gallery.
- The preloader side caption, gallery help and lightbox state/offline text have
  explicit runtime inputs. The counter animation supports only an optional `A`
  followed by one to three digits; other brands use a configurable numeric start
  or the neutral fallback `0`. Some specialized runtime strings remain fixed.
- Content validation permits a variable number of records but requires at least
  one item in each gallery, two reviews, required credit fields, and a trailer.
  The reference regression suites still pin the original dataset; intentional
  replacement requires adapting those fixture-specific tests.
- Core color swatches, font families/files/weights, preloads and grain/grid textures
  are configured in `SITE_CONFIG.theme`. Not every CSS or runtime color, SVG,
  or asset is centralized; the text-based asset scanner cannot prove coverage of
  dynamically generated runtime resources.
- A YouTube trailer requires the external player; local videos avoid that
  dependency. External destination links and the author's credit remain editable
  reference content. Historical docs and third-party notices are preserved.
- `npm run test:e2e` exceeded the 30-minute execution limit in this environment;
  75 tests passed before timeout and the remainder were not verified in that run.
  CI and the complete acceptance tests must be checked separately.

## Runtime boundary

Phase 8 added a typed initialization argument for preloader caption/counter,
gallery help/accessible label, and lightbox labels and offline notices. The
preloader gets its page caption from `data-gallery-caption`. See
`RUNTIME_ARCHITECTURE.md` for the recorded hashes. The nav Index and specialized
transitions still enumerate `films` and `television`, so categories
reuse one of those namespaces. The 404 shelf maps source routes through the
configured registry; unknown source categories fail closed.
This interface does not yet cover every runtime-generated string or all category
semantics. No source map or original uncompiled implementation was found.

- Production route metadata documents are generated at build time. This preserves
  single-file route delivery but increases build output size with catalog size.
  Development responses also apply route metadata before sending HTML; Vite HMR
  still operates through the transformed shell.
