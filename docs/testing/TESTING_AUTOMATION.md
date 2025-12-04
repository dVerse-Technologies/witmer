# Automated Testing Guide

## Overview

This guide explains how to use the automated testing suite for EA features. The test suite replaces manual Postman testing with automated Jest/Supertest tests.

## Quick Start

1. **Install Dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Set Up Test Database**
   - Tests automatically create `mindn_test_db` if it doesn't exist
   - Or manually: `createdb mindn_test_db`

3. **Run Tests**
   ```bash
   npm test
   ```

## Test Commands

| Command | Description |
|---------|-------------|
| `npm test` | Run all tests |
| `npm run test:watch` | Watch mode for development |
| `npm run test:coverage` | Generate coverage report |
| `npm run test:phase1` | Run Phase 1 tests only |
| `npm run test:phase2` | Run Phase 2 tests only |
| `npm run test:phase3` | Run Phase 3 tests only |
| `npm run test:phase4` | Run Phase 4 tests only |
| `npm run test:phase5` | Run Phase 5 tests only |
| `npm run test:phase6` | Run Phase 6 tests only |
| `npm run test:integration` | Run integration tests only |

## Test Structure

### Phase 1: Dynamic Profile Engine
- `demographics.test.js` - User registration with demographics
- `activityTemplates.test.js` - Activity template CRUD
- `profileValidation.test.js` - Profile validation and check-ins
- `gamification.test.js` - Badges and streaks

### Phase 2: Problem Understanding
- `problemDecomposition.test.js` - SCAMPER and 5 Whys
- `similarityMatching.test.js` - Privacy-preserving matching
- `mindMap.test.js` - Mind map visualization

### Phase 3: Tool Stack Architect
- `recommendations.test.js` - AI-powered recommendations
- `masterclasses.test.js` - Masterclass integration
- `preferences.test.js` - User preferences

### Phase 4: Execution Concierge
- `calendar.test.js` - Calendar integration
- `ar.test.js` - AR integration

### Phase 5: Outcome-Weighted Feedback
- `feedback.test.js` - Two-tiered feedback
- `milestones.test.js` - Milestone check-ins

### Phase 6: Enterprise Intelligence
- `teamDynamics.test.js` - Team dynamics analysis

### Integration Tests
- `authFlow.test.js` - Complete auth flow
- `errorHandling.test.js` - Error scenarios

## Configuration

### Environment Variables

Create `backend/.env.test`:
```env
NODE_ENV=test
DATABASE_URL_TEST=postgresql://postgres:password@localhost:5432/mindn_test_db
JWT_SECRET=test-secret-key
PORT=3002
```

### Test Database

- **Name**: `mindn_test_db`
- **Auto-created**: Yes (if doesn't exist)
- **Auto-cleaned**: Yes (between tests)
- **Schema**: Automatically applied

## Writing Tests

### Example Test

```javascript
const { describe, test, expect, beforeEach } = require('@jest/globals');
const { createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');

describe('My Feature', () => {
  let user;
  let token;

  beforeEach(async () => {
    await cleanTestData();
    user = await createTestUser();
    token = user.token;
  });

  test('should do something', async () => {
    const response = await get('/api/endpoint', token);
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('data');
  });
});
```

## Test Utilities

### Authentication
```javascript
const { createTestUser, getAuthHeader } = require('../utils/authHelper');

// Create user with token
const user = await createTestUser({
  email: 'test@example.com',
  password: 'password123'
});
const token = user.token;
```

### Database Operations
```javascript
const { getUserById, cleanTestData } = require('../utils/dbHelper');

// Get user from database
const dbUser = await getUserById(userId);

// Clean all test data
await cleanTestData();
```

### HTTP Requests
```javascript
const { get, post, put, delete } = require('../utils/requestHelper');

// Authenticated request
const response = await get('/api/endpoint', token);

// POST with data
const response = await post('/api/endpoint', { data: 'value' }, token);
```

## Best Practices

1. **Clean Data**: Always clean test data in `beforeEach`/`afterEach`
2. **Independent Tests**: Each test should work independently
3. **Use Utilities**: Use test utilities instead of duplicating code
4. **Clear Names**: Use descriptive test names
5. **Assertions**: Test both success and error cases

## Troubleshooting

### Tests Fail to Connect to Database
- Check PostgreSQL is running
- Verify `.env.test` configuration
- Ensure test database exists

### Port Already in Use
- Tests use port 3002 by default
- Change `PORT` in `.env.test` if needed

### Schema Errors
- Ensure `tests/setup/schema.sql` is up to date
- Run schema manually if needed

## Coverage

Run coverage report:
```bash
npm run test:coverage
```

View coverage in `backend/coverage/index.html`

## Continuous Integration

Tests are designed to run in CI/CD pipelines:
- Automatic database setup
- No external dependencies
- Fast execution
- Isolated test environment

## Migration from Manual Testing

The automated tests replace the manual Postman testing guide (`docs/testing/TESTING_GUIDE.md`). The manual guide is kept as reference documentation.

### Benefits of Automation
- ✅ Faster execution
- ✅ Consistent results
- ✅ Easy to run in CI/CD
- ✅ Better coverage tracking
- ✅ No manual setup needed

## Support

For issues or questions:
1. Check test output for errors
2. Review test database state
3. Verify environment configuration
4. Check test utilities documentation

