# EA Features - Automated Testing Suite

## Overview

This directory contains comprehensive automated tests for all 6 phases of the Execution Assistant (EA) features. Tests use Jest and Supertest for API endpoint testing.

## Test Structure

```
tests/
├── setup/              # Database setup and configuration
├── utils/              # Test utilities and helpers
├── config/             # Test configuration
├── phase1/             # Phase 1: Dynamic Profile Engine
├── phase2/             # Phase 2: Problem Understanding
├── phase3/             # Phase 3: Tool Stack Architect
├── phase4/             # Phase 4: Execution Concierge
├── phase5/             # Phase 5: Outcome-Weighted Feedback
├── phase6/             # Phase 6: Enterprise Intelligence
└── integration/        # Integration and end-to-end tests
```

## Prerequisites

1. **Test Database**: A separate PostgreSQL database (`mindn_test_db`) is required
2. **Environment Variables**: Create `.env.test` file (see setup)
3. **Dependencies**: Install test dependencies with `npm install`

## Running Tests

### Run All Tests
```bash
npm test
```

### Run Specific Phase
```bash
npm run test:phase1  # Phase 1 tests
npm run test:phase2  # Phase 2 tests
npm run test:phase3  # Phase 3 tests
npm run test:phase4  # Phase 4 tests
npm run test:phase5  # Phase 5 tests
npm run test:phase6  # Phase 6 tests
npm run test:integration  # Integration tests
```

### Watch Mode
```bash
npm run test:watch
```

### Coverage Report
```bash
npm run test:coverage
```

## Test Database Setup

The test suite uses a separate database (`mindn_test_db`) to avoid affecting production data.

### Automatic Setup
Tests automatically:
1. Create test database if it doesn't exist
2. Run schema migrations
3. Clean data between tests

### Manual Setup (if needed)
```bash
# Create test database
createdb mindn_test_db

# Run schema
psql -U postgres -d mindn_test_db -f tests/setup/schema.sql
```

## Writing New Tests

### Basic Test Structure
```javascript
const { describe, test, expect, beforeEach, afterEach } = require('@jest/globals');
const { createTestUser } = require('../utils/authHelper');
const { cleanTestData } = require('../utils/dbHelper');
const { get, post } = require('../utils/requestHelper');

describe('Feature Name', () => {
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

  test('should do something', async () => {
    const response = await get('/api/endpoint', token);
    expect(response.status).toBe(200);
  });
});
```

### Test Utilities

- **authHelper**: Create test users, get tokens
- **dbHelper**: Database operations, cleanup
- **requestHelper**: HTTP request helpers
- **testData**: Test data fixtures

## Test Coverage

- **Phase 1**: Demographics, Activity Templates, Profile Validation, Gamification
- **Phase 2**: Problem Decomposition, Similarity Matching, Mind Maps
- **Phase 3**: Recommendations, Masterclasses, Preferences
- **Phase 4**: Calendar, AR Integration, Virtual Trainer
- **Phase 5**: Feedback, Milestones, Learning
- **Phase 6**: Team Dynamics, Organizational Recommendations

## Troubleshooting

### Database Connection Issues
- Check `.env.test` configuration
- Verify PostgreSQL is running
- Ensure test database exists

### Test Failures
- Check test database is clean
- Verify schema is up to date
- Check server is not running on test port

## Notes

- Tests run against a separate test database
- Data is cleaned between test files
- Each test should be independent
- Use test utilities for common operations

