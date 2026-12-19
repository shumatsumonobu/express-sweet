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

useFixture('env-basic');
process.env.ENV_BASIC_OVERRIDE = 'preexisting';
const sweet = await loadSweet();
const express = requireFromRoot('express');
await sweet.mount(express());

test('env_path loads the file into process.env', () => {
  assert.equal(process.env.ENV_BASIC_FOO, 'foo-from-file');
  assert.equal(process.env.ENV_BASIC_QUOTED, 'quoted value');
});

test('a value in the env file replaces a variable that was already set', () => {
  assert.equal(process.env.ENV_BASIC_OVERRIDE, 'from-file');
});

test('hook_after_env_load runs after the env file is loaded', () => {
  assert.equal(process.env.ENV_BASIC_SEEN_BY_HOOK, 'foo-from-file');
  assert.equal(process.env.ENV_BASIC_FROM_HOOK, 'set-by-hook');
  assert.equal(globalThis.envBasicHookCalls, 1);
});

test('global.loadedEnv is set after the environment step completes', () => {
  assert.equal(global.loadedEnv, true);
});

test('calling env() again neither rereads the file nor reruns the hook', async () => {
  process.env.ENV_BASIC_FOO = 'changed-at-runtime';
  await sweet.middleware.env();
  assert.equal(process.env.ENV_BASIC_FOO, 'changed-at-runtime');
  assert.equal(globalThis.envBasicHookCalls, 1);
});

test('a second mount() does not rerun the hook', async () => {
  await sweet.mount(express());
  assert.equal(globalThis.envBasicHookCalls, 1);
});
