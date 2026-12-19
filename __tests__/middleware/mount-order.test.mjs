import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

const savedHookValue = process.env.MOUNT_ORDER_FROM_HOOK;
after(() => {
  if (savedHookValue === undefined)
    delete process.env.MOUNT_ORDER_FROM_HOOK;
  else
    process.env.MOUNT_ORDER_FROM_HOOK = savedHookValue;
});

globalThis.mountOrder = [];
useFixture('mount-order');
const app = await startApp();
after(() => app.close());

test('mount() runs the env hook, then loads logging, view and route files in that order', () => {
  assert.deepEqual(globalThis.mountOrder,
    ['hook_after_env_load', 'config/logging.js', 'config/view.js', 'routes/probe.js']);
});

test('a value set by hook_after_env_load is visible to config files loaded later', async () => {
  const res = await fetch(`${app.url}/probe`, {method: 'POST'});
  assert.equal((await res.json()).fromHook, 'hook-value');
});

test('body parsing, cookies, CORS, locals and beforeRender all run before the route', async () => {
  const origin = 'https://client.example.com';
  const res = await fetch(`${app.url}/probe`, {
    method: 'POST',
    headers: {'content-type': 'application/json', cookie: 'c=1', origin},
    body: JSON.stringify({a: 1}),
  });
  assert.deepEqual(await res.json(), {
    body: {a: 1},
    cookies: {c: '1'},
    allowOrigin: origin,
    currentPath: '/probe',
    fromHook: 'hook-value',
    beforeRenderSaw: {body: {a: 1}, currentPath: '/probe'},
  });
});

test('a file in public/ takes precedence over a route with the same URL', async () => {
  const res = await fetch(`${app.url}/shadow`);
  assert.equal(await res.text(), 'from public');
});
