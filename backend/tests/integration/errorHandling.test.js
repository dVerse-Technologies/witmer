const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');

describe('Integration: Error Handling', () => {
  beforeEach(async () => {
    // Skip cleanup if no data exists - these tests don't create data
    try {
      await cleanTestData();
    } catch (error) {
      // Ignore cleanup errors for tests that don't modify data
      if (!error.message.includes('deadlock')) {
        console.warn('Cleanup warning:', error.message);
      }
    }
  });

  afterEach(async () => {
    // Skip cleanup if no data exists - these tests don't create data
    try {
      await cleanTestData();
    } catch (error) {
      // Ignore cleanup errors for tests that don't modify data
      if (!error.message.includes('deadlock')) {
        console.warn('Cleanup warning:', error.message);
      }
    }
  });

  test('should handle 404 for non-existent routes', async () => {
    const response = await get('/api/nonexistent', null);

    expect(response.status).toBe(404);
  });

  test('should handle invalid JSON', async () => {
    const response = await post('/api/auth/register', 'invalid json', null);

    expect(response.status).toBe(400);
  });

  test('should handle missing authentication', async () => {
    const response = await get('/api/templates', null);

    expect(response.status).toBe(401);
  });
});

