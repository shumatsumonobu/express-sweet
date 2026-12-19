export default {
  // Return the Multer error code so tests can tell rejected uploads apart.
  hook_handle_error: (error, req, res, next) => {
    res.status(error.status || 500).json({code: error.code ?? null, message: error.message});
  },
};
