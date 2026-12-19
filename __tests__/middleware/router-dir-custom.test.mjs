import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

// config/config.js sets router_dir to <cwd>/handlers, a directory not named "routes".
useFixture('router-dir-custom');
const app = await startApp();
after(() => app.close());

test('route files are loaded from a router_dir that is not named "routes"', async () => {
  const res = await fetch(`${app.url}/ping`);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'pong');
});

test('subdirectories of a router_dir not named "routes" become URL path segments', async () => {
  const res = await fetch(`${app.url}/api/status`);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'api status');
});
