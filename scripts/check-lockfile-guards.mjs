// Fails when bun.lock resolves a package version with a known vulnerability.
import { readFileSync } from 'node:fs';

const MINIMUM_VERSIONS = {
  // CVE-2026-140238: node-tar path traversal, fixed in 8.0.0.
  tar: [8, 0, 0],
};

const lockfile = readFileSync(new URL('../bun.lock', import.meta.url), 'utf8');
const failures = [];

for (const [name, minimum] of Object.entries(MINIMUM_VERSIONS)) {
  const pattern = new RegExp(`\\["${name}@(\\d+)\\.(\\d+)\\.(\\d+)[^"]*"`, 'g');
  const resolved = [...lockfile.matchAll(pattern)].map((m) => m.slice(1, 4).map(Number));
  if (resolved.length === 0) {
    failures.push(`${name}: not found in bun.lock`);
  }
  for (const version of resolved) {
    const diff = version.map((part, i) => part - minimum[i]).find((d) => d !== 0) ?? 0;
    if (diff < 0) {
      failures.push(`${name}@${version.join('.')} is below ${minimum.join('.')}`);
    }
  }
}

if (failures.length > 0) {
  console.error(`bun.lock guard failed:\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log(`bun.lock guard passed: ${Object.keys(MINIMUM_VERSIONS).join(', ')}`);
