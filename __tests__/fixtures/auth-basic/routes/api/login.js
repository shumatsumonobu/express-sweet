import express from 'express';

const {loadSweet} = await import(process.env.SWEET_TEST_LIB);
const {Authentication} = await loadSweet();

const router = express.Router();
router.post('/', async (req, res, next) => {
  try {
    const success = await Authentication.authenticate(req, res, next);
    res.json({success, user: req.user ?? null});
  } catch (error) {
    next(error);
  }
});
export default router;
