export default {
  hook_handle_error: (error, req, res, next) => {
    globalThis.errorHookErrors = [...(globalThis.errorHookErrors || []), error];
    if (req.query.hookfail)
      throw new Error('hook failed');
    // Async variants: the hook returns a promise that settles later
    if (req.query.asyncfail)
      return new Promise((resolve, reject) => setTimeout(() => reject(new Error('async hook failed')), 10));
    if (req.query.asyncok)
      return new Promise(resolve => setTimeout(resolve, 10))
        .then(() => res.status(error.status || 500).json({async: true, status: error.status || 500}));
    if (req.query.next)
      return next(error);
    const status = error.status || 500;
    if (req.xhr)
      return res.status(status).json({status, message: error.message});
    res.status(status).render(status === 404 ? 'errors/404' : 'errors/500', {message: error.message});
  },
};
