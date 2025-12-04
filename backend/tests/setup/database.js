const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const testConfig = require('../config/testConfig');

let pool = null;
let adminPool = null; // Pool for admin operations (creating/dropping database)

/**
 * Get admin pool (connects to postgres database for admin operations)
 */
function getAdminPool() {
  if (!adminPool) {
    adminPool = new Pool({
      host: testConfig.database.host,
      port: testConfig.database.port,
      database: 'postgres', // Connect to default postgres database
      user: testConfig.database.user,
      password: testConfig.database.password
    });
  }
  return adminPool;
}

/**
 * Get test database pool
 */
function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: testConfig.database.connectionString,
      ssl: false
    });
  }
  return pool;
}

/**
 * Create test database if it doesn't exist
 */
async function createTestDatabase() {
  const adminPool = getAdminPool();
  const dbName = testConfig.database.database;
  
  try {
    // Check if database exists
    const result = await adminPool.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName]
    );
    
    if (result.rows.length === 0) {
      // Create database
      await adminPool.query(`CREATE DATABASE ${dbName}`);
      console.log(`✅ Created test database: ${dbName}`);
    } else {
      console.log(`✅ Test database already exists: ${dbName}`);
    }
  } catch (error) {
    console.error('❌ Error creating test database:', error.message);
    throw error;
  }
}

/**
 * Drop test database (use with caution)
 */
async function dropTestDatabase() {
  const adminPool = getAdminPool();
  const dbName = testConfig.database.database;
  
  try {
    // Terminate all connections to the database
    await adminPool.query(`
      SELECT pg_terminate_backend(pg_stat_activity.pid)
      FROM pg_stat_activity
      WHERE pg_stat_activity.datname = $1
        AND pid <> pg_backend_pid()
    `, [dbName]);
    
    // Drop database
    await adminPool.query(`DROP DATABASE IF EXISTS ${dbName}`);
    console.log(`✅ Dropped test database: ${dbName}`);
  } catch (error) {
    console.error('❌ Error dropping test database:', error.message);
    throw error;
  }
}

/**
 * Run schema SQL file
 */
async function runSchema() {
  const pool = getPool();
  const schemaPath = path.join(__dirname, 'schema.sql');
  
  try {
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    // Execute the entire schema SQL
    // PostgreSQL will handle IF NOT EXISTS clauses
    await pool.query(schemaSQL);
    console.log('✅ Schema executed successfully');
  } catch (error) {
    // If error is about triggers already existing, try to drop them first
    if (error.message.includes('trigger') && error.message.includes('already exists')) {
      console.log('⚠️  Triggers already exist, dropping and recreating...');
      try {
        await pool.query('DROP TRIGGER IF EXISTS update_users_updated_at ON users;');
        await pool.query('DROP TRIGGER IF EXISTS update_context_updated_at ON user_context_memory;');
        // Re-run schema
        await pool.query(schemaSQL);
        console.log('✅ Schema executed successfully after dropping triggers');
      } catch (retryError) {
        console.error('❌ Error running schema after retry:', retryError.message);
        throw retryError;
      }
    } else {
      console.error('❌ Error running schema:', error.message);
      throw error;
    }
  }
}

/**
 * Clean all tables (truncate, preserving structure)
 * Uses advisory locks to prevent concurrent cleanup operations
 */
async function cleanDatabase() {
  const pool = getPool();
  const maxRetries = 3;
  const lockId = 12345; // Advisory lock ID for cleanup operations
  let retryCount = 0;
  
  while (retryCount < maxRetries) {
    const client = await pool.connect();
    try {
      // Set lock timeout to avoid hanging
      await client.query('SET lock_timeout = 2000'); // 2 second timeout
      
      // Try to acquire advisory lock (non-blocking)
      const lockResult = await client.query('SELECT pg_try_advisory_lock($1) as acquired', [lockId]);
      
      if (!lockResult.rows[0].acquired) {
        // Lock is held by another process, wait and retry
        client.release();
        retryCount++;
        if (retryCount < maxRetries) {
          const waitTime = retryCount * 300; // Exponential backoff: 300ms, 600ms, 900ms
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        } else {
          console.warn('⚠️  Could not acquire cleanup lock after retries, skipping cleanup');
          return;
        }
      }

      try {
        await client.query('BEGIN');
        
        // Disable foreign key checks temporarily
        await client.query('SET session_replication_role = replica;');
        
        // Get all table names ordered by dependencies (child tables first)
        const result = await client.query(`
          SELECT tablename 
          FROM pg_tables 
          WHERE schemaname = 'public'
          ORDER BY tablename DESC
        `);
        
        // Truncate all tables in reverse order (to handle dependencies)
        for (const row of result.rows) {
          try {
            await client.query(`TRUNCATE TABLE "${row.tablename}" CASCADE`);
          } catch (err) {
            // If deadlock, break and retry
            if (err.message.includes('deadlock') || err.code === '40P01') {
              await client.query('ROLLBACK');
              throw err;
            }
            // Ignore other errors
            if (!err.message.includes('does not exist')) {
              console.warn(`Warning truncating ${row.tablename}: ${err.message}`);
            }
          }
        }
        
        // Re-enable foreign key checks
        await client.query('SET session_replication_role = DEFAULT;');
        
        await client.query('COMMIT');
        console.log('✅ Database cleaned successfully');
        return; // Success, exit function
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {}); // Ignore rollback errors
        throw error;
      } finally {
        // Release advisory lock
        await client.query('SELECT pg_advisory_unlock($1)', [lockId]).catch(() => {});
        client.release();
      }
    } catch (error) {
      // Release lock if we still have it
      try {
        await client.query('SELECT pg_advisory_unlock($1)', [lockId]).catch(() => {});
      } catch {}
      client.release();
      
      // If deadlock, wait and retry
      if (error.message.includes('deadlock') || error.code === '40P01' || error.message.includes('lock')) {
        retryCount++;
        if (retryCount < maxRetries) {
          const waitTime = retryCount * 300; // Exponential backoff: 300ms, 600ms, 900ms
          console.log(`⚠️  Deadlock detected (attempt ${retryCount}/${maxRetries}), waiting ${waitTime}ms...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue; // Retry
        }
      }
      
      // If not a deadlock or max retries reached, log and don't throw
      if (retryCount >= maxRetries) {
        console.error('❌ Error cleaning database after retries:', error.message);
      } else {
        console.error('❌ Error cleaning database:', error.message);
      }
      // Don't throw - allow tests to continue
      return;
    }
  }
}

/**
 * Close all database connections
 */
async function closeConnections() {
  if (pool) {
    await pool.end();
    pool = null;
  }
  if (adminPool) {
    await adminPool.end();
    adminPool = null;
  }
}

/**
 * Initialize test database (create if needed, run schema)
 */
async function initializeTestDatabase() {
  try {
    await createTestDatabase();
    await runSchema();
  } catch (error) {
    console.error('❌ Error initializing test database:', error.message);
    throw error;
  }
}

module.exports = {
  getPool,
  getAdminPool,
  createTestDatabase,
  dropTestDatabase,
  runSchema,
  cleanDatabase,
  closeConnections,
  initializeTestDatabase
};

