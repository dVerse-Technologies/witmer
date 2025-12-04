const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');
const testData = require('../utils/testData');

describe('Phase 4.2: Calendar Integration', () => {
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

  test('should schedule item with calendar invite confirmation', async () => {
    const response = await post('/api/calendar/schedule', {
      content_type: testData.calendarEvent.content_type,
      content_id: testData.calendarEvent.content_id,
      scheduled_at: testData.calendarEvent.scheduled_at,
      send_calendar_invite: true
    }, token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('scheduled_item');
  });
});

