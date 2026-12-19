import express from 'express';

const {loadSweet} = await import(process.env.SWEET_TEST_LIB);
const {Authentication} = await loadSweet();

const router = express.Router();
router.get('/', (req, res) => res.send(`signin page ${req.originalUrl}`));
router.post('/', async (req, res, next) => {
  try {
    if (await Authentication.authenticate(req, res, next))
      await Authentication.successRedirect(res);
    else
      await Authentication.failureRedirect(req, res);
  } catch (error) {
    next(error);
  }
});
export default router;
