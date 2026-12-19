import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

useFixture('minimal');
const app = await startApp();
after(() => app.close());

// The default handler logs every error with console.error. Silence it here.
const originalError = console.error;
console.error = () => {};
after(() => console.error = originalError);

test('an unknown URL returns 404 with an empty body', async () => {
  const res = await fetch(`${app.url}/no-such-page`);
  assert.equal(res.status, 404);
  assert.equal(await res.text(), '');
});

test('an error thrown in a route returns 500 with an empty body', async () => {
  const res = await fetch(`${app.url}/boom`);
  assert.equal(res.status, 500);
  assert.equal(await res.text(), '');
});

test('a rejected promise in an async route returns 500', async () => {
  const res = await fetch(`${app.url}/boom/async`);
  assert.equal(res.status, 500);
});

test('the status of the error is used as the response status', async () => {
  const res = await fetch(`${app.url}/boom/status`);
  assert.equal(res.status, 418);
});

test('the default handler sends an empty body for AJAX and JSON requests too', async () => {
  const res = await fetch(`${app.url}/no-such-page`, {
    headers: {'x-requested-with': 'XMLHttpRequest', accept: 'application/json'},
  });
  assert.equal(res.status, 404);
  assert.equal(await res.text(), '');
});

test('an error after the response has started closes the connection instead of leaving it open', async () => {
  const res = await fetch(`${app.url}/boom/midstream`, {signal: AbortSignal.timeout(5000)});
  assert.equal(res.status, 200);
  // The body ends, cut short or not, well before the 5 second timeout.
  const outcome = await res.text().then(() => 'ended', error => error.name);
  assert.notEqual(outcome, 'TimeoutError');
});
