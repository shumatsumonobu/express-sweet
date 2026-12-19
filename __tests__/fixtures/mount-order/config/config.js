export default {
  cors_enabled: true,
  hook_after_env_load: () => {
    globalThis.mountOrder.push('hook_after_env_load');
    process.env.MOUNT_ORDER_FROM_HOOK = 'hook-value';
  },
};
