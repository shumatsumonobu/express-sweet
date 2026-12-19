globalThis.mountOrder.push('config/view.js');

// Read when this file is loaded, which happens after hook_after_env_load.
const valueAtLoad = process.env.MOUNT_ORDER_FROM_HOOK;

export default {
  beforeRender: (req, res) => {
    res.locals.fromHook = valueAtLoad;
    res.locals.beforeRenderSaw = {
      body: req.body ?? null,
      currentPath: res.locals.currentPath ?? null,
    };
  },
};
