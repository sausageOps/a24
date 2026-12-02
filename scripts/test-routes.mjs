#!/usr/bin/env node
/**
 * Route + asset regression tests (real HTTP requests, not code inspection).
 *
 *   node scripts/test-routes.mjs                      # builds nothing; starts server.mjs
 *   node scripts/test-routes.mjs --base http://127.0.0.1:3000   # test a running server (dev or prod)
 *   node scripts/test-routes.mjs --json               # machine-readable results
 *
 * Verifies, for every one of the 26 routes:
 *   - direct open -> 200 text/html app shell
 *   - query string -> 200
 *   - trailing slash -> 200
 *   - HEAD -> 200
 * and the negative cases:
 *   - unknown route / nested route / unknown production slug -> 404
 *   - missing image / script / stylesheet / font -> 404, never the app shell
 *   - every locally referenced asset -> 200 with the right MIME type
 *   - no route answers with a redirect
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanLocalAssets } from './check-assets.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const argv = process.argv.slice(2);
const getArg = (name) => {
  const idx = argv.indexOf(name);
  return idx === -1 ? null : argv[idx + 1];
};
const BASE = getArg('--base');
const PORT = Number(getArg('--port') || 4174);
const JSON_OUT = argv.includes('--json');

/* ---------------------------------------------------------------- */
/* Expected routes: derived from the production data itself          */
/* ---------------------------------------------------------------- */

function readProductionRoutes() {
  const source = fs.readFileSync(path.join(ROOT, 'src/data/productions.ts'), 'utf8');
  const entries = [];
  const slugRe = /"slug":\s*"([^"]+)"/g;
  let match;
  while ((match = slugRe.exec(source)) !== null) {
    const tail = source.slice(match.index, match.index + 4000);
    const title = /"pageTitle":\s*"([^"]+)"/.exec(tail)?.[1];
    const description = /"metaDescription":\s*"([^"]+)"/.exec(tail)?.[1];
    entries.push({ slug: match[1], pageTitle: title, description });
  }
  return entries;
}

const productions = readProductionRoutes();
const routes = [
  { path: '/', title: 'A24 — Films', kind: 'films' },
  { path: '/television', title: 'A24 — Television', kind: 'television' },
  ...productions.map((p) => ({
    path: `/production/${p.slug}`,
    title: p.pageTitle,
    kind: 'production',
  })),
];

/* ---------------------------------------------------------------- */
/* Harness                                                           */
/* ---------------------------------------------------------------- */

const results = [];
async function check(name, urlPath, expectation) {
  const {
    method = 'GET',
    accept = 'text/html,application/xhtml+xml',
    status,
    contentTypeIncludes,
    contentTypeExcludes,
    bodyIncludes,
    bodyExcludes,
  } = expectation;

  const record = { name, path: urlPath, method, ok: true, details: [] };
  let res;
  try {
    res = await fetch(urlPath, {
      method,
      redirect: 'manual',
      headers: { accept },
    });
  } catch (error) {
    record.ok = false;
    record.details.push(`request failed: ${error.message}`);
    results.push(record);
    return record;
  }

  const contentType = res.headers.get('content-type') || '';
  const body = method === 'HEAD' ? '' : await res.text();
  record.status = res.status;
  record.contentType = contentType;

  const fail = (message) => {
    record.ok = false;
    record.details.push(message);
  };

  if (status !== undefined && res.status !== status) fail(`expected ${status}, got ${res.status}`);
  if (contentTypeIncludes && !contentType.includes(contentTypeIncludes)) {
    fail(`expected content-type ~ ${contentTypeIncludes}, got "${contentType}"`);
  }
  if (contentTypeExcludes && contentType.includes(contentTypeExcludes)) {
    fail(`content-type must not be ${contentTypeExcludes}, got "${contentType}"`);
  }
  if (bodyIncludes && !body.includes(bodyIncludes)) fail(`body missing "${bodyIncludes}"`);
  if (bodyExcludes && body.includes(bodyExcludes)) fail(`body must not include "${bodyExcludes}"`);

  results.push(record);
  return record;
}

const MIME_BY_EXT = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.json': 'application/json',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

