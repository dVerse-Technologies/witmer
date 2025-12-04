/**
 * Database Check Script
 * Checks if required tables exist in the database
 */

require('dotenv').config();
const { query } = require('../src/utils/database');

async function checkDatabase() {
  console.log('🔍 Checking database tables...\n');

  const requiredTables = [
    'users',
    'user_context_memory',
    'consent_tracking',
    'chat_messages',
    'organizations',
    'teams',
    'content',
    'favorites',
    'scheduled_items',
    'assessments',
    'safety_events',
    'intent_detection_logs',
    'intent_feedback'
  ];

  const results = {
    exists: [],
    missing: []
  };

  for (const tableName of requiredTables) {
    try {
      const result = await query(
        `SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        )`,
        [tableName]
      );

      const exists = result.rows[0].exists;
      
      if (exists) {
        results.exists.push(tableName);
        console.log(`✅ ${tableName} - EXISTS`);
      } else {
        results.missing.push(tableName);
        console.log(`❌ ${tableName} - MISSING`);
      }
    } catch (error) {
      console.error(`❌ Error checking ${tableName}:`, error.message);
      results.missing.push(tableName);
    }
  }

  console.log('\n📊 Summary:');
  console.log(`✅ Found: ${results.exists.length} tables`);
  console.log(`❌ Missing: ${results.missing.length} tables`);

  if (results.missing.length > 0) {
    console.log('\n⚠️  Missing tables:');
    results.missing.forEach(table => console.log(`   - ${table}`));
    console.log('\n💡 Solution: Run database/schema.sql to create missing tables');
    console.log('   Command: psql -U postgres -d mindn_db -f database/schema.sql');
    process.exit(1);
  } else {
    console.log('\n✅ All required tables exist!');
    process.exit(0);
  }
}

checkDatabase().catch(error => {
  console.error('❌ Database check failed:', error.message);
  console.error('\n💡 Make sure:');
  console.error('   1. PostgreSQL is running');
  console.error('   2. DATABASE_URL in .env is correct');
  console.error('   3. Database "mindn_db" exists');
  process.exit(1);
});

