import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, startApp, requireFromRoot} from '../lib/sweet.mjs';

const redisUrl = process.env.TEST_REDIS_URL;

if (!redisUrl) {
  test('Redis session store', {skip: 'TEST_REDIS_URL is not set'}, () => {});
} else {
  useFixture('auth-redis');

  const redis = requireFromRoot('redis').createClient({url: redisUrl});
  await redis.connect();

  let app = await startApp();
  const createdKeys = new Set();

  after(async () => {
    await app.close();
    if (createdKeys.size)
      await redis.del([...createdKeys]);
    await redis.quit();
    // Express Sweet opens a Redis client for the session store on every mount
    // and offers no way to close it. Unreference its sockets so this process
    // can exit when the tests are done.
    const port = Number(new URL(redisUrl).port || 6379);
    for (const handle of process._getActiveHandles())
      if (handle.constructor?.name === 'Socket' && handle.remotePort === port)
        handle.unref();
  });

  // The cookie is sent by hand rather than through createClient(), because
  // one test reuses it against a second server on another port.
  function get(pathname, cookie) {
    return fetch(`${app.url}${pathname}`, {redirect: 'manual', headers: cookie ? {cookie} : {}});
  }

  async function login() {
    const res = await fetch(`${app.url}/login`, {
      method: 'POST',
      redirect: 'manual',
      headers: {'content-type': 'application/x-www-form-urlencoded'},
      body: 'username=dave&password=dave-pass',
    });
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), '/dashboard');
    const [setCookie] = res.headers.getSetCookie();
    const cookie = setCookie.split(';')[0];
    // The signed cookie value is "s:<session id>.<signature>".
    const value = decodeURIComponent(cookie.slice(cookie.indexOf('=') + 1));
    const key = `sess:${value.slice(2, value.lastIndexOf('.'))}`;
    createdKeys.add(key);
    return {cookie, key};
  }

  test('the session is stored in Redis under the connect-redis key prefix', async () => {
    const {cookie, key} = await login();
    const stored = JSON.parse(await redis.get(key));
    assert.deepEqual(stored.passport, {user: 42});
    const ttl = await redis.ttl(key);
    assert.ok(ttl > 0 && ttl <= 60, `the key expires with the session (ttl ${ttl})`);

    const res = await get('/dashboard', cookie);
    assert.equal(res.status, 200);
    assert.deepEqual((await res.json()).user, {id: 42, username: 'dave', name: 'Dave'});
  });

  test('a session in Redis survives an app restart', async () => {
    const {cookie} = await login();
    assert.equal((await get('/dashboard', cookie)).status, 200);

    await app.close();
    app = await startApp();

    const res = await get('/dashboard', cookie);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).user.id, 42);
  });

  test('logout removes the login from the Redis session', async () => {
    const {cookie, key} = await login();
    const res = await get('/logout', cookie);
    assert.equal(res.status, 302);
    const stored = JSON.parse(await redis.get(key) ?? '{}');
    assert.equal(stored.passport?.user, undefined);
    assert.equal((await get('/dashboard', cookie)).status, 302);
  });

  test('by default an X-Requested-With: XMLHttpRequest request gets 401 and others are redirected', async () => {
    const html = await get('/dashboard');
    assert.equal(html.status, 302);
    assert.equal(html.headers.get('location'), '/login');

    const ajax = await fetch(`${app.url}/dashboard`, {
      redirect: 'manual',
      headers: {'x-requested-with': 'XMLHttpRequest'},
    });
    assert.equal(ajax.status, 401);
  });
}
