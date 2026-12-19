import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

useFixture('auth-disabled');
const app = await startApp();
after(() => app.close());

test('with enabled: false, routes are reachable without logging in', async () => {
  const res = await fetch(`${app.url}/dashboard`, {redirect: 'manual'});
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.user, null);
});

test('with enabled: false, AJAX requests are not rejected with 401', async () => {
  const res = await fetch(`${app.url}/dashboard`, {
    redirect: 'manual',
    headers: {'x-requested-with': 'XMLHttpRequest'},
  });
  assert.equal(res.status, 200);
});

test('with enabled: false, no session cookie is issued and no auth hook runs', async () => {
  const res = await fetch(`${app.url}/dashboard`, {redirect: 'manual'});
  assert.deepEqual(res.headers.getSetCookie(), []);
  assert.equal(globalThis.authHookCalls, 0);
});

test('with enabled: false, the beforeRender hook from config/view.js still runs', async () => {
  const body = await (await fetch(`${app.url}/dashboard`)).json();
  assert.equal(body.beforeRenderRan, true);
});
