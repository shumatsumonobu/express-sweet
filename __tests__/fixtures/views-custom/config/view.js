import path from 'node:path';

export default {
  views_dir: path.join(process.cwd(), 'templates'),
  partials_dir: [
    path.join(process.cwd(), 'templates/partials-a'),
    path.join(process.cwd(), 'templates/partials-b'),
  ],
  layouts_dir: path.join(process.cwd(), 'templates/layouts'),
  default_layout: path.join(process.cwd(), 'templates/layouts/main.html'),
  extension: '.html',
  beforeRender: async (req, res) => {
    await new Promise(resolve => setTimeout(resolve, 20));
    if (req.query.fail)
      throw new Error('beforeRender failed');
    res.locals.asyncValue = 'from-async-hook';
  },
};
