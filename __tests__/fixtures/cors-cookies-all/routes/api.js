import express from 'express';

const router = express.Router();
router.get('/', (req, res) => res.json({ok: true}));
router.options('/', (req, res) => res.status(204).set('x-reached-route', 'yes').end());
export default router;
