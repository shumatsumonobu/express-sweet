import express from 'express';

const router = express.Router();
router.get('/', (req, res) => res.send('mjs'));
export default router;
