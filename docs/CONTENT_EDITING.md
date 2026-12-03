# Editing content

Everything the site shows about a film or series is defined **once**, in
`src/data/productions.ts`. Everything site-wide (brand, nav labels, route
paths, button labels, default page metadata) is defined once in
`src/data/siteConfig.ts`. There is no CMS, database or build-time generation
step — edit the TypeScript, save, and the dev server (`npm run dev`) reloads.

After any edit:

```bash
npm run validate:content     # every record, asset, route and label — exact record + field on failure
npm run test:content         # the architecture tests (helpers, routes, consumers)
npm run typecheck            # TypeScript
npm run build                # only when preparing a release
```

Field reference: [CONTENT_ARCHITECTURE.md](CONTENT_ARCHITECTURE.md).

---

## 1. Where the production records live

`src/data/productions.ts` exports one array, `PRODUCTIONS`, of 24 records —
the 12 **films first**, then the 12 **television** productions. The array order
is the gallery order and the "next production" order. A record looks like this
(real record, abbreviated):

```ts
{
  id: "tony",
  slug: "tony",
  title: "Tony",
  category: "Film",
  releaseYear: "2026",
  synopsis: "Nineteen-year-old Anthony Bourdain walks into a Provincetown kitchen and finds his life.",
  metaDescription: "Nineteen-year-old Anthony Bourdain walks into a Provincetown kitchen and finds his life. Tony (2026), an A24 biographical comedy drama — trailer, cast, reviews.",
  credits: {
    directors: ["Matt Johnson"],
    writers: ["Matt Johnson", "Matthew Miller", "Todd Bartels", "Lou Howe"],
    cast: ["Dominic Sessa", "Emilia Jones", "Leo Woodall", "Antonio Banderas", "Stavros Halkias"]
  },
  metadata: { genres: ["Biographical", "Comedy", "Drama"], languages: ["English"], runtime: "1:46:00" },
  reviews: [
    { publication: "…", testimonial: "…", stars: 4.5 },
    { publication: "…", testimonial: "…", stars: 4.5 }
  ],
  awards: [],
  artwork: {
    disc:          { src: "/media/films/tony/disc.webp",    alt: "Tony disc artwork" },
    trailerPoster: { src: "/media/films/tony/trailer.webp", alt: "Tony — trailer still" },
    vector:        { src: "/media/films/tony/vector.webp",  alt: "" }
  },
  trailer: { quote: "…", youtubeId: "k1MVnzd2aVc" },
  links: {
    streaming: "https://tv.apple.com/movie/tony/umc.cmc.…",
    purchase:  "https://shop.a24films.com/products/tony-blu-ray"
  }
}
```

## 2. The complete production data structure

