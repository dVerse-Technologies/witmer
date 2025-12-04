const { getPool, cleanDatabase } = require('../setup/database');

/**
 * Execute a database query
 */
async function query(text, params) {
  const pool = getPool();
  return pool.query(text, params);
}

/**
 * Get a user by ID
 */
async function getUserById(userId) {
  const result = await query(
    'SELECT id, email, role, age, location, cultural_background, gender FROM users WHERE id = $1',
    [userId]
  );
  return result.rows[0] || null;
}

/**
 * Get a user by email
 */
async function getUserByEmail(email) {
  const result = await query(
    'SELECT id, email, role, age, location, cultural_background, gender FROM users WHERE email = $1',
    [email]
  );
  return result.rows[0] || null;
}

/**
 * Delete a user by ID
 */
async function deleteUser(userId) {
  await query('DELETE FROM users WHERE id = $1', [userId]);
}

/**
 * Get all users
 */
async function getAllUsers() {
  const result = await query('SELECT id, email, role FROM users');
  return result.rows;
}

/**
 * Clean all test data
 * Wrapped with error handling to prevent test failures
 */
async function cleanTestData() {
  try {
    await cleanDatabase();
  } catch (error) {
    // If deadlock or other error, log but don't throw
    // Tests will handle missing data
    if (!error.message.includes('deadlock') && !error.message.includes('lock')) {
      console.warn('Warning cleaning test data:', error.message);
    }
    // Silently continue - cleanup failures shouldn't break tests
  }
}

/**
 * Get count of records in a table
 */
async function getTableCount(tableName) {
  const result = await query(`SELECT COUNT(*) as count FROM ${tableName}`);
  return parseInt(result.rows[0].count);
}

/**
 * Check if a record exists
 */
async function recordExists(tableName, conditions) {
  const keys = Object.keys(conditions);
  const values = Object.values(conditions);
  const whereClause = keys.map((key, index) => `${key} = $${index + 1}`).join(' AND ');
  
  const result = await query(
    `SELECT 1 FROM ${tableName} WHERE ${whereClause} LIMIT 1`,
    values
  );
  
  return result.rows.length > 0;
}

module.exports = {
  query,
  getUserById,
  getUserByEmail,
  deleteUser,
  getAllUsers,
  cleanTestData,
  getTableCount,
  recordExists
};

