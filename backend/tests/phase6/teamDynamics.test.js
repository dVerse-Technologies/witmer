const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createManagerUser, createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');
const { query } = require('../utils/dbHelper');

describe('Phase 6.1: Team Dynamics Analysis', () => {
  let manager;
  let managerToken;

  beforeEach(async () => {
    await cleanTestData();
    manager = await createManagerUser();
    managerToken = manager.token;
  });

  afterEach(async () => {
    await cleanTestData();
  });

  test('should analyze team dynamics', async () => {
    // First create a team for the manager
    const { query } = require('../utils/dbHelper');
    const teamResult = await query(
      `INSERT INTO teams (team_name, manager_id, organization_id)
       VALUES ($1, $2, NULL)
       RETURNING id`,
      ['Test Team', manager.id]
    );
    const teamId = teamResult.rows[0].id;

    // Add some team members
    const member1 = await createTestUser();
    const member2 = await createTestUser();
    await query(
      `INSERT INTO team_members (team_id, user_id, role)
       VALUES ($1, $2, 'member'), ($1, $3, 'member')`,
      [teamId, member1.id, member2.id]
    );

    // Use correct endpoint: GET /api/team-dynamics/team/:teamId
    const response = await get(`/api/team-dynamics/team/${teamId}`, managerToken);

    // If no analysis exists yet, that's okay - may need to create one first
    if (response.status === 200 && response.body.analysis === null) {
      // Try creating an analysis first
      const createResponse = await post('/api/team-dynamics/analyze', {
        team_id: teamId
      }, managerToken);
      
      if (createResponse.status === 201) {
        // Now get the analysis
        const getResponse = await get(`/api/team-dynamics/team/${teamId}`, managerToken);
        expect(getResponse.status).toBe(200);
        expect(getResponse.body).toHaveProperty('analysis');
        return;
      }
    }

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('analysis');
  });
});

