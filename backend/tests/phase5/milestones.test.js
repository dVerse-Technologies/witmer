const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');
const testData = require('../utils/testData');

describe('Phase 5.2: Milestone Check-ins', () => {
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

  test('should submit milestone check-in', async () => {
    const response = await post('/api/milestones/checkin', {
      milestone_id: 1,
      responses: testData.milestoneCheckin.responses
    }, token);

    expect(response.status).toBe(200);
  });
});

