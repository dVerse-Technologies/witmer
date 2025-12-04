const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');

describe('Phase 3.1: AI-Powered Recommendations', () => {
  let user;
  let token;

  beforeEach(async () => {
    await cleanTestData();
    user = await createTestUser();
    token = user.token;
  });

  afterEach(async () => {
    await cleanTestData();
  });

  test('should get content recommendations', async () => {
    const response = await get('/api/recommendations', token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('recommendations');
    expect(response.body.recommendations).toBeInstanceOf(Array);
  });

  test('should get micro-habit suggestions', async () => {
    const response = await get('/api/recommendations/micro-habits', token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('micro_habits');
    expect(response.body.micro_habits).toBeInstanceOf(Array);
  });
});

