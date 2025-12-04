// Jest setup file - runs before each test file
require('dotenv').config({ path: '.env.test' });

// Set test environment
process.env.NODE_ENV = 'test';

// Ensure JWT_SECRET is set for tests
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test-secret-key-change-in-production-12345';
}

// Increase timeout for database operations
jest.setTimeout(30000);

// Suppress some console logs during tests to reduce noise
const originalLog = console.log;
console.log = (...args) => {
  // Only suppress database cleanup logs
  if (args[0] && typeof args[0] === 'string' && args[0].includes('Database cleaned')) {
    return;
  }
  originalLog(...args);
};

