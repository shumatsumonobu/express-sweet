import express from 'express';

const router = express.Router();
router.get('/', (req, res) => res.send('from route'));
export default router;
