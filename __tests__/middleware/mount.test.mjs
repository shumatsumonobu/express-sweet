import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

const dir = useFixture('minimal');
const app = await startApp({
  beforeMount: app => app.get('/before-mount', (req, res) => res.send('before')),
  afterMount: app => app.get('/after-mount', (req, res) => res.send('after')),
});
after(() => app.close());

const originalError = console.error;
console.error = () => {};
after(() => console.error = originalError);

test('a file in routes/ is served at its file name', async () => {
  const res = await fetch(`${app.url}/hello`);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'hello');
});

test('an unknown URL returns 404', async () => {
  const res = await fetch(`${app.url}/nope`);
  assert.equal(res.status, 404);
});

test('mount() sets global.APP_DIR to the working directory', () => {
  assert.equal(global.APP_DIR, dir);
});

test('mount() marks the environment step as done in global.loadedEnv', () => {
  assert.equal(global.loadedEnv, true);
});

test('mount() works without a config/ directory', async () => {
  const res = await fetch(`${app.url}/hello`);
  assert.equal(res.status, 200);
});

test('CORS headers are not set by default', async () => {
  const res = await fetch(`${app.url}/hello`, {headers: {origin: 'https://client.example.com'}});
  assert.equal(res.headers.get('access-control-allow-origin'), null);
});

test('the default body size limit accepts 50kb and rejects 150kb with 413', async () => {
  const post = size => fetch(`${app.url}/boom`, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({data: 'x'.repeat(size)}),
  });
  assert.equal((await post(50 * 1024)).status, 200);
  assert.equal((await post(150 * 1024)).status, 413);
});

test('a route added to the app before mount() is reachable', async () => {
  const res = await fetch(`${app.url}/before-mount`);
  assert.equal(await res.text(), 'before');
});

// mount() ends with the 404 and error handlers, so routes have to be added
// before it. The mount() JSDoc says so.
test('a route added to the app after mount() is not reached: the 404 handler answers first', async () => {
  const res = await fetch(`${app.url}/after-mount`);
  assert.equal(res.status, 404);
});
