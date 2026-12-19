import express from 'express';

const router = express.Router();
router.get('/', (req, res) => res.send('healthcheck'));
export default router;
