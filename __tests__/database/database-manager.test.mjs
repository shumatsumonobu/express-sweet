import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, loadSweet, requireFromRoot} from '../lib/sweet.mjs';

useFixture('database-manager');
const {database: {DatabaseManager}} = await loadSweet();
const {Sequelize} = requireFromRoot('sequelize');

process.env.NODE_ENV = 'development';

after(async () => {
  await DatabaseManager.close();
});

test('getInstance() returns a Sequelize instance', async () => {
  const db = await DatabaseManager.getInstance();
  assert.ok(db instanceof Sequelize);
});

test('getInstance() returns the same instance on every call', async () => {
  const a = await DatabaseManager.getInstance();
  const b = await DatabaseManager.getInstance();
  assert.equal(a, b);
});

test('isConnected() returns true when the database is reachable', async () => {
  assert.equal(await DatabaseManager.isConnected(), true);
});

test('the instance can run queries against the configured database', async () => {
  const db = await DatabaseManager.getInstance();
  const [rows] = await db.query('SELECT DATABASE() AS name');
  assert.equal(rows[0].name, process.env.TEST_DB_NAME);
});

test('getConfig() returns the config of the NODE_ENV environment from config/database.js', async () => {
  const config = await DatabaseManager.getConfig();
  assert.equal(config.dialect, 'mariadb');
  assert.equal(config.host, process.env.TEST_DB_HOST);
  assert.equal(config.port, Number(process.env.TEST_DB_PORT));
  assert.equal(config.database, process.env.TEST_DB_NAME);
  assert.equal(config.username, process.env.TEST_DB_USER);
  assert.equal(config.password, process.env.TEST_DB_PASSWORD);
  assert.equal(config.timezone, '+09:00');
  assert.deepEqual(config.pool, {max: 3, min: 0, acquire: 10000, idle: 3000, evict: 10000});
});

test('getSequelizeOptions() returns the options of the running instance', async () => {
  const db = await DatabaseManager.getInstance();
  const options = await DatabaseManager.getSequelizeOptions();
  assert.equal(options, db.options);
  assert.equal(options.dialect, 'mariadb');
  assert.equal(options.host, process.env.TEST_DB_HOST);
  assert.equal(options.timezone, '+09:00');
  assert.equal(options.pool.max, 3);
});

test('close() closes the connection and the next getInstance() creates a new instance', async () => {
  const before = await DatabaseManager.getInstance();
  await DatabaseManager.close();
  await assert.rejects(before.query('SELECT 1'));
  const next = await DatabaseManager.getInstance();
  assert.notEqual(next, before);
  assert.equal(await DatabaseManager.isConnected(), true);
});

test('close() does nothing when no instance exists', async () => {
  await DatabaseManager.close();
  await DatabaseManager.close();
});

test('close() clears the cached config, so a changed NODE_ENV takes effect', async () => {
  await DatabaseManager.close();
  process.env.NODE_ENV = 'test';
  try {
    assert.equal((await DatabaseManager.getConfig()).timezone, '+00:00');
    assert.equal((await DatabaseManager.getSequelizeOptions()).timezone, '+00:00');
  } finally {
    await DatabaseManager.close();
    process.env.NODE_ENV = 'development';
  }
});

test('getConfig() keeps returning the cached config while an instance exists', async () => {
  await DatabaseManager.getInstance();
  process.env.NODE_ENV = 'test';
  try {
    assert.equal((await DatabaseManager.getConfig()).timezone, '+09:00');
  } finally {
    process.env.NODE_ENV = 'development';
  }
});

test('getConfig() uses the development environment when NODE_ENV is not set', async () => {
  await DatabaseManager.close();
  delete process.env.NODE_ENV;
  try {
    assert.equal((await DatabaseManager.getConfig()).timezone, '+09:00');
  } finally {
    process.env.NODE_ENV = 'development';
    await DatabaseManager.close();
  }
});

test('isConnected() returns false when authentication fails', async () => {
  await DatabaseManager.close();
  process.env.NODE_ENV = 'badauth';
  try {
    assert.equal(await DatabaseManager.isConnected(), false);
  } finally {
    await DatabaseManager.close();
    process.env.NODE_ENV = 'development';
  }
});

test('concurrent first calls to getInstance() share one instance', async () => {
  await DatabaseManager.close();
  const [a, b] = await Promise.all([DatabaseManager.getInstance(), DatabaseManager.getInstance()]);
  try {
    assert.equal(a, b);
  } finally {
    // close() only closes the instance the singleton kept.
    if (a !== b)
      await a.close();
    await DatabaseManager.close();
  }
});
