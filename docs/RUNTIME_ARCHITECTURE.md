# Original experience runtime architecture

## Baseline and provenance

Audit baseline: `ea1bbdcbb99b1da8060ae4a97ede7a88747d8015`, the actual checked-out
implementation (the requested `50200f7` is not in the available history).
`src/runtime/experienceCore.js`: 267,527 bytes, SHA-256
`c1b3d7b94b508bb05a0d5793b6e8e04dbec80abcaefb95b4d6340a0907009249`.
Phase 3 preserves these bytes, including the existing module-entry adaptation.
Phase 7 makes two deliberate, reviewed exception groups: the two SplitText
call sites pass `aria: "none"` so the runtime stops writing prohibited
`aria-label` attributes to paragraphs, and a failed YouTube script element is
removed so a later open can retry. The Phase 7 file is 267,562 bytes,
SHA-256
`d541e2d6f3d2b8107c49b8111ee703c95f15c0c71042fc594c4610cedc74b3b0`;
`docs/runtime-contract-inventory.json` and `scripts/test-runtime.mjs` record
the Phase 7 digest. The Phase 7 delta was two SplitText options and failed-script
removal.
Phase 8 adds a narrow explicit configuration argument, reads a gallery caption
attribute, and routes the preloader, gallery help and lightbox labels through it.
The previous SHA-256 was `d541e2d6f3d2b8107c49b8111ee703c95f15c0c71042fc594c4610cedc74b3b0`;
the next SHA-256 was `a9a09e28c6b9fdd81af92a8963d70c85e9ac12c71a2d2fddb1067ae0b8a6ce8d`.
The shelf category mapping change has SHA-256 `e84197b094f9eb692161871ace5b08e8d7baca148f5ee933728d432d347519b1`.
The maintained bridge is `runtimeConfiguration.ts`. No animation algorithms were
intentionally changed. See `KNOWN_LIMITATIONS.md` for remaining fixed runtime
namespace, fallback and numeric ticker constraints.

This is **derived compiled code**, not independently authored maintainable source.
The bundle credits design/development to Ravi Klaassens, © 2026, and describes
an unofficial non-commercial A24 passion project. Reference:
<https://a24.raviklaassens.com/>. No original uncompiled source, source map,
upstream build recipe, or redistribution permission has been established.
See [third-party notices](THIRD_PARTY_NOTICES.md); this audit grants no rights.

## Boundary and startup (read from the implementation)

1. `main.tsx` imports application CSS and mounts `App` under React StrictMode.
2. `App` captures the initial resolved route in a ref; its effect synchronizes
   metadata and calls `bootstrapExperience` **after React's DOM commit**. There
   is no bootstrap `DOMContentLoaded` listener and no runtime-ready promise.
3. `bootstrapEngine.ts` statically imports GSAP/plugins, Lenis, Barba, Three,
   RectAreaLightUniformsLib, the local HTML responder and the core. Importing
   the core does not initialize the experience. A module-local `initialized`
   flag and SSR guard protect the bootstrap from StrictMode's repeated effect.
4. Bootstrap sets body's `color-mode` and `data-barba="wrapper"`, installs the
   existing local route responder, registers CustomEase/ScrollTrigger/SplitText,
   assigns library globals and `threeReady = Promise.resolve(...)`, then adds
   metadata `afterEnter`/`popstate` listeners. Development-only read-only DOM
   checks run initially and after entry. They warn; they do not gate startup.
5. `startExperienceCore()` has its own module-local started/SSR guard. It creates
   shared caches/worker support, registers transition hooks and debug facilities,
   sets `history.scrollRestoration='manual'`, initializes `window.siteState`,
   motion preference listeners and GSAP defaults/custom ease, then calls
   `barba.init` (7-second timeout, `preventRunning: true`).
6. Transition `once` calls persistent setup (`Gr`), page setup (`Kr`) and the
   initial timeline (`Jr`); specialized gallery transitions precede the default
   fade transition. Global setup installs viewport-height handling, page Lenis,
   scroll lock, navigation, preloader, hover text and the persistent lightbox.
   Page setup dispatches by selectors, not by React effects: balancing, gallery,
   credits, wrap flow, production hero, trailer quote/reveal, dissolve, shelf,
   and parallax. Three setup is asynchronous; returning from bootstrap does
   **not** mean a canvas or texture is ready.

There is no new adapter: bootstrap already is the narrow startup boundary.
Diagnostics add no DOM writes, observers, animation clocks, or production hooks.

## Ownership and actual technology roles

