# Development guide

Use Node 20.19+ or 22.12+ and `npm ci`, then `npm run dev`. For a guided
inventory of scripts and the project tree see the root README. `npm run build`
produces `dist/`; `npm start` serves it using the production route manifest.
`npm run preview` serves the build through Vite on port 4173.

Edit production data in `src/data/productions.ts` and global supported labels
in `src/data/siteConfig.ts`. Follow `CONTENT_EDITING.md` for required fields;
run `npm run validate:content` and `npm run test:content-edit` after changes.
Historical fixture sizes can be checked with
`npm run validate:content -- --reference-fixture`. Intentional content changes
may require updating reference-specific regression expectations.

React components own initial and synthetic page markup; runtime selectors and
attributes are a contract. Before changing them, read
`RUNTIME_DOM_CONTRACT.md`, run `npm run test:runtime`, and exercise the actual
browser interactions. Do not edit the protected compiled runtime for cosmetic
cleanup. Add independent features outside it where possible. New route templates
must be reflected in the resolver and HTTP/build integration, not just a link.

Before release run `npm test`, `npm run test:e2e`, `npm run test:visual` and
`npm run test:servers:nobuild`; see `TESTING.md` for browser setup and
`DEPLOYMENT.md` for hosting and host allowlists. `test:e2e` may take a long time
with software WebGL. A timeout is not a passing suite; CI splits it into shards.
Do not update visual baselines merely to conceal a regression.

For startup errors check Node version and `npm ci`; for 403 host errors configure
`PREVIEW_ALLOWED_HOSTS`; for a missing route or asset check the response status,
route manifest and local asset references. For runtime errors inspect browser
console and the runtime diagnostics before changing the DOM contract.
