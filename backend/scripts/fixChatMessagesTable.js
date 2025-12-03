/**
 * Fix Chat Messages Table Script
 * Adds missing columns to chat_messages table if they don't exist
 */

require('dotenv').config();
const { query } = require('../src/utils/database');

async function fixChatMessagesTable() {
  console.log('🔧 Fixing chat_messages table...\n');

  try {
    // Check and add interaction_mode column
    const interactionModeCheck = await query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'chat_messages' AND column_name = 'interaction_mode'
    `);

    if (interactionModeCheck.rows.length === 0) {
      console.log('➕ Adding "interaction_mode" column...');
      await query(`
        ALTER TABLE chat_messages 
        ADD COLUMN interaction_mode VARCHAR(10) DEFAULT 'text' 
        CHECK (interaction_mode IN ('text', 'audio'))
      `);
      console.log('   ✅ interaction_mode column added');
    } else {
      console.log('   ✅ interaction_mode column already exists');
    }

    // Check and add audio_url column
    const audioUrlCheck = await query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'chat_messages' AND column_name = 'audio_url'
    `);

    if (audioUrlCheck.rows.length === 0) {
      console.log('➕ Adding "audio_url" column...');
      await query(`
        ALTER TABLE chat_messages 
        ADD COLUMN audio_url TEXT
      `);
      console.log('   ✅ audio_url column added');
    } else {
      console.log('   ✅ audio_url column already exists');
    }

    // Check and add transcript column
    const transcriptCheck = await query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'chat_messages' AND column_name = 'transcript'
    `);

    if (transcriptCheck.rows.length === 0) {
      console.log('➕ Adding "transcript" column...');
      await query(`
        ALTER TABLE chat_messages 
        ADD COLUMN transcript TEXT
      `);
      console.log('   ✅ transcript column added');
    } else {
      console.log('   ✅ transcript column already exists');
    }

    // Check and add index for interaction_mode if it doesn't exist
    const indexCheck = await query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE tablename = 'chat_messages' AND indexname = 'idx_chat_messages_interaction_mode'
    `);

    if (indexCheck.rows.length === 0) {
      console.log('➕ Adding index for interaction_mode...');
      await query(`
        CREATE INDEX IF NOT EXISTS idx_chat_messages_interaction_mode 
        ON chat_messages(interaction_mode)
      `);
      console.log('   ✅ index added');
    } else {
      console.log('   ✅ index already exists');
    }

    console.log('\n✅ Chat messages table fixed!');
    console.log('\n💡 Now try sending a chat message again!');
    
  } catch (error) {
    console.error('❌ Error fixing chat_messages table:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

fixChatMessagesTable().catch(error => {
  console.error('❌ Script failed:', error.message);
  process.exit(1);
});