| System | Owner and role |
| --- | --- |
| Content, semantic initial markup, route resolution | React `PageShell` and components; `productions.ts` via helpers; `siteConfig.ts` for supported initial text |
| Later route markup | Existing `localRouteResponder.tsx` renders the same React components to HTML; Barba inserts/replaces containers, **not React reconciliation** |
| Disc rendering | Core uses Three WebGLRenderer, perspective camera, scene, procedural disc/hub/edge geometry and physical materials, area/environment lighting, artwork textures and PMREM environments |
| Procedural surfaces | Core Canvas 2D artwork/grain/scribble drawing; blob Web Worker generates procedural pixel buffers, transferable ArrayBuffers, synchronous fallback after worker failure |
| Shading | Three physical-material shaders (iridescence, transmission, normal/roughness maps); no custom ShaderMaterial, GLSL source or onBeforeCompile hook found |
| Motion | Core GSAP timelines/ticker, CustomEase, SplitText, ScrollTrigger; disc physics/input algorithms remain compiled |
| Scrolling | Core owns page Lenis and temporary nested Lenis under scroll lock, coordinated with GSAP ticker and ScrollTrigger; no React scroll controller |
| Interaction | Core pointer capture/drag, wheel filtering/inertia, keyboard gallery stepping, disc flip/detail flight, index dropdown, hover and scroll-to-next energy/roulette |
| Navigation | Core Barba transitions/history/loading, initial preloader and nav update. Bootstrap adds metadata synchronization only |
| Media | Core lightbox lazy YouTube iframe API, privacy-enhanced host, local HTMLVideoElement wrapper for mp4/webm/ogg/mov, poster/still and controls; browser fullscreen/fallback fill, visibility pause |
| Theme/layout effects | Core theme triggers, text balancing/wrap groups, production CTA relocation on touch, dissolve clipping, parallax and grain |

There are no core dynamic `import()` calls; npm imports live in bootstrap.
Browser facilities include RAF, idle callbacks (with fallbacks), matchMedia,
ResizeObserver, IntersectionObserver, MutationObserver, Canvas 2D/WebGL,
DOMParser/fetch, fullscreen, pointer capture, history, video and clipboard/debug.
**The original core already has a body-subtree MutationObserver for hover
wrapping** (`Bt`); Phase 3 adds none and does not intercept it.

## DOM ownership reality

React owns initial markup and authoritative content, but the original architecture
intentionally hands specific regions to the core: canvas mounts; film/review
target text/images/links/star state; active gallery attributes and accessibility
nodes; hover wrappers; SplitText/balance/wrap spans; menu/index lists and labels;
production reveal/CTA positioning; shelf records/labels/link; trailer iframe,
metadata/icons/labels/progress; transition/theme styles and attributes.

These are not safe React-controlled live values. `App` never updates its initial
route ref or reconciles a new route after Barba swaps. Do not introduce React
state updates across these regions without redesigning the ownership boundary
and testing it. A React root remount or Vite hot replacement is not a supported
runtime teardown/restart. Use a full reload when changing integration code.
The existing fetch/XHR interception is for local route HTML, not an ownership
workaround; Phase 3 adds no interception.

## Lifecycle and resources

| Stage | Core implementation and consequence |
| --- | --- |
| `before` | Marks gallery transition activity; persistent trailer hook closes immediately before navigation |
| `beforeEnter` | Moves `siteCleanups` to `siteOldPageCleanups`, creates a fresh registry, fixes next container, stops page Lenis, initializes next-page controllers |
| `afterLeave` | Kills only ScrollTriggers whose trigger lies in old container; invokes old registry callbacks; clears old registry |
| `enter` | Schedules persistent nav class/aria-current update from next HTML |
| `afterEnter` | Resizes Lenis/refreshes ScrollTrigger and restarts scrolling; bootstrap synchronizes metadata |
| `after` | RAF resize/refresh/theme reconciliation |

Gallery cleanup cancels scheduling/timers, disconnects Resize/Intersection
observers, removes tracked listeners and accessibility helpers, kills owned
tweens, disposes geometry/resources and clears scene references. Gallery renderer
and material/texture pools and procedural canvas caches deliberately survive
some transitions for reuse. The shelf has a separate shared renderer/environment;
its page cleanup removes its canvas and owned observers/tweens/listeners and
clears the scene but does not indiscriminately destroy the shared renderer.
Context-loss handlers support recovery (shelf dispatches loss/restored events).
Do not infer that every cache is bounded or that all GPU memory is freed per page.

Global page Lenis/ticker, scroll-lock service, navigation and delegated handlers,
hover observer, motion/viewport listeners, debug facilities and worker/caches
persist for the document lifetime. Nested scroll-lock Lenis is destroyed when
released. Trailer close clears timers, ticker, seek/volume drag handlers,
fullscreen/scroll lock, player nodes and restores focus/state; its delegated
listeners and public object persist. There is **no core-wide destroy, reset,
pause, retry or readiness API**. Both startup guards become sticky before startup
finishes; a synchronous failure requires a reload, not calling startup again.
No demonstrated lifecycle defect justified changing these algorithms. Static
coverage cannot establish the absence of leaks; repeated real-browser navigation
and GPU/heap profiling remain necessary.

