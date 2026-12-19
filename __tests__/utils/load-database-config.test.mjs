import {test, beforeEach, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {loadSweet, useFixture} from '../lib/sweet.mjs';

const {utils} = await loadSweet();

const savedEnv = {NODE_ENV: process.env.NODE_ENV, SWEET_DEBUG: process.env.SWEET_DEBUG};

function setEnv(name, value) {
  if (value === undefined)
    delete process.env[name];
  else
    process.env[name] = value;
}

beforeEach(() => {
  setEnv('NODE_ENV', undefined);
  setEnv('SWEET_DEBUG', undefined);
});

afterEach(() => {
  for (const [name, value] of Object.entries(savedEnv))
    setEnv(name, value);
});

test('returns the defaults when config/database.js does not exist', async () => {
  useFixture('utils-empty');
  process.env.NODE_ENV = 'production';
  const config = await utils.loadDatabaseConfig();
  assert.deepEqual(config, {
    database: 'unknown',
    username: 'unknown',
    password: undefined,
    host: 'localhost',
    dialect: 'mariadb',
  });
});

test('does not warn about NODE_ENV when config/database.js does not exist', async t => {
  useFixture('utils-empty');
  const warn = t.mock.method(console, 'warn', () => {});
  await utils.loadDatabaseConfig();
  assert.equal(warn.mock.callCount(), 0);
});

test('picks the section that matches NODE_ENV', async t => {
  useFixture('utils-full');
  t.mock.method(console, 'warn', () => {});

  process.env.NODE_ENV = 'test';
  const testConfig = await utils.loadDatabaseConfig();
  assert.equal(testConfig.database, 'app_test');
  assert.equal(testConfig.username, 'test_user');
  assert.equal(testConfig.password, 'test_password');
  assert.equal(testConfig.host, 'test-db');
  assert.equal(testConfig.port, 3307);
  assert.equal(testConfig.dialect, 'mariadb');
  assert.equal(testConfig.logging, false);

  process.env.NODE_ENV = 'production';
  const productionConfig = await utils.loadDatabaseConfig();
  assert.equal(productionConfig.database, 'app_prod');
  assert.equal(productionConfig.host, 'prod-db');
  assert.equal(productionConfig.dialect, 'postgres');
  assert.deepEqual(productionConfig.pool, {max: 20, min: 5});
});

test('uses the development section and warns once when NODE_ENV is not set', async t => {
  useFixture('utils-full');
  const warn = t.mock.method(console, 'warn', () => {});
  const config = await utils.loadDatabaseConfig();
  assert.equal(config.database, 'app_dev');
  assert.equal(config.username, 'dev_user');
  assert.equal(config.host, 'dev-db');
  assert.equal(config.dialect, 'mysql');
  assert.equal(warn.mock.callCount(), 1);
  assert.equal(warn.mock.calls[0].arguments[0], '[Sweet] NODE_ENV not set, defaulting to "development" environment');
});

test('treats an empty NODE_ENV as unset', async t => {
  useFixture('utils-full');
  const warn = t.mock.method(console, 'warn', () => {});
  process.env.NODE_ENV = '';
  const config = await utils.loadDatabaseConfig();
  assert.equal(config.database, 'app_dev');
  assert.equal(warn.mock.callCount(), 1);
});

test('does not warn when NODE_ENV is set', async t => {
  useFixture('utils-full');
  const warn = t.mock.method(console, 'warn', () => {});
  process.env.NODE_ENV = 'test';
  await utils.loadDatabaseConfig();
  assert.equal(warn.mock.callCount(), 0);
});

test('fills options missing from the section with the defaults', async t => {
  useFixture('utils-full');
  t.mock.method(console, 'warn', () => {});
  process.env.NODE_ENV = 'sqlite';
  const config = await utils.loadDatabaseConfig();
  assert.equal(config.dialect, 'sqlite');
  assert.equal(config.storage, ':memory:');
  assert.equal(config.host, 'localhost');
  assert.equal(config.database, 'unknown');
  assert.equal(config.username, 'unknown');
});

test('a partial section keeps the defaults for options it does not set', async t => {
  useFixture('utils-partial');
  t.mock.method(console, 'warn', () => {});
  process.env.NODE_ENV = 'development';
  const config = await utils.loadDatabaseConfig();
  assert.equal(config.database, 'partial_dev');
  assert.equal(config.username, 'unknown');
  assert.equal(config.host, 'localhost');
  assert.equal(config.dialect, 'mariadb');
});

test('logs the database name and host when SWEET_DEBUG is set', async t => {
  useFixture('utils-full');
  const log = t.mock.method(console, 'log', () => {});
  process.env.NODE_ENV = 'test';
  process.env.SWEET_DEBUG = '1';
  await utils.loadDatabaseConfig();
  const messages = log.mock.calls.map(call => call.arguments[0]);
  assert.deepEqual(messages, ['[Sweet] Loading database config: app_test@test-db']);
});

test('does not log the connection when SWEET_DEBUG is not set', async t => {
  useFixture('utils-full');
  const log = t.mock.method(console, 'log', () => {});
  process.env.NODE_ENV = 'test';
  await utils.loadDatabaseConfig();
  assert.equal(log.mock.callCount(), 0);
});

test('loading does not modify the section in the user config', async t => {
  const dir = useFixture('utils-partial');
  t.mock.method(console, 'warn', () => {});
  process.env.NODE_ENV = 'development';
  const config = await utils.loadDatabaseConfig();
  config.database = 'changed';
  const {default: userConfig} = await import(path.join(dir, 'config/database.js'));
  assert.deepEqual(userConfig.development, {database: 'partial_dev'});
});
