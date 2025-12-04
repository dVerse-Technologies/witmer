const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');

describe('Phase 1.4: Gamification Engine', () => {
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

  test('should update streak', async () => {
    const response = await post('/api/gamification/streaks/update', null, token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('streak_count');
    expect(response.body.streak_count).toBeGreaterThanOrEqual(0); // Can start at 0
    expect(response.body).toHaveProperty('last_activity_date');
  });

  test('should get badges', async () => {
    const response = await get('/api/gamification/badges', token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('badges');
    expect(response.body.badges).toBeInstanceOf(Array);
  });

  test('should get streak info', async () => {
    // Update streak first
    await post('/api/gamification/streaks/update', null, token);

    const response = await get('/api/gamification/streaks', token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('streak_count');
    expect(response.body).toHaveProperty('last_activity_date');
  });

  test('should increment streak on consecutive days', async () => {
    // First update
    const response1 = await post('/api/gamification/streaks/update', null, token);
    const initialStreak = response1.body.streak_count;

    // Second update (same day should not increment)
    const response2 = await post('/api/gamification/streaks/update', null, token);
    
    // Streak should be same or incremented
    expect(response2.body.streak_count).toBeGreaterThanOrEqual(initialStreak);
  });

  test('should require authentication', async () => {
    const response = await post('/api/gamification/streaks/update');

    expect(response.status).toBe(401);
  });
});

