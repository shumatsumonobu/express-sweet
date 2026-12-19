import express from 'express';

const router = express.Router();
router.get('/', () => {
  throw new Error('route failed');
});
router.get('/forbidden', () => {
  const error = new Error('Forbidden');
  error.status = 403;
  throw error;
});
export default router;
