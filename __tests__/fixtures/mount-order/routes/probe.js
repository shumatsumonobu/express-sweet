import express from 'express';

globalThis.mountOrder.push('routes/probe.js');

const router = express.Router();
router.post('/', (req, res) => res.json({
  body: req.body ?? null,
  cookies: req.cookies ?? null,
  allowOrigin: res.get('access-control-allow-origin') ?? null,
  currentPath: res.locals.currentPath ?? null,
  fromHook: res.locals.fromHook ?? null,
  beforeRenderSaw: res.locals.beforeRenderSaw ?? null,
}));
export default router;
