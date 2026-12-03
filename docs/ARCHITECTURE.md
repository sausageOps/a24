# Application architecture

This describes the current implementation, not the intended final category
registry. The application is a React/TypeScript/Vite site backed by local files;
there is no CMS or database.

- `src/data/productions.ts` is the reference catalog; `src/types/production.ts`
  defines its record shape. `src/lib/productions.ts` derives display rows,
  artwork, routes and category rosters.
- `src/data/siteConfig.ts` owns the currently supported brand, labels, route
  roots and metadata. React renders the shell and page templates. `App.tsx`
  resolves the first route and starts the experience after React commits.
- `src/lib/router.ts` resolves the two fixed gallery kinds, record detail routes
  and the 404; `vite.routePlugin.ts` applies the same route model to Vite and
  emits the production manifest. `server.mjs` serves that manifest with real
  404s. See `ROUTING.md` for host-specific tradeoffs.
- `src/lib/localRouteResponder.tsx` server-renders the same React shell into
  synthetic in-browser route responses for Barba. After navigation, Barba owns
  its inserted DOM; React does not reconcile those inserted containers.
- `src/runtime/bootstrapEngine.ts` installs the bridge and starts the protected
  compiled `experienceCore.js`, which owns the animation, gallery, lightbox
  and transitions. See `RUNTIME_ARCHITECTURE.md` and `RUNTIME_DOM_CONTRACT.md`
  before changing markup or interaction. Do not assume React unmount cleans up
  that runtime.
- `public/` holds local static assets; references and validation are explained
  in `ASSET_MANAGEMENT.md`. `docs/KNOWN_LIMITATIONS.md` lists the current
  two-category and rebranding gaps.

A new page template currently needs explicit router, shell and server/build
integration. Avoid treating a path alone as a complete route implementation.
