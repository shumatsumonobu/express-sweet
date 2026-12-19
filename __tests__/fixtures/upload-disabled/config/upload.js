globalThis.resolveMiddlewareCalls = 0;

export default {
  enabled: false,
  // Must not be called while the upload middleware is disabled.
  resolve_middleware: (req, multer) => {
    globalThis.resolveMiddlewareCalls++;
    return multer({storage: multer.memoryStorage()}).any();
  },
};
