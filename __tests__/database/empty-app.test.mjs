import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, loadSweet} from '../lib/sweet.mjs';

// An app directory with neither config/database.js nor models/.
useFixture('database-empty');
const {database: {DatabaseManager, loadModels}} = await loadSweet();

process.env.NODE_ENV = 'development';

after(async () => {
  await DatabaseManager.close();
});

test('loadModels() resolves without loading anything when models/ does not exist', async () => {
  await loadModels();
  const db = await DatabaseManager.getInstance();
  assert.deepEqual(Object.keys(db.models), []);
});

test('getConfig() returns the default options when config/database.js does not exist', async () => {
  const config = await DatabaseManager.getConfig();
  assert.equal(config.database, 'unknown');
  assert.equal(config.username, 'unknown');
  assert.equal(config.password, undefined);
  assert.equal(config.host, 'localhost');
  assert.equal(config.dialect, 'mariadb');
});

test('getSequelizeOptions() reflects the default options when config/database.js does not exist', async () => {
  const options = await DatabaseManager.getSequelizeOptions();
  assert.equal(options.host, 'localhost');
  assert.equal(options.dialect, 'mariadb');
});
