// Global teardown - runs once after all tests
const { closeConnections } = require('./database');

module.exports = async () => {
  console.log('🧹 Cleaning up test environment...');
  
  try {
    await closeConnections();
    console.log('✅ Test environment cleaned up');
  } catch (error) {
    console.error('❌ Error during cleanup:', error.message);
    // Don't throw - cleanup errors shouldn't fail tests
  }
};

