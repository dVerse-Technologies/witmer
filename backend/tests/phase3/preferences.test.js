const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { get, put } = require('../utils/requestHelper');

describe('Phase 3.4: User Preferences', () => {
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

  test('should get user preferences', async () => {
    const response = await get('/api/preferences', token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('preferences');
  });

  test('should update user preferences', async () => {
    const response = await put('/api/preferences', {
      tool_format: 'video',
      notification_enabled: true
    }, token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('preferences');
  });
});

