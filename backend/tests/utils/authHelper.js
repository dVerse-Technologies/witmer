const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool } = require('../setup/database');
const testConfig = require('../config/testConfig');

/**
 * Create a test user and return user object with token
 */
async function createTestUser(userData = {}) {
  // Generate unique email with better randomness
  const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}-${Math.random().toString(36).substring(2, 15)}`;
  const {
    email = `test${uniqueId}@example.com`,
    password = 'password123',
    role = 'individual',
    onboarding_data = {
      role: 'SALES',
      experience: '5 years',
      industry: 'Technology'
    },
    age = 30,
    location = 'San Francisco, USA',
    cultural_background = 'Asian',
    gender = 'male',
    consent_given = true
  } = userData;

  const pool = getPool();
  const passwordHash = await bcrypt.hash(password, 10);

  // Enhanced onboarding data
  const enhancedOnboardingData = {
    ...onboarding_data,
    age: age || onboarding_data.age,
    location: location || onboarding_data.location,
    cultural_background: cultural_background || onboarding_data.cultural_background,
    gender: gender || onboarding_data.gender
  };

  // Create user
  const userResult = await pool.query(
    `INSERT INTO users (email, password_hash, role, onboarding_data, age, location, cultural_background, gender) 
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
     RETURNING id, email, role, created_at`,
    [
      email,
      passwordHash,
      role,
      JSON.stringify(enhancedOnboardingData),
      age || null,
      location || null,
      cultural_background || null,
      gender || null
    ]
  );

  const user = userResult.rows[0];

  // Initialize user context memory
  const fixedMentorBackstory = `You are Mindn, a professional AI mental health and productivity mentor.`;
  
  await pool.query(
    `INSERT INTO user_context_memory (user_id, ai_backstory, key_memories, preferences, chat_summary, timezone, preferred_times, proactive_enabled)
     VALUES ($1, $2, '', '{}', '', 'UTC', '{}', true)`,
    [user.id, fixedMentorBackstory]
  );

  // Generate token
  const token = jwt.sign(
    { userId: user.id, email: user.email },
    testConfig.jwt.secret,
    { expiresIn: '7d' }
  );

  return {
    ...user,
    password, // Return password for login tests
    token
  };
}

/**
 * Get auth token for a user
 */
async function getAuthToken(email, password) {
  const pool = getPool();
  
  const result = await pool.query(
    'SELECT id, email, password_hash FROM users WHERE email = $1',
    [email]
  );

  if (result.rows.length === 0) {
    throw new Error('User not found');
  }

  const user = result.rows[0];
  const isValid = await bcrypt.compare(password, user.password_hash);

  if (!isValid) {
    throw new Error('Invalid password');
  }

  const token = jwt.sign(
    { userId: user.id, email: user.email },
    testConfig.jwt.secret,
    { expiresIn: '7d' }
  );

  return token;
}

/**
 * Get auth header string
 */
function getAuthHeader(token) {
  return `Bearer ${token}`;
}

/**
 * Create a manager user
 */
async function createManagerUser(userData = {}) {
  return createTestUser({
    ...userData,
    role: 'manager'
  });
}

/**
 * Create an admin user
 */
async function createAdminUser(userData = {}) {
  return createTestUser({
    ...userData,
    role: 'enterprise_admin'
  });
}

module.exports = {
  createTestUser,
  getAuthToken,
  getAuthHeader,
  createManagerUser,
  createAdminUser
};