See the TypeScript listing in
[CONTENT_ARCHITECTURE.md › TypeScript data model](CONTENT_ARCHITECTURE.md#typescript-data-model-srctypesproductionts).
Required vs optional at a glance:

- **Always required:** `id`, `slug`, `title`, `category`, `releaseYear`,
  `synopsis`, `metaDescription`, `credits.directors/writers/cast`,
  `metadata.genres`, `metadata.languages`, `reviews` (≥ 2), `awards` (may be
  `[]`), `artwork.disc/trailerPoster/vector`, `trailer.quote`, and at least one
  of `trailer.youtubeId` / `trailer.localVideo`.
- **Films only:** `metadata.runtime`. **Television only:** `metadata.episodes`.
- **Optional everywhere:** `credits.additional`, `metadata.additional`,
  `reviews[].author`, `trailer.localVideo`, `links.*`.

## 3. How to edit a title

Change `title` only:

```ts
title: "Tony",          →   title: "Tony: A Bourdain Story",
```

`slug` and `id` stay as they are, so the URL `/production/tony` keeps working.
The gallery, the Index dropdown, the detail page `<h1>`, the browser tab /
`og:title` (`A24 — Tony: A Bourdain Story`) and the UP NEXT shelf all follow
automatically — there is no second place to edit.

If the title contains a double quote, escape it (`\"`) or use single quotes.

## 4. How to edit credits

`credits.directors`, `credits.writers` and `credits.cast` are arrays in display
order. Add, remove or reorder entries:

```ts
cast: ["Dominic Sessa", "Emilia Jones", "Leo Woodall", "Antonio Banderas", "Stavros Halkias", "New Actor"],
```

- The detail page lists the whole cast; the gallery lists the first
  `SITE_CONFIG.gallery.castLimit` (5) names.
- Names are plain strings; keep the spelling used in billing (accents and
  curly apostrophes are fine, UTF-8).
- A credit block beyond the three standard ones (e.g. `BASED ON`) goes in
  `credits.additional: [{ label: "BASED ON", names: ["…"] }]`; it renders after
  `STARRING`.

## 5. How to change a synopsis

Replace `synopsis` (shown on the production page). This is independent of
`metaDescription` (the search-engine snippet, which usually also names the year
and the brand) — update both when the synopsis changes materially.

## 6. How to edit reviews

`reviews` are `{ publication, testimonial, stars }` in display order. The
gallery shows the first two as its testimonials and uses them when rotating
discs, so keep **at least two** and put the strongest first.

```ts
{ publication: "The New Yorker", testimonial: "A Work Of Meticulous Composition", stars: 5 },
{ publication: "The New York Times", testimonial: "Like Almost Nothing You've Seen", stars: 4.5 },
```

- `testimonial` is the quotation exactly as displayed (no surrounding quote
  marks — the runtime adds them).
- `stars` is a number from 0 to 5 in half steps (`5`, `4.5`, `4`).
- `author` is optional and currently unused by the reference content; add it
  only if the source attributes the quote.

## 7. How to add awards

`awards` are `{ category, winner }` pairs — `category` is *what* won
(`"BEST ACTOR"`), `winner` is the awarding body (`"GOLDEN GLOBES"`), both
uppercase as displayed. Add entries in display order:

```ts
awards: [
  { category: "BEST ACTOR", winner: "GOLDEN GLOBES" },
  { category: "SILVER LION", winner: "VENICE FILM FESTIVAL" },
  { category: "+12 more", winner: "" }          // optional final summary line
]
```

The `"+N more"` line is the **only** entry allowed to have an empty `winner`,
and it must be last. With no awards, leave `awards: []` — the section keeps its
layout.

## 8. How to replace disc artwork

1. Put the new file in `public/media/films/<slug>/` (or `public/media/tv/<slug>/`)
   — WebP, same dimensions as the current disc.
2. Point `artwork.disc.src` at it and update `artwork.disc.alt`:

```ts
disc: { src: "/media/films/tony/disc-v2.webp", alt: "Tony disc artwork" },
```

The disc is used by the Three.js gallery, the Index scroll target and the UP
NEXT shelf, so all three change together. Keep `alt` non-empty — it is the
accessible name of the artwork.

## 9. How to replace a trailer poster

Same pattern for `artwork.trailerPoster` (landscape still shown behind
**WATCH TRAILER**, also used as the page's `og:image`):

```ts
trailerPoster: { src: "/media/films/tony/trailer-v2.webp", alt: "Tony — trailer still" },
```

`artwork.vector` (the decorative graphic lower on the page) works the same way;
its `alt` stays `""` because it is decorative.

## 10. How to update trailer IDs

`trailer.youtubeId` is the 11-character id, not a URL:

```ts
trailer: { quote: "I like it in here", youtubeId: "0HjdiohVOik" },
```

For `https://www.youtube.com/watch?v=0HjdiohVOik` the id is `0HjdiohVOik`; for
`https://youtu.be/0HjdiohVOik` it is the last path segment. Validation rejects
anything that is not exactly 11 `[A-Za-z0-9_-]` characters.

If you host the trailer yourself, add `trailer.localVideo: "/media/films/tony/trailer.mp4"`
(file under `public/`); it takes precedence over the YouTube id and plays in
the lightbox without the YouTube iframe. If **both** are absent the page simply
does not render the trailer control.

## 11. How to update external links

`links.streaming` and `links.purchase` are plain `https://` URLs; their button
labels (`WATCH ONLINE`, `GET IN BLU-RAY`) are shared and live in
`SITE_CONFIG.labels.links`.

```ts
links: {
  streaming: "https://tv.apple.com/movie/tony/umc.cmc.…",
  purchase: "https://shop.a24films.com/products/tony-blu-ray"
}
```

Omit a key to hide that button. For a CTA with its own label, use
`links.additional: [{ label: "GET ON DVD", url: "https://…" }]` — rendered after
the two standard buttons.

## 12. How to add a new film

1. Create `public/media/films/<new-slug>/` with `disc.webp`, `trailer.webp`,
   `vector.webp` (match the existing files' dimensions).
2. In `PRODUCTIONS`, insert the record **among the films** at the
   position it should appear in the gallery:

```ts
{
  id: "new-film", slug: "new-film", title: "New Film", category: "Film",
  releaseYear: "2026",
  synopsis: "…", metaDescription: "…",
  credits: { directors: ["…"], writers: ["…"], cast: ["…"] },
  metadata: { genres: ["Drama"], languages: ["English"], runtime: "1:45:00" },
  reviews: [{ publication: "…", testimonial: "…", stars: 5 }, { publication: "…", testimonial: "…", stars: 4.5 }],
  awards: [],
  artwork: { disc: { src: "/media/films/new-film/disc.webp", alt: "New Film disc artwork" },
             trailerPoster: { src: "/media/films/new-film/trailer.webp", alt: "New Film — trailer still" },
             vector: { src: "/media/films/new-film/vector.webp", alt: "" } },
  trailer: { quote: "…", youtubeId: "xxxxxxxxxxx" },
  links: { streaming: "https://…" }
}
```

3. Default content validation permits a different record count. The historical
   reference tests still pin the original dataset and must be updated when
   intentionally replacing it.
4. Run `npm run validate:content && npm test`. The new route
   `/production/new-film` exists automatically (`ROUTE_PATHS`, `routes.json`,
   `_redirects` on the next build).

## 13. How to add a television production

Identical, with `category: "Television"`, `metadata.episodes` instead of
`runtime`, a `releaseYear` that may be a run (`"2026–"`), artwork under
`public/media/tv/<slug>/`, and the record placed **after the films**.

## 14. How to remove a production safely

1. Delete the record from `PRODUCTIONS` (and, if nothing else uses them, its
   files under `public/media/...`).
2. Update historical reference-test expectations as appropriate; do not delete assets until their other references are checked.
3. Run `npm run validate:content && npm test && npm run build`.
4. The route disappears everywhere at once (gallery, Index, shelf, `routes.json`,
   `_redirects`). If the page was public, add a redirect from
   `/production/<old-slug>` to `/` at your host so old links don't 404.

Never "hide" a record by emptying its fields — validation requires them.

## 15. How to validate content

```bash
npm run validate:content
# CONTENT VALIDATION
#   records: 24 (films 12, television 12)
#   local asset references checked: 72 + 26 routes
#   ✓ every record, asset, route and shared label is valid
```

On failure every problem names the file, record and field:

```
✗ 2 problem(s):
  - productions.ts → "tony" (Film) → releaseYear: must be "YYYY", "YYYY–" or "YYYY–YYYY", got "26"
  - productions.ts → "tony" (Film) → artwork.disc.src: file does not exist: public/media/films/tony/disc.webp
```

What it checks: unique ids/slugs, categories, every required
field, year/runtime/episode/star formats, review and award structures, https
links, YouTube ids, asset existence + containment, alt text, every route
resolving back to its record, the data-derived route table, shared labels, that
`index.html` carries metadata tokens injected from `SITE_CONFIG.filmsMeta`, that its preload
script carries the route tokens (and no literal copy of a route), and that required lightbox labels are nonempty. Use
`--reference-fixture` to enforce the historical 24/12/12 counts, or
`--expect-total 25 --expect-films 13` to enforce explicit counts; use `--json` for machine-readable output.

Additional category definitions can be added to `SITE_CONFIG.additionalCategories`
using `CategoryDefinition`: `id`, `contentCategory`, `path`, `label`,
`navVisible`, `navOrder`, `meta`, `heading`, and runtime `namespace` (`films` or
`television`). Add at least one record whose `category` matches `contentCategory`.
The default Film and Television categories are still required; arbitrary namespace
and removal of the defaults are not yet supported. Run `npm run validate:content`
and `npm run test:category-acceptance`. See `KNOWN_LIMITATIONS.md` before relying
on additional categories in production.

## 16. How to run tests and rebuild the site

| Command | What it proves |
| --- | --- |
| `npm run typecheck` | the data and components type-check |
| `npm run validate:content` | content is complete and consistent (above) |
| `npm run test:content` | 112 architecture checks: counts, helpers, routes, metadata, assets, validation guards, that gallery / Index / detail / shelf render exactly what the records say, and that the `index.html` preload script takes its routes from `SITE_CONFIG.routes` with unchanged behaviour |
| `npm run test:content-edit` | 91 acceptance checks: a title/synopsis/year/credit edit, an artwork swap, an added test record, a removed field and a `SITE_CONFIG.routes` edit propagate (or are rejected) as expected — data edits run in memory; the brief on-disk edits behind the CLI / Vite-pipeline checks are restored and hash-verified |
| `npm run test:render` | all 26 routes + 404 server-render (Phase 1) |
| `npm run test:assets` | every referenced local asset exists (Phase 1) |
| `npm run build && npm run test:routes` | 226 HTTP route/asset/security checks against the production server (Phase 1) |
| `npm test` | the fast browser-free suite: typechecks → content validation → unit + component tests → assets → render → content → content-edit → runtime → build → build output → routes → HTTP security (see [TESTING.md](TESTING.md)) |
| `npm run test:e2e` | browser tests against the production build. Most expectations are read from the catalog, but some pin the current line-up (12 films / 12 series, the first and last titles, the `tony` page) and `npm run test:visual` compares screenshots of the first film, the first series and `tony` — after editing those, update the expectations and regenerate the baselines ([VISUAL_REGRESSION.md](VISUAL_REGRESSION.md)) |
| `npm run build` | production bundle + `404.html`, `routes.json`, `_redirects` |
| `npm run build:static` | additionally writes real `dist/<route>/index.html` files with each route's title/description/og:image |

---

### Quick reference: "I want to change X — where?"

| Change | Edit |
| --- | --- |
| Title in gallery / Index / page / tab | `title` |
| URL of a production | `slug` (+ add a redirect for the old one) |
| Director, writer, actor | `credits.*` |
| Year or run of years | `releaseYear` |
| Genre / language / runtime / episodes | `metadata.*` |
| Synopsis | `synopsis` |
| Google description | `metaDescription` |
| Press quotes / stars | `reviews` |
| Awards | `awards` |
| Disc image / trailer still / vector | `artwork.*` (file in `public/media/…`) |
| Trailer video | `trailer.youtubeId` or `trailer.localVideo` |
| Quote beside the trailer button | `trailer.quote` |
| Watch / Buy links | `links.*` |
| Button labels, nav labels, brand, route paths | `src/data/siteConfig.ts` |
| Number of cast names in the gallery | `SITE_CONFIG.gallery.castLimit` |
| Films / Television / production route paths | `SITE_CONFIG.routes.*` — also drives the `index.html` preload script via tokens; never edit the route inside `index.html` |
| Lightbox `PAUSE` / `MAXIMIZE` initial labels | `SITE_CONFIG.labels.lightbox.*` — passed into the runtime along with `play`, `offline`, `minimize` and offline notice strings |

## Brand identity assets

Change `brandName` and the gallery metadata in `src/data/siteConfig.ts`. The
home shell metadata is injected from `filmsMeta` at serve/build time. Set
`logoSrc` to a local image URL under `public/` to replace the inline reference
logo, or leave it empty to retain it. Set `favicon` and `appleTouchIcon` to
local public asset paths. Run content validation and visually inspect the logo
size and contrast. The runtime and CSS retain other reference-specific behavior.
