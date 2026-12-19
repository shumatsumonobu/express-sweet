import express from 'express';

const router = express.Router();
router.post('/', (req, res) => res.json({body: req.body ?? null, file: req.file ?? null, files: req.files ?? null}));
router.put('/', (req, res) => res.json({body: req.body ?? null}));
export default router;
