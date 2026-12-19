export default {
  // Keeps the expected 404s out of the test output.
  hook_handle_error: (error, req, res, next) => {
    res.status(error.status || 500).end();
  },
};
