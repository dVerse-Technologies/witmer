const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  app.use(
    ['/chat', '/history', '/profile', '/zones', '/nudges', '/time-context', '/api', '/auth', '/admin', '/tracking', '/calendar', '/insights'],
    createProxyMiddleware({
      target: 'http://localhost:8000',
      changeOrigin: true,
      secure: false,
    })
  );
};

