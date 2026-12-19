import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp, createClient} from '../lib/sweet.mjs';

useFixture('auth-hooks');
const app = await startApp();
after(() => app.close());

function form(fields) {
  return {
    method: 'POST',
    headers: {'content-type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams(fields).toString(),
  };
}

test('a failure_redirect function decides where unauthenticated requests are redirected', async () => {
  const user = await fetch(`${app.url}/home`, {redirect: 'manual'});
  assert.equal(user.status, 302);
  assert.equal(user.headers.get('location'), '/signin?reason=auth');

  const admin = await fetch(`${app.url}/admin/panel`, {redirect: 'manual'});
  assert.equal(admin.status, 302);
  assert.equal(admin.headers.get('location'), '/admin/signin?reason=auth');
});

test('the login page is matched by path, ignoring the query string of failure_redirect', async () => {
  const res = await fetch(`${app.url}/signin`, {redirect: 'manual'});
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'signin page /signin');

  const admin = await fetch(`${app.url}/admin/signin?reason=auth`, {redirect: 'manual'});
  assert.equal(admin.status, 200);
});

test('the default username and password field names are "username" and "password"', async () => {
  const client = createClient(app.url);
  const res = await client('/signin', form({username: 'bob', password: 'bob-pass'}));
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/home');
});

test('an async authenticate_user rejecting the credentials leads to Authentication.failureRedirect()', async () => {
  const res = await fetch(`${app.url}/admin/signin`, {...form({username: 'bob', password: 'wrong'}), redirect: 'manual'});
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/admin/signin?reason=auth');
});

test('an async subscribe_user provides req.user on every request', async () => {
  const client = createClient(app.url);
  await client('/signin', form({username: 'bob', password: 'bob-pass'}));

  const first = await (await client('/home')).json();
  const second = await (await client('/admin/panel')).json();
  assert.equal(first.user.id, 'u-1');
  assert.equal(first.user.name, 'Bob');
  assert.equal(second.user.id, 'u-1');
  assert.ok(second.user.subscribeCount > first.user.subscribeCount, 'subscribe_user runs again for each request');
});

test('the session cookie is HttpOnly by default', async () => {
  const res = await fetch(`${app.url}/signin`, {...form({username: 'bob', password: 'bob-pass'}), redirect: 'manual'});
  const [cookie] = res.headers.getSetCookie();
  assert.match(cookie, /^sweet\.auth-hooks\.sid=/);
  assert.match(cookie, /;\s*HttpOnly/i);
});

test('the session cookie expires after 24 hours by default', async () => {
  const res = await fetch(`${app.url}/signin`, {...form({username: 'bob', password: 'bob-pass'}), redirect: 'manual'});
  const [cookie] = res.headers.getSetCookie();
  const expires = new Date(cookie.match(/;\s*Expires=([^;]+)/i)[1]).getTime();
  assert.ok(Math.abs(expires - (Date.now() + 24 * 3600000)) < 60000, `Expires is about 24 hours ahead: ${cookie}`);
});
