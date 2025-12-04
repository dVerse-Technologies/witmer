const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');
const testData = require('../utils/testData');

describe('Phase 2.1: Problem Decomposition (SCAMPER & 5 Whys)', () => {
  let user;
  let token;
  let sessionId;

  beforeEach(async () => {
    await cleanTestData();
    user = await createTestUser();
    token = user.token;
  });

  afterEach(async () => {
    await cleanTestData();
  });

  test('should start SCAMPER session', async () => {
    const response = await post('/api/problem-decomposition/start', {
      problem: testData.problemDecomposition.problem,
      framework: 'SCAMPER'
    }, token);

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('session');
    expect(response.body.session.framework_type || response.body.session.framework).toBe('SCAMPER');
    expect(response.body).toHaveProperty('current_question');

    sessionId = response.body.session.id;
  });

  test('should start 5 Whys session', async () => {
    const response = await post('/api/problem-decomposition/start', {
      problem: testData.problemDecomposition.problem,
      framework: '5_WHYS'
    }, token);

    expect(response.status).toBe(201); // Route returns 201 for created resource
    expect(response.body.session.framework_type || response.body.session.framework).toBe('5_WHYS');
  });

  test('should submit answer to session', async () => {
    // Start session first
    const startResponse = await post('/api/problem-decomposition/start', {
      problem: testData.problemDecomposition.problem,
      framework: 'SCAMPER'
    }, token);
    sessionId = startResponse.body.session.id;

    // Submit answer
    const response = await post(`/api/problem-decomposition/${sessionId}/answer`, {
      answer: 'Test answer'
    }, token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('message');
    expect(response.body.message).toBe('Answer submitted');
    // Response may have different structure, check for either session or next_question
    expect(response.body).toHaveProperty('session_id');
  });

  test('should get session by ID', async () => {
    const startResponse = await post('/api/problem-decomposition/start', {
      problem: testData.problemDecomposition.problem,
      framework: 'SCAMPER'
    }, token);
    sessionId = startResponse.body.session.id;

    const response = await get(`/api/problem-decomposition/${sessionId}`, token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('session');
    expect(response.body.session.id).toBe(sessionId);
  });

  test('should get session result', async () => {
    const startResponse = await post('/api/problem-decomposition/start', {
      problem: testData.problemDecomposition.problem,
      framework: 'SCAMPER'
    }, token);
    sessionId = startResponse.body.session.id;

    // Try to get result (may not be complete yet)
    const response = await get(`/api/problem-decomposition/${sessionId}/result`, token);

    // Should either return result or say not complete
    expect([200, 400]).toContain(response.status);
  });

  test('should validate framework type', async () => {
    const response = await post('/api/problem-decomposition/start', {
      problem: testData.problemDecomposition.problem,
      framework: 'INVALID'
    }, token);

    expect(response.status).toBe(400);
  });
});

