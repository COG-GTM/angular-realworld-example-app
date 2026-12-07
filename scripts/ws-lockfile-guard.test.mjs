// Regression guard for CVE-2026-140009 (ws memory exhaustion).
// Run with: bun run test:lockfile
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const FIXED = { 5: [5, 2, 8], 6: [6, 2, 7], 7: [7, 5, 14], 8: [8, 23, 0] };
const LATEST_PATCHED_MAJOR = 8;

function assertPatched(version) {
  const [major, minor, patch] = version.split('.').map(Number);
  if (major > LATEST_PATCHED_MAJOR) return;
  const fixed = FIXED[major];
  assert.ok(fixed, `ws@${version} is on a major line with no fix for CVE-2026-140009`);
  assert.ok(
    minor > fixed[1] || (minor === fixed[1] && patch >= fixed[2]),
    `ws@${version} is vulnerable to CVE-2026-140009; upgrade to >= ${fixed.join('.')}`,
  );
}

test('every ws version resolved in bun.lock is patched', () => {
  const lockfile = readFileSync(new URL('../bun.lock', import.meta.url), 'utf8');
  const versions = [...lockfile.matchAll(/"ws@(\d+\.\d+\.\d+)"/g)].map(m => m[1]);
  assert.ok(versions.length > 0, 'expected bun.lock to resolve ws');
  versions.forEach(assertPatched);
});

test('installed ws is patched', () => {
  const require = createRequire(import.meta.url);
  assertPatched(require('ws/package.json').version);
});