async function runSuite(base) {
  const url = (p) => `${base}${p}`;
  const shellMarker = 'id="root"';

  // 1. Every valid route: direct, query, trailing slash, HEAD.
  for (const route of routes) {
    await check(`route ${route.path}`, url(route.path), {
      status: 200,
      contentTypeIncludes: 'text/html',
      bodyIncludes: shellMarker,
    });
    const withQuery = route.path === '/' ? '/?utm_source=test' : `${route.path}?utm_source=test&lang=en`;
    await check(`route ${withQuery}`, url(withQuery), {
      status: 200,
      contentTypeIncludes: 'text/html',
      bodyIncludes: shellMarker,
    });
    if (route.path !== '/') {
      await check(`route ${route.path}/`, url(`${route.path}/`), {
        status: 200,
        contentTypeIncludes: 'text/html',
        bodyIncludes: shellMarker,
      });
    }
    await check(`HEAD ${route.path}`, url(route.path), { method: 'HEAD', status: 200 });
  }

  // 2. Shell aliases.
  for (const alias of ['/index', '/index.html']) {
    await check(`alias ${alias}`, url(alias), {
      status: 200,
      contentTypeIncludes: 'text/html',
      bodyIncludes: shellMarker,
    });
  }

  // 3. Unknown routes must be genuine 404s, still able to render the 404 page.
  const unknownRoutes = [
    '/this-route-does-not-exist',
    '/does-not-exist/nested/deep',
    '/production/not-a-real-film',
    '/production',
    '/television/extra',
    '/television-films',
    '/PRODUCTION/backrooms',
  ];
  for (const unknown of unknownRoutes) {
    await check(`404 ${unknown}`, url(unknown), {
      status: 404,
      contentTypeIncludes: 'text/html',
      bodyIncludes: shellMarker,
    });
  }
  await check('404 unknown route with query', url('/nope?x=1'), { status: 404 });
  await check('404 unknown route with trailing slash', url('/nope/'), { status: 404 });

  // 4. Missing assets must be 404 and must never receive the app shell.
  const missingAssets = [
    ['/images/definitely-missing.png', 'image/*'],
    ['/assets/missing-chunk.js', 'text/javascript'],
    ['/scripts/missing.js', 'text/javascript'],
    ['/styles/missing.css', 'text/css'],
    ['/fonts/missing-font.woff2', 'font/woff2'],
    ['/media/films/nope/disc.webp', 'image/webp'],
  ];
  for (const [assetPath, accept] of missingAssets) {
    const record = await check(`missing asset ${assetPath}`, url(assetPath), {
      status: 404,
      accept,
      bodyExcludes: shellMarker,
    });
    if (record.contentType && record.contentType.includes('text/html') && !record.ok) {
      record.details.push('HTML document served for a missing asset');
    }
  }

  // 5. Every locally referenced asset loads with the correct MIME type.
  const assets = [...scanLocalAssets().keys()].sort();
  for (const assetPath of assets) {
    const ext = path.extname(assetPath).toLowerCase();
    await check(`asset ${assetPath}`, url(assetPath), {
      status: 200,
      accept: '*/*',
      contentTypeIncludes: MIME_BY_EXT[ext] ?? '',
    });
  }

  // 6. Every internal navigation target in the data must be a real route, so
  //    client-side navigation can never land on a 404 through a broken link.
  const dataSource = fs.readFileSync(path.join(ROOT, 'src/data/productions.ts'), 'utf8');
  const detailUrls = [...dataSource.matchAll(/"detailUrl":\s*"([^"]+)"/g)].map((m) => m[1]);
  const linkRecord = { name: 'internal links', ok: true, details: [] };
  if (detailUrls.length !== productions.length) {
    linkRecord.ok = false;
    linkRecord.details.push(
      `found ${detailUrls.length} gallery detail links for ${productions.length} productions`
    );
  }
  for (const href of [...new Set(detailUrls)]) {
    if (!routes.some((route) => route.path === href)) {
      linkRecord.ok = false;
      linkRecord.details.push(`${href} is linked but is not a valid route`);
      continue;
    }
    const res = await fetch(url(href), { redirect: 'manual', headers: { accept: 'text/html' } });
    if (res.status !== 200) {
      linkRecord.ok = false;
      linkRecord.details.push(`${href} -> ${res.status}`);
    }
  }
  results.push(linkRecord);

  // 7. Production manifest, when present, must match the source data.
  const manifestPath = path.join(DIST, 'routes.json');
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const manifestRoutes = new Map(manifest.routes.map((r) => [r.path, r]));
    const record = { name: 'routes.json manifest', ok: true, details: [] };
    if (manifestRoutes.size !== routes.length) {
      record.ok = false;
      record.details.push(`manifest has ${manifestRoutes.size} routes, expected ${routes.length}`);
    }
    for (const route of routes) {
      const entry = manifestRoutes.get(route.path);
      if (!entry) {
        record.ok = false;
        record.details.push(`missing ${route.path}`);
        continue;
      }
      if (entry.title !== route.title) {
        record.ok = false;
        record.details.push(`${route.path}: title "${entry.title}" != "${route.title}"`);
      }
    }
    results.push(record);
  }
}

/* ---------------------------------------------------------------- */
/* Server lifecycle                                                  */
/* ---------------------------------------------------------------- */

let child = null;

async function waitForServer(base, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(base, { redirect: 'manual' });
      if (res.status > 0) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
  return false;
}

async function main() {
  let base = BASE;
  if (!base) {
    if (!fs.existsSync(path.join(DIST, 'index.html'))) {
      console.error('dist/index.html not found. Run `npm run build` first, or pass --base <url>.');
      process.exit(1);
    }
    child = spawn(process.execPath, [path.join(ROOT, 'server.mjs')], {
      cwd: ROOT,
      env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let serverLog = '';
    child.stdout.on('data', (chunk) => {
      serverLog += chunk;
    });
    child.stderr.on('data', (chunk) => {
      serverLog += chunk;
    });
    base = `http://127.0.0.1:${PORT}`;
    const ready = await waitForServer(base);
    if (!ready) {
      console.error(`server did not start on ${base}\n${serverLog}`);
      child.kill('SIGTERM');
      process.exit(1);
    }
  }

  await runSuite(base);

  const failed = results.filter((r) => !r.ok);
  if (JSON_OUT) {
    console.log(JSON.stringify({ base, total: results.length, failed: failed.length, results }, null, 2));
  } else {
    console.log(`Route + asset tests against ${base}`);
    console.log(`  checks: ${results.length}   passed: ${results.length - failed.length}   failed: ${failed.length}`);
    const routeChecks = results.filter((r) => r.name.startsWith('route /') && r.method !== 'HEAD');
    console.log(`  valid routes verified: ${new Set(routeChecks.map((r) => r.path.split('?')[0].replace(/\/$/, ''))).size}`);
    if (failed.length) {
      console.log('\nFAILURES');
      for (const record of failed) {
        console.log(`  ✗ ${record.name} -> ${record.status ?? 'n/a'} ${record.contentType ?? ''}`);
        for (const detail of record.details) console.log(`      ${detail}`);
      }
    } else {
      console.log('  ✓ all route, 404 and asset checks passed');
    }
  }

  if (child) child.kill('SIGTERM');
  process.exit(failed.length ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  if (child) child.kill('SIGTERM');
  process.exit(1);
});
