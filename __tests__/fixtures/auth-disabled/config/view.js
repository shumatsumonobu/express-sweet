export default {
  beforeRender: (req, res) => {
    res.locals.beforeRenderRan = true;
  },
};
