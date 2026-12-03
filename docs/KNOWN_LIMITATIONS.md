# Known technical limitations

This is a partial Phase 8 handover, not a claim of complete independence.

- Additional categories use the same gallery component, route table, navigation
  and 404 source list; their `namespace` must reuse `films` or `television` for
  the compiled transitions and Index. The two original categories remain built
  into the compatibility registry and cannot yet be removed. Arbitrary runtime
  namespaces and full category-specific rendering semantics are not supported.
- Category navigation labels, visibility and ordering are configurable; the home
  destination remains the films route, and the production-page Index defaults to
  films. Arbitrary custom page links are not yet part of the registry.
- The preloader side caption, gallery help and lightbox state/offline text have
  explicit runtime inputs. The counter animation only handles `A` plus digits;
  other brands use a neutral numeric start. Other runtime strings and fallback
  links still need independent review before declaring rebranding complete.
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

## Runtime boundary

Phase 8 added a typed initialization argument for preloader caption/counter,
gallery help/accessible label, and lightbox labels and offline notices. The
preloader gets its page caption from `data-gallery-caption`. See
`RUNTIME_ARCHITECTURE.md` for the recorded hashes. The nav Index and specialized
transitions still enumerate `films` and `television`, so additional categories
reuse one of those namespaces. The 404 shelf still classifies source routes by
television-related substrings and contains fallback URLs `/` and `/television`.
This interface does not yet cover every runtime-generated string or all category
semantics. No source map or original uncompiled implementation was found.
