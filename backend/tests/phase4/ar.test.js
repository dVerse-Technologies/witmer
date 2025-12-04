const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');

describe('Phase 4.3: AR Integration', () => {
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

  test('should generate QR code', async () => {
    const response = await get('/api/ar/qr-code/tool_123?location=main_gym', token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('qr_data');
  });

  test('should get AR preview data', async () => {
    const response = await get('/api/ar/preview/tool_123', token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('instructions');
  });
});

