import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

useFixture('upload-disabled');
const app = await startApp();
after(() => app.close());

async function send(method, body, headers) {
  const res = await fetch(`${app.url}/form`, {method, body, headers});
  return {status: res.status, json: await res.json()};
}

test('with upload disabled, multipart text fields are still parsed into req.body', async () => {
  const form = new FormData();
  form.append('title', 'hello');
  form.append('count', '3');
  const {status, json} = await send('POST', form);
  assert.equal(status, 200);
  assert.deepEqual(json, {body: {title: 'hello', count: '3'}, file: null, files: null});
});

test('with upload disabled, multipart parsing applies to every HTTP method', async () => {
  const form = new FormData();
  form.append('title', 'put');
  const {status, json} = await send('PUT', form);
  assert.equal(status, 200);
  assert.deepEqual(json.body, {title: 'put'});
});

test('with upload disabled, a multipart request that carries a file is rejected', async () => {
  const form = new FormData();
  form.append('avatar', new Blob(['x']), 'x.png');
  const {status, json} = await send('POST', form);
  assert.equal(status, 500);
  assert.equal(json.code, 'LIMIT_UNEXPECTED_FILE');
});

test('with upload disabled, resolve_middleware is never called', async () => {
  const form = new FormData();
  form.append('title', 'hello');
  await send('POST', form);
  assert.equal(globalThis.resolveMiddlewareCalls, 0);
});

test('with upload disabled, JSON and URL-encoded requests are unaffected', async () => {
  const json = await send('POST', JSON.stringify({a: 1}), {'content-type': 'application/json'});
  assert.deepEqual(json.json.body, {a: 1});
  const urlencoded = await send('POST', 'a=1', {'content-type': 'application/x-www-form-urlencoded'});
  assert.deepEqual(urlencoded.json.body, {a: '1'});
});