## Globals, events and integration surface

Bootstrap supplies `gsap`, `CustomEase`, `ScrollTrigger`, `SplitText`, `Lenis`,
`barba`, `THREE`, `RectAreaLightUniformsLib`, `threeReady`.
Core publishes `siteState` (Lenis/scrollLock/nextPage and capability/motion state),
`siteScrollLock`, `siteCleanups`/`siteOldPageCleanups`, `siteDiscCanvasCache`,
`sitePreloader`, `siteNavLoading`/`siteNavLoadingApi`, `siteTrailerLightbox`,
`discDebug`, `siteDebug`, and hover/trailer initialization/popstate bookkeeping.
These are implementation surfaces, not a versioned general-purpose API.
YouTube uses `YT` and chains `onYouTubeIframeAPIReady`.

* Gallery emits bubbling `discgallerychange`, detail `{index, film}`; emits
  document `discgalleryreveal`; accepts `discgallerynavigate` on gallery with
  `{title}` (normalized title matching). The nav dispatches this event.
* Shelf emits document `scrollnextcontextlost` / `scrollnextcontextrestored`.
* Gallery elements expose `discGalleryNav` (`prev`, `next`, `goTo`, `index`,
  `count`), plus internal panel/hover/flip/detail/preloader/debug objects used
  by existing transitions. These disappear during page cleanup; do not retain
  references or invent lifecycle methods on them.
* `siteTrailerLightbox` and the lightbox element's `trailerLightbox` expose
  `{open: Ke2, close: rt2}`. Open expects a trigger element and parsed video
  identifier; close optionally accepts immediate mode. No label callbacks.
* `?debug` enables core debugging; `discDebug.help()` describes the existing
  diagnostics. Debug objects are not a supported application-state store.

## Lightbox configuration finding

The closure-local `Z` contains timing/volume/dissolve constants, not labels and
is not exported. `Yt` receives a DOM root, not configuration. Its closure helper
`Jt` directly replaces `[data-hover-text]` (or a text node) and `data-text`.
The opening path writes PAUSE/MAXIMIZE, player state writes PAUSE/PLAY, failure
writes OFFLINE, fullscreen state writes MINIMIZE/MAXIMIZE. No global, init option,
attribute, event, callback or public method supplies these strings. The exposed
open/close methods cannot configure them. `SITE_CONFIG` affects only initial
React labels; existing content validation pins pause/maximize accordingly.

No bridge was added: a second label writer, interception or patching `Jt` would
compete with runtime ownership. Future localization needs licensed, maintained
source-level runtime changes exposing label configuration, with playback,
offline and fullscreen regressions; an adapter can consume that API only after
it genuinely exists.

## Dependencies, licensing and limitations

Installed versions/licenses must be checked against the lockfile and package
LICENSE files: Three + examples (MIT), Barba (MIT), Lenis (MIT), React (MIT),
GSAP with CustomEase/ScrollTrigger/SplitText (GSAP standard licence, **not MIT**).
No new browser-runtime library was added. LinkeDOM is a development-only DOM
parser (ISC) for contract tests; it provides no layout/WebGL/browser parity.
Fonts/artwork/design/runtime permissions remain unresolved; npm licences do not
license the original experience. No upstream permission was obtained here.
See [operations](RUNTIME_OPERATIONS.md) and [DOM contract](RUNTIME_DOM_CONTRACT.md).

Category fallback mapping: previous SHA-256 `e84197b094f9eb692161871ace5b08e8d7baca148f5ee933728d432d347519b1`; after SHA-256 `25a96797a90c9ae64cb16913d52bcad0ac963573da7bf5ac50dccd49d1b1aff9`. Unknown categories now fail closed instead of guessing a route from words.

Runtime label hook change: before SHA-256 `25a96797a90c9ae64cb16913d52bcad0ac963573da7bf5ac50dccd49d1b1aff9`; after SHA-256 `6f283f4c53bfd32dc5aa5323e2eaa64ed4132a53db74c8c339d1e26cfec20718`. The changes only pass configured accessible names, Index fallback, shelf fallback, gallery position announcement and the preloader start to existing runtime paths.

Optional gallery fields and accessibility label hooks: before SHA-256 `6f283f4c53bfd32dc5aa5323e2eaa64ed4132a53db74c8c339d1e26cfec20718`; after SHA-256 `41e2672f02bb37d47341eb2ef05f8cf30625ab5a880509624b7123893b595ddd`. Existing runtime field updates toggle empty credit panels, and use configured navigation, carousel and rating names.
