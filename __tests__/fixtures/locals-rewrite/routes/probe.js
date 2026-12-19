import express from 'express';

const router = express.Router();
router.get('/', (req, res) => res.json({
  baseUrl: res.locals.baseUrl ?? null,
  currentPath: res.locals.currentPath,
}));
router.get('/view', (req, res) => res.render('show'));

// Holds the response until the test releases it, so another request can run
// in between.
router.get('/slow', async (req, res) => {
  await new Promise(resolve => {
    globalThis.localsSlowRelease = resolve;
    globalThis.localsSlowArrived?.();
  });
  res.render('show');
});
export default router;
