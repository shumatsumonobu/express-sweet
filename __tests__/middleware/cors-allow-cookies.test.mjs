import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

// Mount every fixture up front; each app keeps the config it was mounted with.
useFixture('cors-cookies-list');
const list = await startApp();
useFixture('cors-cookies-function');
const fn = await startApp();
useFixture('cors-cookies-all');
const all = await startApp();
after(() => Promise.all([list.close(), fn.close(), all.close()]));

async function credentialsFor(app, origin, init = {}) {
  const res = await fetch(`${app.url}/api`, {...init, headers: {origin, ...init.headers}});
  return {
    allowOrigin: res.headers.get('access-control-allow-origin'),
    credentials: res.headers.get('access-control-allow-credentials'),
  };
}

test('a listed origin string gets Access-Control-Allow-Credentials', async () => {
  const {allowOrigin, credentials} = await credentialsFor(list, 'https://app.example.com');
  assert.equal(allowOrigin, 'https://app.example.com');
  assert.equal(credentials, 'true');
});

test('a string entry matches the whole origin only', async () => {
  assert.equal((await credentialsFor(list, 'https://app.example.com.evil.test')).credentials, null);
  assert.equal((await credentialsFor(list, 'http://app.example.com')).credentials, null);
});

test('an origin matching a listed RegExp gets credentials on every request, even with the g flag', async () => {
  for (let i = 0; i < 3; i++)
    assert.equal((await credentialsFor(list, 'https://shop.example.org')).credentials, 'true', `request ${i + 1}`);
});

test('an unlisted origin is still allowed, but without credentials', async () => {
  const {allowOrigin, credentials} = await credentialsFor(list, 'https://evil.test');
  assert.equal(allowOrigin, 'https://evil.test');
  assert.equal(credentials, null);
});

test('a preflight from a listed origin gets credentials, one from an unlisted origin does not', async () => {
  const preflight = {method: 'OPTIONS', headers: {'access-control-request-method': 'PUT'}};
  assert.equal((await credentialsFor(list, 'https://app.example.com', preflight)).credentials, 'true');
  assert.equal((await credentialsFor(list, 'https://evil.test', preflight)).credentials, null);
});

test('a request without an Origin header gets no credentials header', async () => {
  const res = await fetch(`${list.url}/api`);
  assert.equal(res.headers.get('access-control-allow-credentials'), null);
});

test('an async function decides per origin', async () => {
  assert.equal((await credentialsFor(fn, 'https://app.example.net')).credentials, 'true');
  assert.equal((await credentialsFor(fn, 'https://evil.test')).credentials, null);
});

test('true allows credentials for every origin', async () => {
  assert.equal((await credentialsFor(all, 'https://evil.test')).credentials, 'true');
  assert.equal((await credentialsFor(all, 'https://app.example.com')).credentials, 'true');
});
