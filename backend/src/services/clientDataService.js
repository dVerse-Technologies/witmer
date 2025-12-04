const fs = require('fs');
const path = require('path');

const CLIENT_DATA_DIR = path.join(__dirname, '../data/client');

let cachedData = null;
let lastLoadTime = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Load client data with caching
 */
function loadClientData() {
  const now = Date.now();

  // Return cached data if still valid
  if (cachedData && lastLoadTime && (now - lastLoadTime) < CACHE_DURATION) {
    return cachedData;
  }

  // Load fresh data
  try {
    // Check if data directory exists
    if (!fs.existsSync(CLIENT_DATA_DIR)) {
      console.warn('⚠️  Client data directory not found. Using default values.');
      return getDefaultData();
    }

    cachedData = {
      roleWeights: loadJSONFile('roleWeights.json', {}),
      activityMapping: loadJSONFile('activityMapping.json', {}),
      responsePacks: loadJSONFile('responsePacks.json', {}),
      phygitalTools: loadJSONFile('phygitalTools.json', []),
      metadata: loadJSONFile('metadata.json', {})
    };

    lastLoadTime = now;
    return cachedData;
  } catch (error) {
    console.error('Error loading client data:', error);
    console.warn('⚠️  Falling back to default values.');
    return getDefaultData();
  }
}

/**
 * Load a JSON file from client data directory
 */
function loadJSONFile(filename, defaultValue) {
  const filePath = path.join(CLIENT_DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return defaultValue;
  }
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.error(`Error loading ${filename}:`, error);
    return defaultValue;
  }
}

/**
 * Get default data when client data is not available
 */
function getDefaultData() {
  return {
    roleWeights: {
      'SALES': { stress_weight: 8.5, priority_weight: 9.0, activity_frequency_multiplier: 1.2, notes: '' },
      'HR': { stress_weight: 5.0, priority_weight: 6.0, activity_frequency_multiplier: 0.9, notes: '' },
      'ENGINEERING': { stress_weight: 7.0, priority_weight: 8.0, activity_frequency_multiplier: 1.1, notes: '' },
      'MANAGER': { stress_weight: 7.5, priority_weight: 8.5, activity_frequency_multiplier: 1.15, notes: '' }
    },
    activityMapping: {},
    responsePacks: {},
    phygitalTools: [],
    metadata: {}
  };
}

/**
 * Get role weight for a specific role
 */
function getRoleWeight(role) {
  const data = loadClientData();
  const normalizedRole = role ? role.toUpperCase() : 'INDIVIDUAL';
  return data.roleWeights[normalizedRole] || {
    stress_weight: 5.0,
    priority_weight: 5.0,
    activity_frequency_multiplier: 1.0,
    notes: ''
  };
}

/**
 * Get all role weights
 */
function getAllRoleWeights() {
  const data = loadClientData();
  return data.roleWeights;
}

/**
 * Get activities for a problem type
 */
function getActivitiesForProblem(problemType) {
  const data = loadClientData();
  return data.activityMapping[problemType] || [];
}

/**
 * Get all activities
 */
function getAllActivities() {
  const data = loadClientData();
  return data.activityMapping;
}

/**
 * Get response pack for a business insight
 */
function getResponsePack(businessInsight) {
  const data = loadClientData();
  return data.responsePacks[businessInsight] || null;
}

/**
 * Get all response packs
 */
function getAllResponsePacks() {
  const data = loadClientData();
  return data.responsePacks;
}

/**
 * Get phygital tool by ID
 */
function getPhygitalTool(toolId) {
  const data = loadClientData();
  return data.phygitalTools.find(tool => tool.tool_id === toolId) || null;
}

/**
 * Get all tools in a zone
 */
function getToolsByZone(zone) {
  const data = loadClientData();
  return data.phygitalTools.filter(tool => tool.zone === zone);
}

/**
 * Get all phygital tools
 */
function getAllPhygitalTools() {
  const data = loadClientData();
  return data.phygitalTools;
}

/**
 * Search phygital tools by name or description
 */
function searchPhygitalTools(query) {
  const data = loadClientData();
  const lowerQuery = query.toLowerCase();
  return data.phygitalTools.filter(tool =>
    (tool.tool_name && tool.tool_name.toLowerCase().includes(lowerQuery)) ||
    (tool.description && tool.description.toLowerCase().includes(lowerQuery))
  );
}

/**
 * Get metadata about imported data
 */
function getMetadata() {
  const data = loadClientData();
  return data.metadata || {};
}

/**
 * Reload client data (force refresh cache)
 */
function reloadClientData() {
  cachedData = null;
  lastLoadTime = null;
  return loadClientData();
}

/**
 * Check if client data is loaded
 */
function isClientDataLoaded() {
  return cachedData !== null && fs.existsSync(CLIENT_DATA_DIR);
}

module.exports = {
  loadClientData,
  getRoleWeight,
  getAllRoleWeights,
  getActivitiesForProblem,
  getAllActivities,
  getResponsePack,
  getAllResponsePacks,
  getPhygitalTool,
  getToolsByZone,
  getAllPhygitalTools,
  searchPhygitalTools,
  getMetadata,
  reloadClientData,
  isClientDataLoaded
};

