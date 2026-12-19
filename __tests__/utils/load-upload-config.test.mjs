import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadSweet, useFixture} from '../lib/sweet.mjs';

const {utils} = await loadSweet();

test('returns upload disabled when config/upload.js does not exist', async () => {
  useFixture('utils-empty');
  const config = await utils.loadUploadConfig();
  assert.equal(config.enabled, false);
  assert.equal(config.resolve_middleware({path: '/upload'}, {}), null);
});

test('user values override every default', async () => {
  useFixture('utils-full');
  const config = await utils.loadUploadConfig();
  assert.equal(config.enabled, true);
  assert.equal(config.resolve_middleware({path: '/upload'}, {}), 'upload-middleware');
  assert.equal(config.resolve_middleware({path: '/other'}, {}), null);
});

test('a partial config keeps the default resolver, which returns null', async () => {
  useFixture('utils-partial');
  const config = await utils.loadUploadConfig();
  assert.equal(config.enabled, true);
  assert.equal(config.resolve_middleware({path: '/upload'}, {}), null);
});
