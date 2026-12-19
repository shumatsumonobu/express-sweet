import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

useFixture('error-hook');
const app = await startApp();
after(() => app.close());

const originalError = console.error;
console.error = () => {};
after(() => console.error = originalError);

const lastError = () => globalThis.errorHookErrors.at(-1);

test('hook_handle_error receives a 404 error for an unknown URL and can render a view', async () => {
  const res = await fetch(`${app.url}/missing/page`);
  assert.equal(res.status, 404);
  assert.equal(await res.text(), '<layout><h1>Not found: /missing/page</h1></layout>');
  assert.equal(lastError().status, 404);
});

test('hook_handle_error receives the error thrown by a route', async () => {
  const res = await fetch(`${app.url}/fail`);
  assert.equal(res.status, 500);
  assert.equal(await res.text(), '<layout><h1>Error: route failed</h1></layout>');
  assert.equal(lastError().message, 'route failed');
});

test('hook_handle_error receives the status set on the error', async () => {
  const res = await fetch(`${app.url}/fail/forbidden`);
  assert.equal(res.status, 403);
  assert.equal(lastError().status, 403);
});

test('hook_handle_error can answer AJAX requests with JSON', async () => {
  const res = await fetch(`${app.url}/fail`, {headers: {'x-requested-with': 'XMLHttpRequest'}});
  assert.equal(res.status, 500);
  assert.deepEqual(await res.json(), {status: 500, message: 'route failed'});
});

test('an error passed to next() by the hook falls through to the Express final handler', async () => {
  const res = await fetch(`${app.url}/fail/forbidden?next=1`);
  assert.equal(res.status, 403);
});

test('an error thrown by the hook itself results in 500', async () => {
  const res = await fetch(`${app.url}/fail/forbidden?hookfail=1`);
  assert.equal(res.status, 500);
});

test('an async hook_handle_error can answer after awaiting', async () => {
  const res = await fetch(`${app.url}/fail/forbidden?asyncok=1`);
  assert.equal(res.status, 403);
  assert.deepEqual(await res.json(), {async: true, status: 403});
});

test('an async hook_handle_error that rejects results in 500 instead of a hanging request', async () => {
  const res = await fetch(`${app.url}/fail/forbidden?asyncfail=1`, {signal: AbortSignal.timeout(5000)});
  assert.equal(res.status, 500);
});
