/**
 * Test Content Endpoints
 * Tests all content management endpoints
 */

require('dotenv').config();
const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:3001/api';
const AUTH_TOKEN = process.argv[2];

if (!AUTH_TOKEN) {
  console.error('❌ Error: Auth token required');
  console.log('\nUsage: node scripts/testContentEndpoints.js <auth_token>');
  console.log('\nTo get an auth token:');
  console.log('  1. Log in through the frontend');
  console.log('  2. Open browser DevTools → Application → Local Storage');
  console.log('  3. Copy the "token" value');
  process.exit(1);
}

const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${AUTH_TOKEN}`
};

async function testEndpoints() {
  console.log('🧪 Testing Content Management Endpoints...\n');
  console.log(`API URL: ${API_URL}\n`);

  let contentId = null;
  let errors = [];

  // Test 1: List all content
  console.log('Test 1: List All Content');
  console.log('─────────────────────────');
  try {
    const response = await axios.get(`${API_URL}/content?limit=5`, { headers });
    console.log(`✅ Status: ${response.status}`);
    console.log(`   Content items: ${response.data.content?.length || 0}`);
    console.log(`   Total: ${response.data.pagination?.total || 0}`);
    
    if (response.data.content && response.data.content.length > 0) {
      contentId = response.data.content[0].id;
      console.log(`   First item: "${response.data.content[0].title}" (ID: ${contentId})`);
    }
  } catch (error) {
    console.log(`❌ Error: ${error.response?.data?.error || error.message}`);
    errors.push('List content');
  }

  // Test 2: Filter by content type
  console.log('\nTest 2: Filter by Content Type');
  console.log('───────────────────────────────');
  try {
    const response = await axios.get(`${API_URL}/content?content_type=program`, { headers });
    console.log(`✅ Status: ${response.status}`);
    console.log(`   Programs found: ${response.data.content?.length || 0}`);
    if (response.data.content && response.data.content.length > 0) {
      const allPrograms = response.data.content.every(c => c.content_type === 'program');
      console.log(`   All are programs: ${allPrograms ? '✅' : '❌'}`);
    }
  } catch (error) {
    console.log(`❌ Error: ${error.response?.data?.error || error.message}`);
    errors.push('Filter by type');
  }

  // Test 3: Search content
  console.log('\nTest 3: Search Content');
  console.log('─────────────────────');
  try {
    const response = await axios.get(`${API_URL}/content/search?q=stress`, { headers });
    console.log(`✅ Status: ${response.status}`);
    console.log(`   Results: ${response.data.results?.length || 0}`);
    console.log(`   Query: "${response.data.query}"`);
  } catch (error) {
    console.log(`❌ Error: ${error.response?.data?.error || error.message}`);
    errors.push('Search content');
  }

  // Test 4: Get categories
  console.log('\nTest 4: Get Categories');
  console.log('──────────────────────');
  try {
    const response = await axios.get(`${API_URL}/content/categories`, { headers });
    console.log(`✅ Status: ${response.status}`);
    console.log(`   Categories: ${response.data.categories?.length || 0}`);
    if (response.data.categories && response.data.categories.length > 0) {
      console.log(`   Sample: ${response.data.categories[0].name} (${response.data.categories[0].count} items)`);
    }
  } catch (error) {
    console.log(`❌ Error: ${error.response?.data?.error || error.message}`);
    errors.push('Get categories');
  }

  // Test 5: Get tags
  console.log('\nTest 5: Get Tags');
  console.log('────────────────');
  try {
    const response = await axios.get(`${API_URL}/content/tags`, { headers });
    console.log(`✅ Status: ${response.status}`);
    console.log(`   Tags: ${response.data.tags?.length || 0}`);
    if (response.data.tags && response.data.tags.length > 0) {
      console.log(`   Sample: ${response.data.tags[0].name} (${response.data.tags[0].count} uses)`);
    }
  } catch (error) {
    console.log(`❌ Error: ${error.response?.data?.error || error.message}`);
    errors.push('Get tags');
  }

  // Test 6: Get content details (if we have a content ID)
  if (contentId) {
    console.log('\nTest 6: Get Content Details');
    console.log('───────────────────────────');
    try {
      const response = await axios.get(`${API_URL}/content/${contentId}`, { headers });
      console.log(`✅ Status: ${response.status}`);
      console.log(`   Title: "${response.data.title}"`);
      console.log(`   Type: ${response.data.content_type}`);
      console.log(`   Is favorite: ${response.data.is_favorite || false}`);
      console.log(`   Related content: ${response.data.related_content?.length || 0}`);
    } catch (error) {
      console.log(`❌ Error: ${error.response?.data?.error || error.message}`);
      errors.push('Get content details');
    }

    // Test 7: Get content preview
    console.log('\nTest 7: Get Content Preview');
    console.log('───────────────────────────');
    try {
      const response = await axios.get(`${API_URL}/content/${contentId}/preview`, { headers });
      console.log(`✅ Status: ${response.status}`);
      console.log(`   Title: "${response.data.title}"`);
      console.log(`   Has content_data: ${response.data.content_data ? 'Yes' : 'No (lightweight)'}`);
    } catch (error) {
      console.log(`❌ Error: ${error.response?.data?.error || error.message}`);
      errors.push('Get content preview');
    }
  } else {
    console.log('\n⚠️  Skipping content details tests (no content ID available)');
  }

  // Summary
  console.log('\n\n📊 Test Summary');
  console.log('────────────────');
  if (errors.length === 0) {
    console.log('✅ All tests passed!');
  } else {
    console.log(`❌ ${errors.length} test(s) failed:`);
    errors.forEach(err => console.log(`   - ${err}`));
  }
}

testEndpoints().catch(error => {
  console.error('❌ Test failed:', error.message);
  process.exit(1);
});

