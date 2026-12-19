export default {
  views_dir: '/srv/app/templates',
  partials_dir: ['/srv/app/templates/partials', '/srv/app/shared/partials'],
  layouts_dir: '/srv/app/templates/layouts',
  default_layout: '/srv/app/templates/layouts/main.handlebars',
  extension: '.handlebars',
  beforeRender: async (req, res) => {
    res.locals.siteName = 'Sweet';
  },
};
