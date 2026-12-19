export default {
  env_path: '.env.test',
  cors_enabled: true,
  max_body_size: '100mb',
  router_dir: '/srv/app/custom-routes',
  default_router: '/home',
  rewrite_base_url: baseUrl => `${baseUrl}/admin`,
  is_ajax: req => /^\/api/.test(req.path),
  hook_after_env_load: () => {},
  hook_handle_error: (error, req, res, next) => {},
};
