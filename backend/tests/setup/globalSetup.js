// Global setup - runs once before all tests
const { initializeTestDatabase } = require('./database');

module.exports = async () => {
  console.log('🔧 Setting up test environment...');
  
  try {
    await initializeTestDatabase();
    console.log('✅ Test database initialized');
  } catch (error) {
    console.error('❌ Failed to initialize test database:', error.message);
    throw error;
  }
};

