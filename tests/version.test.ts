import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/core/config';

describe('version consistency (PWA must not serve a stale build)', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const sw = readFileSync('public/sw.js', 'utf8');
  it('package.json, config and service-worker cache name agree', () => {
    expect(pkg.version).toBe(CONFIG.appVersion);
    expect(sw).toContain(`infinite-bounce-v${CONFIG.appVersion}`);
  });
  it('service worker takes over immediately and drops old caches', () => {
    expect(sw).toContain('skipWaiting');
    expect(sw).toContain('clients.claim');
    expect(sw).toContain('caches.delete');
  });
});
