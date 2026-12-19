export default {
  hook_after_env_load: async () => {
    await new Promise(resolve => setTimeout(resolve, 50));
    process.env.ENV_ASYNC_FROM_HOOK = 'set-after-await';
  },
};
