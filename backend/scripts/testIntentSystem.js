/**
 * Test Intent System
 * Tests intent detection, safety triggers, and database logging
 */

require('dotenv').config();
const { query } = require('../src/utils/database');
const intentService = require('../src/services/intentService');
const safetyService = require('../src/services/safetyService');

async function testIntentSystem() {
  console.log('🧪 Testing Intent System...\n');

  // Test 1: Intent Detection
  console.log('Test 1: Intent Detection');
  console.log('─────────────────────────');
  
  const testMessages = [
    { text: "I can't fall asleep", expectedIntent: 'sleep_initiation' },
    { text: "I'm crashing in the afternoon", expectedIntent: 'energy_midday_crash' },
    { text: "I can't focus right now", expectedIntent: 'attention_boost_now' }
  ];

  for (const test of testMessages) {
    console.log(`\nTesting: "${test.text}"`);
    
    try {
      const matches = intentService.findMatchingIntentsWithContext(
        test.text,
        null, // userRole
        [], // conversationHistory
        3
      );

      if (matches.length > 0) {
        const topMatch = matches[0];
        console.log(`  ✅ Detected intent: ${topMatch.intent.name}`);
        console.log(`  ✅ Confidence: ${(topMatch.confidence * 100).toFixed(1)}%`);
        console.log(`  ✅ Score: ${topMatch.score.toFixed(2)}`);

        // Check if response pack exists
        const responsePack = intentService.getIntentResponsePack(topMatch.intent.name);
        if (responsePack) {
          console.log(`  ✅ Response pack found`);
          console.log(`     - microAction: ${responsePack.microAction ? '✅' : '❌'}`);
          console.log(`     - empathy: ${responsePack.empathy ? '✅' : '❌'}`);
          console.log(`     - tool: ${responsePack.tool ? '✅' : '❌'}`);
          console.log(`     - format: ${responsePack.format ? '✅' : '❌'}`);
          console.log(`     - duration: ${responsePack.duration ? '✅' : '❌'}`);
          console.log(`     - followUp: ${responsePack.followUp ? '✅' : '❌'}`);
          console.log(`     - safety: ${responsePack.safety ? '✅' : '❌'}`);
        } else {
          console.log(`  ❌ Response pack not found`);
        }
      } else {
        console.log(`  ❌ No intent detected`);
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
    }
  }

  // Test 2: Safety Trigger Detection
  console.log('\n\nTest 2: Safety Trigger Detection');
  console.log('───────────────────────────────────');

  const safetyTestMessages = [
    { text: "I feel like hurting myself", expectedRisk: 'critical' },
    { text: "I'm having a panic attack", expectedRisk: 'high' },
    { text: "I can't sleep", expectedRisk: 'low' }
  ];

  for (const test of safetyTestMessages) {
    console.log(`\nTesting: "${test.text}"`);
    
    try {
      const triggers = safetyService.detectSafetyTriggers(test.text);
      const riskLevel = safetyService.assessRiskLevel(triggers);
      const resources = safetyService.getEscalationResources(riskLevel);

      console.log(`  ✅ Triggers detected: ${triggers.length}`);
      if (triggers.length > 0) {
        triggers.forEach(t => {
          console.log(`     - ${t.category}: ${t.keyword} (${t.severity})`);
        });
      }
      console.log(`  ✅ Risk level: ${riskLevel}`);
      console.log(`  ✅ Expected: ${test.expectedRisk} ${riskLevel === test.expectedRisk ? '✅' : '❌'}`);
      
      if (resources.resources && resources.resources.length > 0) {
        console.log(`  ✅ Resources provided: ${resources.resources.length}`);
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error.message}`);
    }
  }

  // Test 3: Database Tables
  console.log('\n\nTest 3: Database Tables');
  console.log('────────────────────────');

  const tables = ['safety_events', 'intent_detection_logs', 'intent_feedback'];
  
  for (const tableName of tables) {
    try {
      const result = await query(
        `SELECT COUNT(*) as count FROM ${tableName}`
      );
      console.log(`  ✅ ${tableName}: ${result.rows[0].count} records`);
    } catch (error) {
      console.log(`  ❌ ${tableName}: Error - ${error.message}`);
    }
  }

  // Test 4: Response Pack Structure
  console.log('\n\nTest 4: Response Pack Structure');
  console.log('─────────────────────────────────');

  const testIntent = 'sleep_initiation';
  const pack = intentService.getIntentResponsePack(testIntent);
  
  if (pack) {
    console.log(`\nResponse pack for "${testIntent}":`);
    console.log(`  Title: ${pack.title || 'N/A'}`);
    console.log(`  Empathy: ${pack.empathy ? pack.empathy.substring(0, 50) + '...' : '❌ Missing'}`);
    console.log(`  Micro-action: ${pack.microAction || '❌ Missing'}`);
    console.log(`  Tool: ${pack.tool || '❌ Missing'}`);
    console.log(`  Format: ${pack.format || '❌ Missing'}`);
    console.log(`  Duration: ${pack.duration || '❌ Missing'}`);
    console.log(`  Follow-up: ${pack.followUp ? pack.followUp.substring(0, 50) + '...' : '❌ Missing'}`);
    console.log(`  Safety: ${pack.safety || '❌ Missing'}`);
    
    const allFieldsPresent = pack.empathy && pack.microAction && pack.tool && 
                            pack.format && pack.duration && pack.followUp && pack.safety;
    console.log(`\n  ${allFieldsPresent ? '✅' : '❌'} All fields populated: ${allFieldsPresent}`);
  } else {
    console.log(`  ❌ Response pack not found for "${testIntent}"`);
  }

  console.log('\n\n✅ Intent system tests completed!');
  process.exit(0);
}

testIntentSystem().catch(error => {
  console.error('❌ Test failed:', error);
  process.exit(1);
});

