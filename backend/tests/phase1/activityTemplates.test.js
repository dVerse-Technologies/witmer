const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post, put } = require('../utils/requestHelper');
const testData = require('../utils/testData');

describe('Phase 1.2: Activity Templates System', () => {
  let user;
  let token;
  let templateId;

  beforeEach(async () => {
    await cleanTestData();
    user = await createTestUser(testData.users.individual);
    token = user.token;
  });

  afterEach(async () => {
    await cleanTestData();
  });

  test('should save activity template', async () => {
    const response = await post('/api/templates', testData.activityTemplate, token);

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('template');
    expect(response.body.template).toHaveProperty('id');
    expect(response.body.template.role).toBe(testData.activityTemplate.role);
    expect(response.body.template.problem_type).toBe(testData.activityTemplate.problem_type);
    expect(response.body.template.success_rate).toBe('100.00');
    expect(response.body.template.usage_count).toBe(1);

    templateId = response.body.template.id;
  });

  test('should get template suggestions', async () => {
    // First create a template
    const createResponse = await post('/api/templates', testData.activityTemplate, token);
    templateId = createResponse.body.template.id;

    // Then get suggestions
    const response = await get(
      `/api/templates/suggestions?role=${testData.activityTemplate.role}&problem_type=${testData.activityTemplate.problem_type}`,
      token
    );

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('templates');
    expect(response.body.templates).toBeInstanceOf(Array);
    expect(response.body.templates.length).toBeGreaterThan(0);
    expect(response.body.templates[0]).toHaveProperty('zone_mapping');
    expect(response.body.templates[0]).toHaveProperty('tool_sequence');
  });

  test('should update template with outcome', async () => {
    // Create template first
    const createResponse = await post('/api/templates', testData.activityTemplate, token);
    templateId = createResponse.body.template.id;

    // Wait a bit to ensure template is saved
    await new Promise(resolve => setTimeout(resolve, 100));

    // Update with new outcome
    const updateData = {
      resolved: true,
      outcome_metrics: {
        time_to_resolve: 10,
        satisfaction: 9
      }
    };

    const response = await put(`/api/templates/${templateId}/outcome`, updateData, token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('success_rate');
    expect(response.body).toHaveProperty('usage_count');
    expect(response.body.usage_count).toBeGreaterThanOrEqual(1); // At least 1
  });

  test('should get template by ID', async () => {
    // Create template first
    const createResponse = await post('/api/templates', testData.activityTemplate, token);
    templateId = createResponse.body.template.id;

    // Get template by ID
    const response = await get(`/api/templates/${templateId}`, token);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('template');
    expect(response.body.template.id).toBe(templateId);
    expect(response.body.template.zone_mapping).toBeInstanceOf(Object);
    expect(response.body.template.tool_sequence).toBeInstanceOf(Array);
  });

  test('should return 404 for non-existent template', async () => {
    const response = await get('/api/templates/99999', token);

    expect(response.status).toBe(404);
  });

  test('should require authentication', async () => {
    const response = await post('/api/templates', testData.activityTemplate);

    expect(response.status).toBe(401);
  });

  test('should validate required fields', async () => {
    const invalidTemplate = {
      role: 'SALES'
      // Missing problem_type, zone_mapping, tool_sequence
    };

    const response = await post('/api/templates', invalidTemplate, token);

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('required fields');
  });
});

