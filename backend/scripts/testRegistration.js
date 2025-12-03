/**
 * Test Registration Script
 * Tests the registration flow to identify the exact error
 */

require('dotenv').config();
const { query } = require('../src/utils/database');

async function testRegistration() {
  console.log('🧪 Testing Registration Flow...\n');

  // Test 1: Check database connection
  console.log('1️⃣ Testing database connection...');
  try {
    const result = await query('SELECT current_database()');
    const dbName = result.rows[0].current_database;
    console.log(`   ✅ Connected to database: ${dbName}`);
    
    if (dbName !== 'mindn_db') {
      console.log(`   ⚠️  WARNING: Connected to '${dbName}' but expected 'mindn_db'!`);
      console.log(`   💡 Check DATABASE_URL in .env file`);
    }
  } catch (error) {
    console.log(`   ❌ Database connection failed: ${error.message}`);
    process.exit(1);
  }

  // Test 2: Check users table exists
  console.log('\n2️⃣ Checking users table...');
  try {
    const result = await query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'users'
      )
    `);
    if (result.rows[0].exists) {
      console.log('   ✅ users table exists');
    } else {
      console.log('   ❌ users table does NOT exist!');
      process.exit(1);
    }
  } catch (error) {
    console.log(`   ❌ Error checking users table: ${error.message}`);
    process.exit(1);
  }

  // Test 3: Check consent_tracking table exists
  console.log('\n3️⃣ Checking consent_tracking table...');
  try {
    const result = await query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'consent_tracking'
      )
    `);
    if (result.rows[0].exists) {
      console.log('   ✅ consent_tracking table exists');
    } else {
      console.log('   ❌ consent_tracking table does NOT exist!');
      process.exit(1);
    }
  } catch (error) {
    console.log(`   ❌ Error checking consent_tracking table: ${error.message}`);
    process.exit(1);
  }

  // Test 4: Check user_context_memory table exists
  console.log('\n4️⃣ Checking user_context_memory table...');
  try {
    const result = await query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'user_context_memory'
      )
    `);
    if (result.rows[0].exists) {
      console.log('   ✅ user_context_memory table exists');
    } else {
      console.log('   ❌ user_context_memory table does NOT exist!');
      process.exit(1);
    }
  } catch (error) {
    console.log(`   ❌ Error checking user_context_memory table: ${error.message}`);
    process.exit(1);
  }

  // Test 5: Try to insert a test user (will rollback)
  console.log('\n5️⃣ Testing user insertion...');
  try {
    await query('BEGIN');
    const testEmail = `test_${Date.now()}@test.com`;
    const passwordHash = '$2a$10$test'; // dummy hash
    
    const result = await query(
      `INSERT INTO users (email, password_hash, role, onboarding_data) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id`,
      [testEmail, passwordHash, 'individual', '{}']
    );
    
    const userId = result.rows[0].id;
    console.log(`   ✅ User insertion works (test user ID: ${userId})`);
    
    // Rollback the test user
    await query('ROLLBACK');
    console.log('   ✅ Test user rolled back');
  } catch (error) {
    await query('ROLLBACK');
    console.log(`   ❌ User insertion failed: ${error.message}`);
    console.log(`   Error code: ${error.code}`);
    console.log(`   Error detail: ${error.detail || 'N/A'}`);
    process.exit(1);
  }

  // Test 6: Check JWT_SECRET
  console.log('\n6️⃣ Checking JWT_SECRET...');
  if (process.env.JWT_SECRET && process.env.JWT_SECRET !== 'your-super-secret-key-change-this-in-production') {
    console.log('   ✅ JWT_SECRET is set');
  } else {
    console.log('   ⚠️  JWT_SECRET is not set or using default value');
    console.log('   💡 Set JWT_SECRET in .env file');
  }

  console.log('\n✅ All registration checks passed!');
  console.log('\n💡 If registration still fails, check:');
  console.log('   1. Backend terminal for exact error message');
  console.log('   2. Browser console (F12) for frontend errors');
  console.log('   3. Make sure backend is restarted after .env changes');
}

testRegistration().catch(error => {
  console.error('\n❌ Test failed:', error.message);
  console.error('Stack:', error.stack);
  process.exit(1);
});

