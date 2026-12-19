import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadSweet, useFixture} from '../lib/sweet.mjs';

const {utils} = await loadSweet();

test('returns the defaults when config/logging.js does not exist', async () => {
  useFixture('utils-empty');
  const config = await utils.loadLoggingConfig();
  assert.deepEqual(config, {format: 'combined', skip: undefined});
});

test('user values override every default', async () => {
  useFixture('utils-full');
  const config = await utils.loadLoggingConfig();
  assert.equal(config.format, 'tiny');
  assert.equal(config.skip({path: '/health'}, {}), true);
  assert.equal(config.skip({path: '/users'}, {}), false);
});

test('a partial config keeps the defaults for options it does not set', async () => {
  useFixture('utils-partial');
  const config = await utils.loadLoggingConfig();
  assert.deepEqual(config, {format: 'dev', skip: undefined});
});
