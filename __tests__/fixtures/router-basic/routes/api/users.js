import express from 'express';

const router = express.Router();
router.get('/', (req, res) => res.json({action: 'list'}));
router.get('/:id', (req, res) => res.json({action: 'show', id: req.params.id}));
router.get('/:id/posts/:postId', (req, res) => res.json({action: 'post', ...req.params}));
router.post('/', (req, res) => res.status(201).json({action: 'create', body: req.body}));
router.put('/:id', (req, res) => res.json({action: 'update', id: req.params.id, body: req.body}));
router.patch('/:id', (req, res) => res.json({action: 'patch', id: req.params.id}));
router.delete('/:id', (req, res) => res.json({action: 'delete', id: req.params.id}));
export default router;
