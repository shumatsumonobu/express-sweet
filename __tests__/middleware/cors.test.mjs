import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

useFixture('cors-enabled');
const app = await startApp();
after(() => app.close());

const origin = 'https://client.example.com';

test('the request origin is echoed in Access-Control-Allow-Origin', async () => {
  const res = await fetch(`${app.url}/api`, {headers: {origin}});
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('access-control-allow-origin'), origin);
});

test('CORS headers allow the listed methods and request headers, but not cookies by default', async () => {
  const res = await fetch(`${app.url}/api`, {headers: {origin}});
  assert.equal(res.headers.get('access-control-allow-credentials'), null);
  assert.equal(res.headers.get('access-control-allow-methods'), 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  const allowed = res.headers.get('access-control-allow-headers').split(', ');
  for (const name of ['X-Requested-With', 'X-HTTP-Method-Override', 'Content-Type', 'Accept', 'Authorization',
    'Cache-Control', 'If-None-Match', 'If-Modified-Since', 'Range', 'X-CSRF-Token'])
    assert.ok(allowed.includes(name), `${name} missing from ${allowed}`);
});

test('a preflight OPTIONS request is answered with 200 before reaching the route', async () => {
  const res = await fetch(`${app.url}/api`, {
    method: 'OPTIONS',
    headers: {origin, 'access-control-request-method': 'PUT'},
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-reached-route'), null);
  assert.equal(res.headers.get('access-control-allow-origin'), origin);
  assert.equal(await res.text(), '');
});

test('a preflight OPTIONS request to an unknown URL is also answered with 200', async () => {
  const res = await fetch(`${app.url}/no-such-route`, {method: 'OPTIONS', headers: {origin}});
  assert.equal(res.status, 200);
});

test('CORS headers are also set on 404 responses', async () => {
  const res = await fetch(`${app.url}/no-such-route`, {headers: {origin}});
  assert.equal(res.status, 404);
  assert.equal(res.headers.get('access-control-allow-origin'), origin);
});

test('a request without an Origin header gets no Access-Control-Allow-Origin header', async () => {
  const res = await fetch(`${app.url}/api`);
  assert.equal(res.headers.get('access-control-allow-origin'), null);
});

test('every response varies on Origin', async () => {
  const withOrigin = await fetch(`${app.url}/api`, {headers: {origin}});
  assert.match(withOrigin.headers.get('vary'), /\bOrigin\b/);
  const withoutOrigin = await fetch(`${app.url}/api`);
  assert.match(withoutOrigin.headers.get('vary'), /\bOrigin\b/);
});
