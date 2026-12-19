import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {useFixture, loadSweet, requireFromRoot} from '../lib/sweet.mjs';

const savedEnv = {...process.env};
after(() => {
  for (const key of Object.keys(process.env))
    if (!(key in savedEnv))
      delete process.env[key];
  Object.assign(process.env, savedEnv);
});

useFixture('env-async');
const sweet = await loadSweet();
const express = requireFromRoot('express');
await sweet.mount(express());

test('an async hook_after_env_load is awaited before mount() resolves', () => {
  assert.equal(process.env.ENV_ASYNC_FROM_HOOK, 'set-after-await');
});

test('hook_after_env_load runs when env_path is unset', () => {
  assert.equal(global.loadedEnv, true);
  assert.equal(process.env.ENV_ASYNC_FROM_HOOK, 'set-after-await');
});

test('a .env file in the app directory is not loaded when env_path is unset', () => {
  assert.equal(process.env.ENV_ASYNC_FROM_DOTENV, undefined);
});
