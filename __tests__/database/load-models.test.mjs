import {test, after, before} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {useFixture, loadSweet} from '../lib/sweet.mjs';

const fixtureDir = useFixture('database-load-models');
const {database: {DatabaseManager, Model, loadModels}} = await loadSweet();

process.env.NODE_ENV = 'development';

const importModel = async file => (await import(pathToFileURL(path.join(fixtureDir, 'models', file)).href)).default;

let db;
before(async () => {
  await loadModels();
  db = await DatabaseManager.getInstance();
});

after(async () => {
  await DatabaseManager.close();
});

test('loadModels() initializes every .js file in models/, including subdirectories', () => {
  assert.deepEqual(Object.keys(db.models).sort(), [
    'sweet_dbtest_load_alpha',
    'sweet_dbtest_load_nested',
    'sweet_dbtest_load_zulu',
  ]);
});

test('loadModels() initializes each model exactly once and calls association() once', () => {
  const calls = [...globalThis.sweetModelCalls].sort();
  assert.deepEqual(calls, [
    'association:AlphaModel',
    'association:NestedModel',
    'association:ZuluModel',
    'init:AlphaModel',
    'init:NestedModel',
    'init:ZuluModel',
  ]);
});

test('loadModels() calls association() only after every model is initialized', () => {
  const calls = globalThis.sweetModelCalls;
  const lastInit = calls.findLastIndex(c => c.startsWith('init:'));
  const firstAssociation = calls.findIndex(c => c.startsWith('association:'));
  assert.ok(lastInit < firstAssociation, calls.join(', '));
});

test('an association to a model in a later file is set up', async () => {
  const AlphaModel = await importModel('AlphaModel.js');
  const ZuluModel = await importModel('ZuluModel.js');
  assert.equal(AlphaModel.associations.zulu.associationType, 'HasOne');
  assert.equal(AlphaModel.associations.zulu.target, ZuluModel);
});

test('loaded models are the classes exported by the model files', async () => {
  const NestedModel = await importModel('nested/NestedModel.js');
  assert.equal(db.models.sweet_dbtest_load_nested, NestedModel);
  assert.ok(NestedModel.prototype instanceof Model);
});

test('every loaded model shares the DatabaseManager instance', () => {
  for (const model of Object.values(db.models))
    assert.equal(model.sequelize, db);
});

test('Model.init() returns the model class', async () => {
  const NestedModel = await importModel('nested/NestedModel.js');
  assert.equal(await NestedModel.init(), NestedModel);
});
