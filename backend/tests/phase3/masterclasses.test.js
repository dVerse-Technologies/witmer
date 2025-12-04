const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');

describe('Phase 3.3: Masterclass Integration', () => {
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

  test('should get scheduled masterclasses only', async () => {
    const response = await get('/api/masterclasses/suggestions?problem_type=deadline_stress', token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('masterclasses');
    expect(response.body.masterclasses).toBeInstanceOf(Array);
    // Should only return scheduled masterclasses or ask for notification
    if (response.body.masterclasses.length > 0) {
      response.body.masterclasses.forEach(mc => {
        expect(mc.status).toBe('scheduled');
      });
    } else {
      // If no scheduled masterclasses, should ask for notification
      expect(response.body).toHaveProperty('ask_notification');
    }
  });
});

