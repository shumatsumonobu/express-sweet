import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {loadSweet, useFixture} from '../lib/sweet.mjs';

const {utils} = await loadSweet();

test('returns the defaults when config/config.js does not exist', async () => {
  const dir = useFixture('utils-empty');
  const config = await utils.loadAppConfig();
  assert.equal(config.env_path, undefined);
  assert.equal(config.cors_enabled, false);
  assert.equal(config.cors_allow_cookies, false);
  assert.equal(config.max_body_size, '100kb');
  assert.equal(config.router_dir, path.join(dir, 'routes'));
  assert.equal(config.default_router, undefined);
  assert.equal(config.hook_after_env_load, undefined);
  assert.equal(config.hook_handle_error, undefined);
});

test('default rewrite_base_url returns the base URL unchanged, including undefined', async () => {
  useFixture('utils-empty');
  const {rewrite_base_url} = await utils.loadAppConfig();
  assert.equal(rewrite_base_url('http://example.com'), 'http://example.com');
  assert.equal(rewrite_base_url(undefined), undefined);
});

test('default is_ajax follows req.xhr and always returns a boolean', async () => {
  useFixture('utils-empty');
  const {is_ajax} = await utils.loadAppConfig();
  assert.equal(is_ajax({xhr: true}), true);
  assert.equal(is_ajax({xhr: false}), false);
  assert.equal(is_ajax({}), false);
});

test('router_dir default follows the working directory at call time', async () => {
  const empty = useFixture('utils-empty');
  assert.equal((await utils.loadAppConfig()).router_dir, path.join(empty, 'routes'));
  const partial = useFixture('utils-partial');
  assert.equal((await utils.loadAppConfig()).router_dir, path.join(partial, 'routes'));
});

test('each call returns a new object', async () => {
  useFixture('utils-empty');
  const first = await utils.loadAppConfig();
  first.cors_enabled = true;
  const second = await utils.loadAppConfig();
  assert.notEqual(first, second);
  assert.equal(second.cors_enabled, false);
});

test('user values override every default', async () => {
  useFixture('utils-full');
  const config = await utils.loadAppConfig();
  assert.equal(config.env_path, '.env.test');
  assert.equal(config.cors_enabled, true);
  assert.equal(config.max_body_size, '100mb');
  assert.equal(config.router_dir, '/srv/app/custom-routes');
  assert.equal(config.default_router, '/home');
  assert.equal(config.rewrite_base_url('http://example.com'), 'http://example.com/admin');
  assert.equal(config.is_ajax({path: '/api/users', xhr: false}), true);
  assert.equal(config.is_ajax({path: '/users', xhr: true}), false);
  assert.equal(typeof config.hook_after_env_load, 'function');
  assert.equal(typeof config.hook_handle_error, 'function');
});

test('a partial config keeps the defaults for options it does not set', async () => {
  const dir = useFixture('utils-partial');
  const config = await utils.loadAppConfig();
  assert.equal(config.cors_enabled, true);
  assert.equal(config.max_body_size, '100kb');
  assert.equal(config.router_dir, path.join(dir, 'routes'));
  assert.equal(config.env_path, undefined);
  assert.equal(config.rewrite_base_url('http://example.com'), 'http://example.com');
  assert.equal(config.is_ajax({xhr: true}), true);
});

test('loading does not modify the exported user config object', async () => {
  const dir = useFixture('utils-partial');
  const config = await utils.loadAppConfig();
  config.max_body_size = '1kb';
  const {default: userConfig} = await import(path.join(dir, 'config/config.js'));
  assert.deepEqual(Object.keys(userConfig), ['cors_enabled']);
});
