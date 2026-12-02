#!/usr/bin/env node
/**
 * Vite dev/preview host allowlist tests.
 *
 *   npm run test:hosts                     # against http://127.0.0.1:3000
 *   npm run test:hosts -- --port 4173      # against the preview server
 *   npm run test:hosts -- --base http://127.0.0.1:3000
 *
 * The servers must already be running (`npm run dev` / `npm run preview`).
 *
 * Asserts that the Host allowlist in vite.config.ts:
 *   - accepts the sandbox preview domain and its subdomains (live preview works)
 *   - accepts localhost and IP literals (Vite allows these inherently)
 *   - rejects unrelated and lookalike hostnames with 403
 */
import http from 'node:http';

const argv = process.argv.slice(2);
const getArg = (name) => {
  const idx = argv.indexOf(name);
  return idx === -1 ? null : argv[idx + 1];
};

const PORT = Number(getArg('--port') || 3000);
const BASE = getArg('--base') || `http://127.0.0.1:${PORT}`;
const SANDBOX_ID = process.env.E2B_SANDBOX_ID || 'sandbox';

function requestWithHost(hostHeader) {
  const { hostname, port } = new URL(BASE);
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname,
        port,
        path: '/',
        method: 'GET',
        headers: { host: hostHeader, accept: 'text/html' },
      },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => resolve({ status: res.statusCode, body }));
      }
    );
    req.on('error', reject);
    req.end();
  });
}

const cases = [
  // Live preview must keep working.
  {
    host: `${PORT}-${SANDBOX_ID}.e2b.app`,
    expected: 200,
    why: 'sandbox preview host (live preview)',
  },
  { host: `4173-${SANDBOX_ID}.e2b.app`, expected: 200, why: 'preview host, other port' },
  { host: 'e2b.app', expected: 200, why: 'preview provider apex (leading-dot rule)' },
  // Local development.
  { host: `localhost:${PORT}`, expected: 200, why: 'localhost' },
  { host: `127.0.0.1:${PORT}`, expected: 200, why: 'IPv4 literal' },
  { host: `[::1]:${PORT}`, expected: 200, why: 'IPv6 literal' },
  // Must be blocked: the allowlist is explicit, not "allow everything".
  { host: 'evil.example.com', expected: 403, why: 'unrelated host' },
  { host: `evil.example.com:${PORT}`, expected: 403, why: 'unrelated host with port' },
  { host: `e2b.app.evil.example.com`, expected: 403, why: 'lookalike suffix' },
  { host: `not-e2b.app.example.org`, expected: 403, why: 'lookalike substring' },
  { host: 'example.com', expected: 403, why: 'bare unrelated host' },
];

const results = [];
for (const testCase of cases) {
  let status;
  try {
    ({ status } = await requestWithHost(testCase.host));
  } catch (error) {
    results.push({ ...testCase, status: 'ERR', ok: false, detail: error.message });
    continue;
  }
  results.push({ ...testCase, status, ok: status === testCase.expected });
}

const failed = results.filter((result) => !result.ok);

console.log(`Host allowlist tests against ${BASE}`);
console.log(`  checks: ${results.length}   passed: ${results.length - failed.length}   failed: ${failed.length}`);
for (const result of results) {
  const mark = result.ok ? '✓' : '✗';
  console.log(
    `  ${mark} ${String(result.status).padEnd(4)} (expected ${result.expected}) ${result.host.padEnd(34)} ${result.why}`
  );
}
if (failed.length) {
  console.error('\nHost allowlist FAILED: live-preview access or host blocking is incorrect.');
  process.exit(1);
}
console.log('\nHost allowlist passed: preview host allowed, foreign hosts rejected with 403.');
