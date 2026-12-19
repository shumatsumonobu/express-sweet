import express from 'express';

const router = express.Router();
router.get('/', (req, res) => res.render('index'));
router.get('/other', (req, res) => res.render('index', {layout: 'other'}));
export default router;
