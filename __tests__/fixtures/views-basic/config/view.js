// Only the hook is set, so every directory option keeps its default.
export default {
  beforeRender: (req, res) => {
    res.locals.siteName = 'Sweet Site';
    res.locals.q = req.query.q;
  },
};
