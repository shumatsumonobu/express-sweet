// This fixture runs from a temporary copy, outside the repository's node_modules.
const {requireFromRoot} = await import(process.env.SWEET_TEST_LIB);
const express = requireFromRoot('express');

const router = express.Router();
router.get('/', (req, res) => res.render('page', {title: 'Home', who: 'Alice'}));
router.get('/alt', (req, res) => res.render('page', {who: 'Bob', layout: 'alt'}));
router.get('/no-layout', (req, res) => res.render('page', {who: 'Carol', layout: false}));
router.get('/helpers', (req, res) => res.render('helpers', {kind: 'x', layout: false}));
router.get('/blocks', (req, res) => res.render('blocks', {layout: 'with-block'}));
router.get('/no-blocks', (req, res) => res.render('plain', {layout: 'with-block'}));
router.get('/list', (req, res) => res.render('list', {items: ['a', 'b'], layout: false}));
router.get('/query', (req, res) => res.render('query', {layout: false}));
router.get('/dynamic', (req, res) => res.render('dynamic', {layout: false}));
router.get('/missing', (req, res) => res.render('no-such-view'));
export default router;
