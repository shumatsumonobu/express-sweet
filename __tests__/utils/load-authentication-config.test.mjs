import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {loadSweet, useFixture} from '../lib/sweet.mjs';

const {utils} = await loadSweet();

test('returns the defaults when config/authentication.js does not exist', async () => {
  useFixture('utils-empty');
  const config = await utils.loadAuthenticationConfig();
  assert.equal(config.enabled, false);
  assert.equal(config.session_store, 'memory');
  assert.equal(config.cookie_name, 'connect.sid');
  assert.equal(config.cookie_secure, true);
  assert.equal(config.cookie_httpOnly, true);
  assert.equal(config.redis_host, undefined);
  assert.equal(config.username, 'username');
  assert.equal(config.password, 'password');
  assert.equal(config.success_redirect, '/');
  assert.equal(config.failure_redirect, '/login');
  assert.deepEqual(config.allow_unauthenticated, []);
  assert.equal(config.expiration, 24 * 3600000);
});

test('default authenticate_user resolves to null and subscribe_user to an empty object', async () => {
  useFixture('utils-empty');
  const config = await utils.loadAuthenticationConfig();
  assert.equal(await config.authenticate_user('alice', 'secret', {}), null);
  assert.deepEqual(await config.subscribe_user(1), {});
});

test('each call returns a new object with its own allow_unauthenticated array', async () => {
  useFixture('utils-empty');
  const first = await utils.loadAuthenticationConfig();
  first.allow_unauthenticated.push('/leak');
  const second = await utils.loadAuthenticationConfig();
  assert.notEqual(first, second);
  assert.deepEqual(second.allow_unauthenticated, []);
});

test('user values override every default', async () => {
  useFixture('utils-full');
  const config = await utils.loadAuthenticationConfig();
  assert.equal(config.enabled, true);
  assert.equal(config.session_store, 'memory');
  assert.equal(config.cookie_name, 'sweet.sid');
  assert.equal(config.cookie_secure, false);
  assert.equal(config.cookie_httpOnly, false);
  assert.equal(config.username, 'email');
  assert.equal(config.password, 'passwd');
  assert.equal(config.success_redirect, '/dashboard');
  assert.equal(config.failure_redirect, '/signin');
  assert.deepEqual(await config.authenticate_user('alice', 'x', {}), {id: 1});
  assert.equal(await config.authenticate_user('bob', 'x', {}), null);
  assert.deepEqual(await config.subscribe_user(1), {id: 1, name: 'alice'});
  assert.deepEqual(config.allow_unauthenticated, ['/api/login', /^\/public/]);
  assert.equal(config.expiration, 3600000);
});

test('a partial config keeps the defaults for options it does not set', async () => {
  useFixture('utils-partial');
  const config = await utils.loadAuthenticationConfig();
  assert.equal(config.enabled, true);
  assert.equal(config.cookie_secure, false);
  assert.equal(config.session_store, 'memory');
  assert.equal(config.cookie_name, 'connect.sid');
  assert.equal(config.cookie_httpOnly, true);
  assert.equal(config.username, 'username');
  assert.equal(config.failure_redirect, '/login');
  assert.equal(config.expiration, 24 * 3600000);
  assert.equal(await config.authenticate_user('a', 'b', {}), null);
});

test('accepts the redis session store when redis_host is set', async () => {
  useFixture('utils-auth-redis');
  const config = await utils.loadAuthenticationConfig();
  assert.equal(config.session_store, 'redis');
  assert.equal(config.redis_host, 'redis://localhost:6379');
});

test('throws a TypeError when session_store is redis and redis_host is missing', async () => {
  useFixture('utils-auth-redis-missing');
  await assert.rejects(utils.loadAuthenticationConfig(), {
    name: 'TypeError',
    message: "redis_host is required when session_store is set to 'redis'",
  });
});

test('an empty cookie_name falls back to connect.sid', async () => {
  const dir = useFixture('utils-auth-empty-cookie');
  const config = await utils.loadAuthenticationConfig();
  assert.equal(config.cookie_name, 'connect.sid');
  const {default: userConfig} = await import(path.join(dir, 'config/authentication.js'));
  assert.equal(userConfig.cookie_name, '');
});
