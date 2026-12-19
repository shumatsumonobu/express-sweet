import express from 'express';

const {loadSweet} = await import(process.env.SWEET_TEST_LIB);
const {Authentication} = await loadSweet();

const router = express.Router();
router.get('/', (req, res) => {
  Authentication.logout(req);
  res.redirect('/login');
});
export default router;
