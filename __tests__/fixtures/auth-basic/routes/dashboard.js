import express from 'express';

const router = express.Router();
router.get('/', (req, res) => res.json({
  user: req.user,
  session: res.locals.session,
  authenticated: req.isAuthenticated(),
}));
export default router;
