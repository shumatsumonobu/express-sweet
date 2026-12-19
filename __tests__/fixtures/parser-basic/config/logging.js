export default {
  format: 'parser-log :method :url :status',
  skip: req => req.originalUrl.startsWith('/echo/quiet'),
};
