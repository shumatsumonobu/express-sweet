import express from 'express';

const router = express.Router();
router.get('/', (req, res) => res.json({
  user: req.user ?? null,
  beforeRenderRan: res.locals.beforeRenderRan ?? false,
}));
export default router;
