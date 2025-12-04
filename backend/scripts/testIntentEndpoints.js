/**
 * Test Intent System Endpoints
 * Tests the actual API endpoints for intent detection, feedback, and analytics
 * 
 * Usage: node scripts/testIntentEndpoints.js [auth_token]
 * 
 * Note: Requires a valid auth token. Get one by logging in through the frontend
 * and checking the browser's localStorage or network tab.
 */

require('dotenv').config();
const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:3001/api';
const AUTH_TOKEN = process.argv[2];

if (!AUTH_TOKEN) {
  console.error('❌ Error: Auth token required');
  console.log('\nUsage: node scripts/testIntentEndpoints.js <auth_token>');
  console.log('\nTo get an auth token:');
  console.log('  1. Log in through the frontend');
  console.log('  2. Open browser DevTools → Application → Local Storage');
  console.log('  3. Copy the "token" value');
  console.log('  4. Run: node scripts/testIntentEndpoints.js <token>');
  process.exit(1);
}

const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${AUTH_TOKEN}`
};

async function testEndpoints() {
  console.log('🧪 Testing Intent System Endpoints...\n');
  console.log(`API URL: ${API_URL}\n`);

  let detectionLogId = null;

  // Test 1: Send chat message with intent
  console.log('Test 1: Send Chat Message (Intent Detection)');
  console.log('─────────────────────────────────────────────');
  
  try {
    const response = await axios.post(
      `${API_URL}/chat/message`,
      { message: "I can't fall asleep, my mind is racing" },
      { headers }
    );

    console.log('✅ Message sent successfully');
    console.log(`   Response length: ${response.data.response?.length || 0} characters`);
    
    if (response.data.intent) {
      console.log(`   ✅ Intent detected: ${response.data.intent.name}`);
      console.log(`   ✅ Confidence: ${(response.data.intent.confidence * 100).toFixed(1)}%`);
      
      if (response.data.intent.responsePack) {
        const pack = response.data.intent.responsePack;
        console.log(`   ✅ Response pack received:`);
        console.log(`      - microAction: ${pack.microAction ? '✅' : '❌'}`);
        console.log(`      - tool: ${pack.tool || 'N/A'}`);
        console.log(`      - duration: ${pack.duration || 'N/A'}`);
        console.log(`      - format: ${pack.format || 'N/A'}`);
      }
    } else {
      console.log('   ⚠️  No intent detected');
    }

    if (response.data.safety && response.data.safety.riskLevel !== 'low') {
      console.log(`   ⚠️  Safety risk detected: ${response.data.safety.riskLevel}`);
    }

    // Get detection log ID from database for feedback test
    // Note: In a real scenario, the detection_log_id would be returned in the response
    // For now, we'll query the database
    const { query } = require('../src/utils/database');
    const logResult = await query(
      `SELECT id FROM intent_detection_logs 
       WHERE user_id = (SELECT id FROM users WHERE email = (SELECT email FROM users LIMIT 1))
       ORDER BY created_at DESC LIMIT 1`
    );
    if (logResult.rows.length > 0) {
      detectionLogId = logResult.rows[0].id;
      console.log(`   ✅ Detection log ID: ${detectionLogId}`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.response?.data?.error || error.message}`);
  }

  // Test 2: Safety trigger detection
  console.log('\n\nTest 2: Safety Trigger Detection');
  console.log('─────────────────────────────────');
  
  try {
    const response = await axios.post(
      `${API_URL}/chat/message`,
      { message: "I'm having a panic attack" },
      { headers }
    );

    console.log('✅ Message sent successfully');
    
    if (response.data.safety) {
      console.log(`   ✅ Safety info received:`);
      console.log(`      - Risk level: ${response.data.safety.riskLevel}`);
      console.log(`      - Triggers: ${response.data.safety.triggers?.length || 0}`);
      
      if (response.data.safety.resources) {
        console.log(`      - Resources provided: ${response.data.safety.resources.resources?.length || 0}`);
      }
    } else {
      console.log('   ⚠️  No safety info in response');
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.response?.data?.error || error.message}`);
  }

  // Test 3: Intent feedback (if detection log ID available)
  console.log('\n\nTest 3: Intent Feedback');
  console.log('───────────────────────');
  
  if (detectionLogId) {
    try {
      const response = await axios.post(
        `${API_URL}/chat/intents/feedback`,
        {
          detection_log_id: detectionLogId,
          intent_correct: true,
          response_helpful: true,
          feedback_text: 'Test feedback from automated test'
        },
        { headers }
      );

      console.log('✅ Feedback submitted successfully');
      console.log(`   Feedback ID: ${response.data.feedback?.id}`);
      console.log(`   Intent correct: ${response.data.feedback?.intent_correct}`);
      console.log(`   Response helpful: ${response.data.feedback?.response_helpful}`);
    } catch (error) {
      console.log(`   ❌ Error: ${error.response?.data?.error || error.message}`);
    }
  } else {
    console.log('   ⚠️  Skipped (no detection log ID available)');
    console.log('   Note: Detection log ID would normally be returned in chat response');
  }

  // Test 4: Analytics endpoint (requires admin token)
  console.log('\n\nTest 4: Analytics Endpoint');
  console.log('──────────────────────────');
  
  try {
    const response = await axios.get(
      `${API_URL}/admin/intent-analytics`,
      { headers }
    );

    console.log('✅ Analytics retrieved successfully');
    console.log(`   Total detections: ${response.data.statistics?.totalDetections || 0}`);
    console.log(`   Unique intents: ${response.data.statistics?.uniqueIntents?.length || 0}`);
    console.log(`   Accuracy rate: ${((response.data.statistics?.accuracyRate || 0) * 100).toFixed(1)}%`);
    console.log(`   Helpfulness rate: ${((response.data.statistics?.helpfulnessRate || 0) * 100).toFixed(1)}%`);
  } catch (error) {
    if (error.response?.status === 403) {
      console.log('   ⚠️  Access denied (requires admin role)');
    } else {
      console.log(`   ❌ Error: ${error.response?.data?.error || error.message}`);
    }
  }

  console.log('\n\n✅ Endpoint tests completed!');
  console.log('\nNote: Some tests may require specific user roles or data to be present.');
}

testEndpoints().catch(error => {
  console.error('❌ Test failed:', error.message);
  process.exit(1);
});

