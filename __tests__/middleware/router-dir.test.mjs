import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

// config/config.js sets router_dir to <cwd>/src/routes. The fixture also has a
// routes/ directory at the top that must be ignored.
useFixture('router-dir');
const app = await startApp();
after(() => app.close());

test('route files are loaded from router_dir', async () => {
  const res = await fetch(`${app.url}/ping`);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'pong');
});

test('subdirectories of router_dir become URL path segments', async () => {
  const res = await fetch(`${app.url}/api/status`);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'api status');
});

test('the default routes/ directory is not loaded when router_dir points elsewhere', async () => {
  const res = await fetch(`${app.url}/decoy`);
  assert.equal(res.status, 404);
});
