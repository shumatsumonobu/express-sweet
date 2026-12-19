import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

useFixture('router-basic');
// Case-sensitive routing makes the lowercase conversion of file names observable;
// Express matches paths case-insensitively by default.
const app = await startApp({beforeMount: app => app.set('case sensitive routing', true)});
after(() => app.close());

async function request(pathname, init) {
  const res = await fetch(`${app.url}${pathname}`, {redirect: 'manual', ...init});
  return {status: res.status, body: res.status < 400 ? await res.text() : null};
}

function json(method, body) {
  return {method, headers: {'content-type': 'application/json'}, body: JSON.stringify(body)};
}

test('routes/<name>.js is served at /<name>', async () => {
  assert.deepEqual(await request('/hello'), {status: 200, body: 'hello'});
});

test('files in subdirectories are served under the directory path', async () => {
  assert.deepEqual(await request('/api/users'), {status: 200, body: '{"action":"list"}'});
});

test('deeply nested subdirectories are served under the full path', async () => {
  assert.deepEqual(await request('/api/v1/deep/item'), {status: 200, body: 'deep item'});
});

test('file names are converted to lowercase in the URL', async () => {
  assert.deepEqual(await request('/userprofile'), {status: 200, body: 'userprofile'});
  assert.equal((await request('/UserProfile')).status, 404);
});

test('default_router is served at its own URL and at /', async () => {
  assert.deepEqual(await request('/home'), {status: 200, body: 'home'});
  assert.deepEqual(await request('/'), {status: 200, body: 'home'});
});

test('route parameters are passed to the handlers', async () => {
  assert.deepEqual(JSON.parse((await request('/api/users/42')).body), {action: 'show', id: '42'});
  assert.deepEqual(
    JSON.parse((await request('/api/users/7/posts/99')).body),
    {action: 'post', id: '7', postId: '99'},
  );
});

test('each HTTP method reaches its own handler', async () => {
  const created = await request('/api/users', json('POST', {name: 'Alice'}));
  assert.equal(created.status, 201);
  assert.deepEqual(JSON.parse(created.body), {action: 'create', body: {name: 'Alice'}});

  assert.deepEqual(
    JSON.parse((await request('/api/users/3', json('PUT', {name: 'Bob'}))).body),
    {action: 'update', id: '3', body: {name: 'Bob'}},
  );
  assert.deepEqual(JSON.parse((await request('/api/users/3', {method: 'PATCH'})).body), {action: 'patch', id: '3'});
  assert.deepEqual(JSON.parse((await request('/api/users/3', {method: 'DELETE'})).body), {action: 'delete', id: '3'});
});

test('a method with no handler on the route returns 404', async () => {
  assert.equal((await request('/hello', {method: 'POST'})).status, 404);
});

test('files without the .js extension in routes/ are not mounted', async () => {
  for (const pathname of ['/notes', '/data', '/module', '/common'])
    assert.equal((await request(pathname)).status, 404, pathname);
});

test('an unknown URL returns 404', async () => {
  assert.equal((await request('/api/nothing')).status, 404);
});
