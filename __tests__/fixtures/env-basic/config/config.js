export default {
  env_path: 'fixture.env',
  hook_after_env_load: () => {
    globalThis.envBasicHookCalls = (globalThis.envBasicHookCalls || 0) + 1;
    process.env.ENV_BASIC_SEEN_BY_HOOK = process.env.ENV_BASIC_FOO;
    process.env.ENV_BASIC_FROM_HOOK = 'set-by-hook';
  },
};
