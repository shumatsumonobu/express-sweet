export default {
  hook_after_env_load: () => {
    globalThis.envThrowHookCalls = (globalThis.envThrowHookCalls || 0) + 1;
    if (globalThis.envThrowHookCalls === 1)
      throw new Error('ENV_THROW_REQUIRED is not set');
  },
};
