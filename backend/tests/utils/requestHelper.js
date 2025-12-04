const request = require('supertest');
const { app } = require('../../server');

/**
 * Make an authenticated request
 */
function authenticatedRequest(method, endpoint, token, data = null) {
  let req = request(app)[method.toLowerCase()](endpoint)
    .set('Authorization', `Bearer ${token}`)
    .set('Content-Type', 'application/json');

  if (data) {
    req = req.send(data);
  }

  return req;
}

/**
 * Make an unauthenticated request
 */
function unauthenticatedRequest(method, endpoint, data = null) {
  let req = request(app)[method.toLowerCase()](endpoint)
    .set('Content-Type', 'application/json');

  if (data) {
    req = req.send(data);
  }

  return req;
}

/**
 * Helper methods for common HTTP methods
 */
module.exports = {
  get: (endpoint, token = null) => {
    if (token) {
      return authenticatedRequest('GET', endpoint, token);
    }
    return unauthenticatedRequest('GET', endpoint);
  },

  post: (endpoint, data, token = null) => {
    if (token) {
      return authenticatedRequest('POST', endpoint, token, data);
    }
    return unauthenticatedRequest('POST', endpoint, data);
  },

  put: (endpoint, data, token = null) => {
    if (token) {
      return authenticatedRequest('PUT', endpoint, token, data);
    }
    return unauthenticatedRequest('PUT', endpoint, data);
  },

  delete: (endpoint, token = null) => {
    if (token) {
      return authenticatedRequest('DELETE', endpoint, token);
    }
    return unauthenticatedRequest('DELETE', endpoint);
  },

  patch: (endpoint, data, token = null) => {
    if (token) {
      return authenticatedRequest('PATCH', endpoint, token, data);
    }
    return unauthenticatedRequest('PATCH', endpoint, data);
  }
};

