# Asset management

`public/` is copied to the site root. The current catalog uses
`public/media/films/<slug>/` and `public/media/tv/<slug>/` for disc, trailer
still and vector images. `public/images/` contains shared artwork, icons and
textures; `public/fonts/` contains WOFF2 fonts. Keep descriptive, stable names,
use lowercase slug folders for new records and retain source-quality originals
outside the build. Do not delete files merely because a text search misses them:
the compiled runtime and CSS may reference them indirectly.

## Replacement

- Production images: edit `artwork.disc`, `artwork.trailerPoster` and
  `artwork.vector` in `src/data/productions.ts`. The disc feeds gallery and
  shelf; the still feeds detail and sharing metadata. Supply appropriate alt
  text, leaving decorative vectors empty. Check aspect ratios and visuals.
- Brand: set `logoSrc`, `favicon` and `appleTouchIcon` in
  `src/data/siteConfig.ts` to local URLs under `/images/`, `/media/`, `/fonts/`
  or `/assets/`. An empty `logoSrc` retains the current inline SVG. Inspect the
  replacement at desktop and mobile sizes; its layout is inherited from the
  reference logo and may need design work for a different aspect ratio.
- Social images: update each gallery/404 `ogImage` in site config; detail pages
  use the production's trailer poster. The shell is injected at build/serve time.
- Fonts: put replacement WOFF2 files under `public/fonts/`, update **both**
  occurrences of the `@font-face` rules in `src/styles/site.css`, any font-family
  references and the preload links in `index.html`. Inspect metrics and layout;
  fonts are not yet centralized in site config.
- Video: set `trailer.localVideo` to a local `/media/` or `/assets/` video URL;
  it takes precedence over `youtubeId`. The trailer poster remains a separate
  artwork reference. Test playback and fallback in the target browsers. YouTube
  trailers depend on the external player when a local video is not provided.
- Other background images, textures and SVG paths currently live in CSS, config,
  inline markup or the compiled runtime; inspect their references before editing.
  Runtime procedural shading is described in `RUNTIME_ARCHITECTURE.md`.

Run `npm run validate:content` and `npm run test:assets` after edits, then build
and test the affected pages. Validation checks modeled content assets and the
configured identity paths. The asset scan is a static text scan, not proof that
all dynamically assembled or runtime-only paths are covered. It also reports
external host references for review. Do not assume an asset is unused solely
because it is absent from this report.
