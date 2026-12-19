import express from 'express';

const router = express.Router();
router.post('/', (req, res) => res.json({body: req.body ?? null}));
router.get('/cookies', (req, res) => res.json(req.cookies));
router.get('/query', (req, res) => res.json(req.query));
router.get('/quiet', (req, res) => res.send('quiet'));
router.get('/loud', (req, res) => res.send('loud'));
export default router;
