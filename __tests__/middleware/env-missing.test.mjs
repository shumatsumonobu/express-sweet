import {test} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, loadSweet, requireFromRoot} from '../lib/sweet.mjs';

useFixture('env-missing');
const sweet = await loadSweet();
const express = requireFromRoot('express');

test('mount() rejects when env_path points to a file that does not exist', async () => {
  await assert.rejects(sweet.mount(express()), {code: 'ENOENT'});
  assert.notEqual(global.loadedEnv, true);
});
