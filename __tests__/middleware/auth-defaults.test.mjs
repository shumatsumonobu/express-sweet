import {test, after, mock} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp} from '../lib/sweet.mjs';

useFixture('auth-defaults');
// trust proxy lets a request claim HTTPS through X-Forwarded-Proto, so the
// default Secure cookie can be observed over a plain HTTP test server.
const app = await startApp({beforeMount: app => app.set('trust proxy', true)});
after(() => app.close());

function login(headers = {}) {
  return fetch(`${app.url}/login`, {
    method: 'POST',
    redirect: 'manual',
    headers: {'content-type': 'application/x-www-form-urlencoded', ...headers},
    body: new URLSearchParams({username: 'carol', password: 'carol-pass'}).toString(),
  });
}

test('by default the session cookie is named connect.sid and is Secure and HttpOnly', async () => {
  const res = await login({'x-forwarded-proto': 'https'});
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/');
  const [cookie] = res.headers.getSetCookie();
  assert.match(cookie, /^connect\.sid=/);
  assert.match(cookie, /;\s*Secure/i);
  assert.match(cookie, /;\s*HttpOnly/i);
});

test('with the default Secure cookie, a login over plain HTTP sets no cookie and logs a warning', async () => {
  const warn = mock.method(console, 'warn', () => {});
  try {
    const res = await login();
    assert.equal(res.status, 302);
    assert.deepEqual(res.headers.getSetCookie(), []);
    assert.ok(
      warn.mock.calls.some(call => String(call.arguments[0]).includes('cookie_secure')),
      'warns about cookie_secure',
    );
  } finally {
    warn.mock.restore();
  }
});

test('by default a failed login redirects to /login', async () => {
  const res = await fetch(`${app.url}/login`, {
    method: 'POST',
    redirect: 'manual',
    headers: {'content-type': 'application/x-www-form-urlencoded'},
    body: 'username=carol&password=wrong',
  });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/login');
});

test('with the default allow_unauthenticated ([]), every route is protected', async () => {
  const res = await fetch(`${app.url}/secret`, {redirect: 'manual'});
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/login');
});

test('with the default allow_unauthenticated ([]), an AJAX request to a protected route gets 401', async () => {
  const res = await fetch(`${app.url}/secret`, {redirect: 'manual', headers: {'x-requested-with': 'XMLHttpRequest'}});
  assert.equal(res.status, 401);
});

test('with the default allow_unauthenticated ([]), the login URL still accepts AJAX login requests', async () => {
  const res = await login({'x-requested-with': 'XMLHttpRequest', 'x-forwarded-proto': 'https'});
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/');
});
