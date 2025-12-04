const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { post } = require('../utils/requestHelper');
const testData = require('../utils/testData');

describe('Phase 5.1: Two-Tiered Feedback', () => {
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

  test('should submit tool feedback', async () => {
    const response = await post('/api/feedback/tool', testData.toolFeedback, token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('message');
  });
});

