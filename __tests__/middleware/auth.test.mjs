import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp, createClient} from '../lib/sweet.mjs';

useFixture('auth-basic');
const app = await startApp();
after(() => app.close());

const COOKIE_NAME = 'sweet.auth-basic.sid';

function form(fields) {
  return {
    method: 'POST',
    headers: {'content-type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams(fields).toString(),
  };
}

async function loggedInClient() {
  const client = createClient(app.url);
  const res = await client('/login', form({email: 'alice@example.com', password: 'alice-pass'}));
  assert.equal(res.status, 302);
  return client;
}

test('a protected HTML request without a session is redirected to failure_redirect', async () => {
  const res = await fetch(`${app.url}/dashboard`, {redirect: 'manual'});
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/login');
});

test('a protected request with X-Requested-With: XMLHttpRequest gets 401 instead of a redirect', async () => {
  const res = await fetch(`${app.url}/dashboard`, {
    redirect: 'manual',
    headers: {'x-requested-with': 'XMLHttpRequest'},
  });
  assert.equal(res.status, 401);
  assert.equal(res.headers.get('location'), null);
});

test('is_ajax from config/config.js decides which requests get 401', async () => {
  const res = await fetch(`${app.url}/api/profile`, {redirect: 'manual'});
  assert.equal(res.status, 401);
});

test('the login page is reachable without a session even when it is not in allow_unauthenticated', async () => {
  const res = await fetch(`${app.url}/login`, {redirect: 'manual'});
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'login page');
});

test('a string pattern in allow_unauthenticated lets matching URLs through', async () => {
  const res = await fetch(`${app.url}/public/about`, {redirect: 'manual'});
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'public about');
});

test('a string pattern matches anywhere in the path (partial match)', async () => {
  // No route exists here, so passing the auth check shows up as a 404 instead of a 302.
  const res = await fetch(`${app.url}/docs/public-notes`, {redirect: 'manual'});
  assert.equal(res.status, 404);
});

test('a trailing slash is ignored when matching allow_unauthenticated', async () => {
  const res = await fetch(`${app.url}/health/`, {redirect: 'manual'});
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'health');
});

test('a RegExp pattern in allow_unauthenticated is tested against the path', async () => {
  const allowed = await fetch(`${app.url}/health`, {redirect: 'manual'});
  assert.equal(allowed.status, 200);
  assert.equal(await allowed.text(), 'health');

  const denied = await fetch(`${app.url}/healthcheck`, {redirect: 'manual'});
  assert.equal(denied.status, 302);
  assert.equal(denied.headers.get('location'), '/login');
});

test('login with wrong credentials redirects to failure_redirect and sets no session', async () => {
  const client = createClient(app.url);
  const res = await client('/login', form({email: 'alice@example.com', password: 'wrong'}));
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/login');
  assert.deepEqual(res.headers.getSetCookie(), []);

  const after = await client('/dashboard');
  assert.equal(after.status, 302);
});

test('login with a missing password field fails without calling the app error handler', async () => {
  const res = await fetch(`${app.url}/login`, {...form({email: 'alice@example.com'}), redirect: 'manual'});
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/login');
});

test('login with correct credentials redirects to success_redirect', async () => {
  const client = createClient(app.url);
  const res = await client('/login', form({email: 'alice@example.com', password: 'alice-pass'}));
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/dashboard');
});

test('authenticate_user receives the configured username and password fields and the request', async () => {
  globalThis.authCalls.authenticate.length = 0;
  await loggedInClient();
  assert.deepEqual(globalThis.authCalls.authenticate, [
    {username: 'alice@example.com', password: 'alice-pass', hasRequest: true},
  ]);
});

test('the session cookie uses cookie_name, cookie_httpOnly, cookie_secure and expiration', async () => {
  const res = await fetch(`${app.url}/login`, {
    ...form({email: 'alice@example.com', password: 'alice-pass'}),
    redirect: 'manual',
  });
  const cookies = res.headers.getSetCookie();
  assert.equal(cookies.length, 1);
  const [cookie] = cookies;
  assert.match(cookie, new RegExp(`^${COOKIE_NAME.replace(/\./g, '\\.')}=`));
  assert.match(cookie, /;\s*HttpOnly/i);
  assert.doesNotMatch(cookie, /;\s*Secure/i);
  const expires = new Date(cookie.match(/;\s*Expires=([^;]+)/i)[1]).getTime();
  assert.ok(Math.abs(expires - (Date.now() + 3600000)) < 60000, `Expires is about an hour ahead: ${cookie}`);
});

test('the session persists across requests and req.user comes from subscribe_user', async () => {
  const client = await loggedInClient();
  globalThis.authCalls.subscribe.length = 0;
  for (let i = 0; i < 2; i++) {
    const res = await client('/dashboard');
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.user, {id: 1, email: 'alice@example.com', name: 'Alice'});
    assert.equal(body.authenticated, true);
  }
  // subscribe_user is called with the user id on every request.
  assert.deepEqual(globalThis.authCalls.subscribe, [1, 1]);
});

test('res.locals.session holds the user on protected routes', async () => {
  const client = await loggedInClient();
  const body = await (await client('/dashboard')).json();
  assert.deepEqual(body.session, body.user);
});

test('req.user is also available on allow_unauthenticated routes when logged in', async () => {
  const client = await loggedInClient();
  const body = await (await client('/public')).json();
  assert.deepEqual(body.user, {id: 1, email: 'alice@example.com', name: 'Alice'});
});

test('an authenticated user who opens the login page is redirected to success_redirect', async () => {
  const client = await loggedInClient();
  const res = await client('/login');
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/dashboard');
});

test('an authenticated AJAX request to the login page is not redirected', async () => {
  const client = await loggedInClient();
  const res = await client('/login', {headers: {'x-requested-with': 'XMLHttpRequest'}});
  assert.equal(res.status, 200);
});

test('Authentication.authenticate() resolves true and logs the user in for a JSON login', async () => {
  const client = createClient(app.url);
  const res = await client('/api/login', {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({email: 'alice@example.com', password: 'alice-pass'}),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.user.email, 'alice@example.com');

  const profile = await client('/api/profile');
  assert.equal(profile.status, 200);
  assert.equal((await profile.json()).user.id, 1);
});

test('Authentication.authenticate() resolves false for wrong credentials', async () => {
  const res = await fetch(`${app.url}/api/login`, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({email: 'alice@example.com', password: 'nope'}),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {success: false, user: null});
});

test('Authentication.logout() ends the session', async () => {
  const client = await loggedInClient();
  assert.equal((await client('/dashboard')).status, 200);

  const res = await client('/logout');
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/login');

  const after = await client('/dashboard');
  assert.equal(after.status, 302);
  assert.equal(after.headers.get('location'), '/login');
});

test('a forged session cookie is treated as logged out', async () => {
  const res = await fetch(`${app.url}/dashboard`, {
    redirect: 'manual',
    headers: {cookie: `${COOKIE_NAME}=s%3Aforged.invalidsignature`},
  });
  assert.equal(res.status, 302);
});

test('a user whose id is 0 can log in', async () => {
  const client = createClient(app.url);
  const res = await client('/login', form({email: 'zero@example.com', password: 'zero-pass'}));
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/dashboard');
  const dashboard = await client('/dashboard');
  assert.equal(dashboard.status, 200);
  assert.equal((await dashboard.json()).user.id, 0);
});
