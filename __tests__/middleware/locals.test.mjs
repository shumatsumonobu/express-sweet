import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {useFixture, startApp} from '../lib/sweet.mjs';

useFixture('locals-basic');
const app = await startApp();
after(() => app.close());

/** Sends a GET with a raw Host header, which fetch() does not allow. */
function rawGet(url, headers) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, {headers}, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({status: res.statusCode, body}));
    });
    req.on('error', reject);
  });
}

test('baseUrl is the origin of the request', async () => {
  const res = await fetch(`${app.url}/probe`);
  assert.deepEqual(await res.json(), {baseUrl: app.url, currentPath: '/probe'});
});

test('baseUrl uses the Host header', async () => {
  const {body} = await rawGet(`${app.url}/probe`, {host: 'www.example.com:8080'});
  assert.equal(JSON.parse(body).baseUrl, 'http://www.example.com:8080');
});

test('baseUrl uses the protocol from X-Forwarded-Proto', async () => {
  const {body} = await rawGet(`${app.url}/probe`, {host: 'www.example.com', 'x-forwarded-proto': 'https'});
  assert.equal(JSON.parse(body).baseUrl, 'https://www.example.com');
});

test('currentPath excludes the query string', async () => {
  const res = await fetch(`${app.url}/probe?page=2&sort=name`);
  assert.equal((await res.json()).currentPath, '/probe');
});

test('baseUrl and currentPath are available in views', async () => {
  const res = await fetch(`${app.url}/nested/page?x=1`);
  assert.equal(await res.text(), `${app.url}|/nested/page`);
});

test('an invalid Host header leaves baseUrl undefined and still sets currentPath', async () => {
  const {status, body} = await rawGet(`${app.url}/probe?x=1`, {host: 'bad host'});
  assert.equal(status, 200);
  assert.deepEqual(JSON.parse(body), {baseUrl: null, currentPath: '/probe'});
});

test('currentPath in a view belongs to the request being rendered, even when requests overlap', async () => {
    const arrived = new Promise(resolve => globalThis.localsSlowArrived = resolve);
    const slow = fetch(`${app.url}/probe/slow`);
    await arrived;
    await fetch(`${app.url}/nested/page`);
    globalThis.localsSlowRelease();
    assert.equal(await (await slow).text(), `${app.url}|/probe/slow`);
  });
