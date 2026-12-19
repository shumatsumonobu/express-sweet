// The fixture runs from a temporary copy outside the repository, where 'express'
// cannot be resolved by name.
const {requireFromRoot} = await import(process.env.SWEET_TEST_LIB);
const express = requireFromRoot('express');

const summarize = file => file && {
  fieldname: file.fieldname,
  originalname: file.originalname,
  mimetype: file.mimetype,
  size: file.size,
  content: file.buffer?.toString(),
  path: file.path,
};

const router = express.Router();
router.post('/', (req, res) => res.json({
  body: req.body ?? null,
  file: summarize(req.file) ?? null,
  files: Array.isArray(req.files)
    ? req.files.map(summarize)
    : req.files
      ? Object.fromEntries(Object.entries(req.files).map(([name, files]) => [name, files.map(summarize)]))
      : null,
}));
export default router;
