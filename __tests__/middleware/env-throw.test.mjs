import {test} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, loadSweet, requireFromRoot} from '../lib/sweet.mjs';

useFixture('env-throw');
const sweet = await loadSweet();
const express = requireFromRoot('express');

// The fixture hook throws on its first call only.
test('an error thrown by hook_after_env_load rejects mount()', async () => {
  await assert.rejects(sweet.mount(express()), {message: 'ENV_THROW_REQUIRED is not set'});
  assert.equal(globalThis.envThrowHookCalls, 1);
});

test('a hook that threw does not mark the environment step as done', () => {
  assert.notEqual(global.loadedEnv, true);
});

test('mount() after a failed hook runs the hook again', async () => {
  await sweet.mount(express());
  assert.equal(globalThis.envThrowHookCalls, 2);
  assert.equal(global.loadedEnv, true);
});
