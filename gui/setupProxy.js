const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  app.use(
    ['/chat', '/history', '/profile', '/zones', '/nudges', '/time-context'],
    createProxyMiddleware({
      target: 'http://localhost:7005',
      changeOrigin: true,
      secure: false,
    })
  );
};

