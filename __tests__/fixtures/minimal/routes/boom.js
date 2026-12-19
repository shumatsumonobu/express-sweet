import express from 'express';

const router = express.Router();
router.get('/', () => {
  throw new Error('boom');
});
router.get('/async', async () => {
  throw new Error('async boom');
});
router.get('/status', () => {
  const error = new Error('I am a teapot');
  error.status = 418;
  throw error;
});
// Fails after the response has started streaming.
router.get('/midstream', (req, res, next) => {
  res.write('partial');
  next(new Error('midstream boom'));
});
router.post('/', (req, res) => res.json(req.body));
export default router;
