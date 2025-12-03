/**
 * Fix Users Table Script
 * Adds missing columns to users table if they don't exist
 */

require('dotenv').config();
const { query } = require('../src/utils/database');

async function fixUsersTable() {
  console.log('🔧 Fixing users table...\n');

  try {
    // Check if role column exists
    const roleCheck = await query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'role'
    `);

    if (roleCheck.rows.length === 0) {
      console.log('➕ Adding "role" column...');
      await query(`
        ALTER TABLE users 
        ADD COLUMN role VARCHAR(20) DEFAULT 'individual' 
        CHECK (role IN ('individual', 'manager', 'enterprise_admin'))
      `);
      console.log('   ✅ role column added');
    } else {
      console.log('   ✅ role column already exists');
    }

    // Check if onboarding_data column exists
    const onboardingCheck = await query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'onboarding_data'
    `);

    if (onboardingCheck.rows.length === 0) {
      console.log('➕ Adding "onboarding_data" column...');
      await query(`
        ALTER TABLE users 
        ADD COLUMN onboarding_data JSONB DEFAULT '{}'
      `);
      console.log('   ✅ onboarding_data column added');
    } else {
      console.log('   ✅ onboarding_data column already exists');
    }

    console.log('\n✅ Users table fixed!');
    console.log('\n💡 Now try registration again!');
    
  } catch (error) {
    console.error('❌ Error fixing users table:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

fixUsersTable().catch(error => {
  console.error('❌ Script failed:', error.message);
  process.exit(1);
});

