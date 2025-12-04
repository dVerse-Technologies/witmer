const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createTestUser, getAuthHeader } = require('../utils/authHelper');
const { cleanTestData, getUserById } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');
const testData = require('../utils/testData');

describe('Phase 1.1: Demographic Data Capture', () => {
  let user;
  let token;

  beforeEach(async () => {
    await cleanTestData();
  });

  afterEach(async () => {
    await cleanTestData();
  });

  test('should register user with demographic data', async () => {
    const response = await post('/api/auth/register', {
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

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('token');
    expect(response.body).toHaveProperty('user');
    expect(response.body.user).toHaveProperty('id');
    expect(response.body.user.email).toBe(testData.users.individual.email);

    user = response.body.user;
    token = response.body.token;
  });

  test('should return demographic data in /api/auth/me', async () => {
    user = await createTestUser(testData.users.individual);
    token = user.token;

    const response = await get('/api/auth/me', token);

    expect(response.status).toBe(200);
    expect(response.body.user).toHaveProperty('demographics');
    expect(response.body.user.demographics.age).toBe(testData.users.individual.age);
    expect(response.body.user.demographics.location).toBe(testData.users.individual.location);
    expect(response.body.user.demographics.cultural_background).toBe(testData.users.individual.cultural_background);
    expect(response.body.user.demographics.gender).toBe(testData.users.individual.gender);
  });

  test('should store demographic data in database', async () => {
    user = await createTestUser(testData.users.individual);
    
    const dbUser = await getUserById(user.id);
    
    expect(dbUser).not.toBeNull();
    expect(dbUser.age).toBe(testData.users.individual.age);
    expect(dbUser.location).toBe(testData.users.individual.location);
    expect(dbUser.cultural_background).toBe(testData.users.individual.cultural_background);
    expect(dbUser.gender).toBe(testData.users.individual.gender);
  });

  test('should require consent for registration', async () => {
    const response = await post('/api/auth/register', {
      email: 'test@example.com',
      password: 'password123',
      consent_given: false
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('consent');
  });

  test('should validate email format', async () => {
    const response = await post('/api/auth/register', {
      email: 'invalid-email',
      password: 'password123',
      consent_given: true
    });

    expect(response.status).toBe(400);
  });

  test('should validate password length', async () => {
    const response = await post('/api/auth/register', {
      email: 'test@example.com',
      password: '12345', // Too short
      consent_given: true
    });

    expect(response.status).toBe(400);
  });
});

