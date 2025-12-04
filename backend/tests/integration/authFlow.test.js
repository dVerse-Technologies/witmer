const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');
const testData = require('../utils/testData');

describe('Integration: Complete Auth Flow', () => {
  beforeEach(async () => {
    await cleanTestData();
  });

  afterEach(async () => {
    await cleanTestData();
  });

  test('should complete full registration -> login -> profile flow', async () => {
    // Register
    const registerResponse = await post('/api/auth/register', {
      email: testData.users.individual.email,
      password: testData.users.individual.password,
      role: 'individual',
      onboarding_data: testData.users.individual.onboarding_data,
      age: testData.users.individual.age,
      location: testData.users.individual.location,
      cultural_background: testData.users.individual.cultural_background,
      gender: testData.users.individual.gender,
      consent_given: true
    });

    expect(registerResponse.status).toBe(201);
    const token = registerResponse.body.token;

    // Get profile
    const profileResponse = await get('/api/auth/me', token);
    expect(profileResponse.status).toBe(200);
    expect(profileResponse.body.user.email).toBe(testData.users.individual.email);
  });
});

