import express from 'express';

const router = express.Router();
router.get('/', (req, res) => res.json({user: req.user ?? null}));
router.get('/:page', (req, res) => res.send(`public ${req.params.page}`));
export default router;
