export default {
  enabled: true,
  resolve_middleware: (req, multer) => (req.path === '/upload' ? 'upload-middleware' : null),
};
