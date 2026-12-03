#!/usr/bin/env node
// A disposable copy exercises the real build, server, runtime and browser.
// It never edits the working tree or its authoritative catalog.
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temp = mkdtempSync(path.join(tmpdir(), 'category-acceptance-'));
const excluded = new Set(['.git', 'node_modules', 'dist', 'test-results', 'playwright-report']);
function run(command, args) {
  const result = spawnSync(command, args, { cwd: temp, stdio: 'inherit', timeout: 600_000 });
  if (result.error || result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed: ${result.error || result.status}`);
}
try {
  cpSync(root, temp, { recursive: true, filter: (src) => src === root || !excluded.has(path.relative(root, src).split(path.sep)[0]) });
  symlinkSync(path.join(root, 'node_modules'), path.join(temp, 'node_modules'), 'dir');
  const configPath = path.join(temp, 'src/data/siteConfig.ts');
  const dataPath = path.join(temp, 'src/data/productions.ts');
  const originalConfig = readFileSync(configPath, 'utf8');
  const originalData = readFileSync(dataPath, 'utf8');
  const replaceOnce = (text, before, after) => {
    if (text.split(before).length !== 2) throw new Error(`fixture anchor missing or ambiguous: ${before}`);
    return text.replace(before, after);
  };
  let fixtureConfig = replaceOnce(originalConfig, "brandName: 'A24',", "brandName: 'Test Studio',");
  fixtureConfig = replaceOnce(fixtureConfig, "homeCategoryId: 'films',", "homeCategoryId: 'shorts',");
  fixtureConfig = replaceOnce(fixtureConfig,
    "keyboardHelp: 'Use the left and right arrow keys to browse films. Press Enter to open the film in front, or Space to flip the disc over.'",
    "keyboardHelp: 'Use arrow keys to browse projects.'");
  fixtureConfig = replaceOnce(fixtureConfig, "offline: 'OFFLINE',", "offline: 'NOT AVAILABLE',");
  fixtureConfig = replaceOnce(fixtureConfig, "offlineHeading: 'EXTERNAL STREAM UNAVAILABLE OFFLINE',", "offlineHeading: 'STREAM IS UNAVAILABLE',");
  fixtureConfig = replaceOnce(fixtureConfig, 'additionalCategories: [] as CategoryDefinition[],',
    "additionalCategories: [{ id: 'shorts', contentCategory: 'Short', path: '/shorts', label: 'Shorts', navVisible: true, navOrder: 0.5, meta: { title: 'Shorts preview', description: 'A temporary category', ogImage: '/images/a24thumb.png' }, heading: 'Discover Shorts', namespace: 'films' }] as CategoryDefinition[],");
  writeFileSync(configPath, fixtureConfig);
  writeFileSync(dataPath, originalData + "\nPRODUCTIONS.push({ ...PRODUCTIONS[0], id: 'fixture-short', slug: 'fixture-short', title: 'Fixture Short', category: 'Short', metaDescription: 'A temporary project.' });\n");
  cpSync(path.join(temp, 'tests/acceptance/category-fixture.spec.ts'), path.join(temp, 'tests/e2e/category-fixture.spec.ts'));
  run('npm', ['run', 'validate:content']);
  run('npx', ['playwright', 'test', '--project=chromium-desktop', '--workers=1', 'tests/e2e/category-fixture.spec.ts']);
  writeFileSync(configPath, originalConfig);
  writeFileSync(dataPath, originalData);
  cpSync(path.join(temp, 'tests/acceptance/category-removal.spec.ts'), path.join(temp, 'tests/e2e/category-removal.spec.ts'));
  run('npx', ['playwright', 'test', '--project=chromium-desktop', '--workers=1', 'tests/e2e/category-removal.spec.ts']);
  console.log('Category fixture and removal checks passed; working-tree source files were never edited.');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
