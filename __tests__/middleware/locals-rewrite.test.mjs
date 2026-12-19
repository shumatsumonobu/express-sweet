import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {useFixture, startApp} from '../lib/sweet.mjs';

useFixture('locals-rewrite');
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

test('rewrite_base_url transforms baseUrl', async () => {
  const res = await fetch(`${app.url}/probe`);
  assert.equal((await res.json()).baseUrl, `${app.url}/admin`);
  assert.equal(globalThis.localsRewriteArgs.at(-1), app.url);
});

test('rewrite_base_url receives undefined for an invalid Host header and can supply a fallback', async () => {
  const {body} = await rawGet(`${app.url}/probe`, {host: 'bad host'});
  assert.equal(JSON.parse(body).baseUrl, 'http://fallback.example.com');
  assert.equal(globalThis.localsRewriteArgs.at(-1), undefined);
});

test('rewrite_base_url does not change currentPath', async () => {
  const res = await fetch(`${app.url}/probe?x=1`);
  assert.equal((await res.json()).currentPath, '/probe');
});
