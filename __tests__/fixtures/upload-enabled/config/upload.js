import path from 'node:path';

// Each call is recorded so tests can check what resolve_middleware receives.
globalThis.uploadCalls = [];

export default {
  enabled: true,
  resolve_middleware: (req, multer) => {
    globalThis.uploadCalls.push({
      method: req.method,
      baseUrl: req.baseUrl,
      path: req.path,
      multerHasMemoryStorage: typeof multer?.memoryStorage === 'function',
    });
    const memory = multer({storage: multer.memoryStorage()});

    // The form shown in docs/file-upload.md: req.baseUrl compared with the route file URL.
    if (req.baseUrl === '/api/docstyle' && req.method === 'POST')
      return memory.single('file');

    if (req.method !== 'POST')
      return null;
    switch (req.baseUrl) {
      case '/avatar':
        return memory.single('avatar');
      case '/gallery':
        return memory.array('photos', 2);
      case '/firms':
        return memory.fields([{name: 'logo', maxCount: 1}, {name: 'eyecatch', maxCount: 1}]);
      case '/documents':
        return multer({
          storage: multer.diskStorage({
            destination: (req, file, cb) => cb(null, path.join(process.cwd(), 'uploads')),
            filename: (req, file, cb) => cb(null, `saved-${file.originalname}`),
          }),
        }).single('document');
      case '/pdf-only':
        return multer({
          storage: multer.memoryStorage(),
          fileFilter: (req, file, cb) => file.mimetype === 'application/pdf'
            ? cb(null, true)
            : cb(new Error('Only PDF files are allowed')),
        }).single('document');
    }
    return null;
  },
};
