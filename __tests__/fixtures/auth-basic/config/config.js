export default {
  // AJAX means an X-Requested-With header or any URL under /api/.
  is_ajax: req => req.xhr || req.path.startsWith('/api/'),
  // Keeps the expected 404s out of the test output.
  hook_handle_error: (error, req, res, next) => {
    res.status(error.status || 500).end();
  },
};
