/**
 * Automated accessibility scanning (axe-core) with an explicit, reviewed list
 * of known findings.
 *
 * Policy — the scan is a ratchet, never a rubber stamp:
 *   • Every WCAG 2.0/2.1/2.2 A and AA rule plus axe best-practices is run.
 *   • A violation that is not listed in KNOWN_FINDINGS fails the test.
 *   • A listed finding that no longer occurs ALSO fails the test, so the list
 *     can only shrink and can never hide a fixed-then-regressed problem.
 *   • Nothing is disabled or excluded from the scan.
 * KNOWN_FINDINGS documents real defects of the accepted implementation that
 * this testing phase is not allowed to change (protected markup/runtime).
 * They are reported in docs/TESTING_AUDIT.md; each needs a product decision.
 */
import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

export type ScanState =
  | 'films'
  | 'television'
  | 'production'
  | 'not-found'
  | 'films-dropdown-open'
  | 'production-trailer-open';

export interface Finding {
  rule: string;
  impact: string;
  /** Number of affected elements. */
  nodes: number;
  /** First affected elements, for the failure message. */
  targets: string[];
  help: string;
}

const SPLIT_TEXT_FINDING =
  'WCAG 4.1.2. The runtime splits gallery text (starring line, review quotes) into animated ' +
  'fragments and puts the original text in aria-label on a <p>, an element whose role does not ' +
  'allow aria-label. Only present with animations enabled (not under reduced motion). ' +
  'Needs a runtime change (e.g. role="text"/visually-hidden copy).';

/** rule id → why it is accepted for now. Keyed by scan state. */
export const KNOWN_FINDINGS: Record<ScanState, Record<string, string>> = {
  films: {
    'aria-prohibited-attr': SPLIT_TEXT_FINDING,
  },
  television: {
    'aria-prohibited-attr': SPLIT_TEXT_FINDING,
  },
  production: {
    'label-content-name-mismatch':
      'WCAG 2.5.3. The next-production shelf link (.scroll-to__credit) gets an aria-label from ' +
      'the protected runtime that does not contain its visible text. Needs a runtime change.',
  },
  'not-found': {
    'link-name':
      'WCAG 2.4.4 / 4.1.2. The A24 logo link has no accessible name on the 404 page: the runtime ' +
      'adds aria-label="A24 home" only where the Index dropdown exists, and Navbar.tsx renders ' +
      'none. Fix: a static aria-label on the logo link in Navbar.tsx.',
  },
  'films-dropdown-open': {},
  'production-trailer-open': {},
};

export const AXE_TAGS = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22aa',
  'best-practice',
];

/** Where the raw findings of the last run are written, one JSON file per state. */
export const FINDINGS_DIR = path.resolve('test-results', 'a11y-findings');

export async function scan(page: Page, state: ScanState): Promise<Finding[]> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const findings = results.violations
    .map((violation) => ({
      rule: violation.id,
      impact: violation.impact ?? 'unknown',
      nodes: violation.nodes.length,
      targets: violation.nodes.slice(0, 4).map((node) => node.target.join(' ')),
      help: violation.help,
    }))
    .sort((a, b) => a.rule.localeCompare(b.rule));
  // Keep the evidence: the full list is useful when reviewing a failure or
  // updating docs/TESTING_AUDIT.md, whether or not the test passes.
  fs.mkdirSync(FINDINGS_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(FINDINGS_DIR, `${state}.json`),
    JSON.stringify({ url: page.url(), rulesPassed: results.passes.length, findings }, null, 2)
  );
  return findings;
}

export interface Comparison {
  /** Violations found that are not documented. */
  unexpected: Finding[];
  /** Documented findings that did not occur (list must be updated). */
  resolved: string[];
}

export function compareWithKnown(state: ScanState, findings: Finding[]): Comparison {
  const known = KNOWN_FINDINGS[state];
  const found = new Set(findings.map((finding) => finding.rule));
  return {
    unexpected: findings.filter((finding) => !(finding.rule in known)),
    resolved: Object.keys(known).filter((rule) => !found.has(rule)),
  };
}
