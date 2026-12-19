export default {
  format: 'tiny',
  skip: (req, res) => req.path === '/health',
};
