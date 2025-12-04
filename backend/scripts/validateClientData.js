const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');

const CLIENT_DATA_DIR = path.join(__dirname, '../../client_data/active');

/**
 * Validate client data files before import
 */
async function validateClientData() {
  console.log('🔍 Validating client data files...\n');

  const validationResults = {
    roleWeights: { valid: false, errors: [], warnings: [] },
    activityMapping: { valid: false, errors: [], warnings: [] },
    responsePacks: { valid: false, errors: [], warnings: [] },
    phygitalTools: { valid: false, errors: [], warnings: [] }
  };

  // Validate Role Weights
  console.log('📊 Validating role weights...');
  const roleWeightsValidation = await validateRoleWeights();
  validationResults.roleWeights = roleWeightsValidation;
  if (roleWeightsValidation.valid) {
    console.log(`   ✅ Valid (${roleWeightsValidation.count} roles)`);
  } else {
    console.log(`   ❌ Invalid: ${roleWeightsValidation.errors.join(', ')}`);
  }

  // Validate Activity Mapping
  console.log('🗺️  Validating activity mapping...');
  const activityMappingValidation = await validateActivityMapping();
  validationResults.activityMapping = activityMappingValidation;
  if (activityMappingValidation.valid) {
    console.log(`   ✅ Valid (${activityMappingValidation.count} activities)`);
  } else {
    console.log(`   ❌ Invalid: ${activityMappingValidation.errors.join(', ')}`);
  }

  // Validate Response Packs
  console.log('💬 Validating response packs...');
  const responsePacksValidation = await validateResponsePacks();
  validationResults.responsePacks = responsePacksValidation;
  if (responsePacksValidation.valid) {
    console.log(`   ✅ Valid (${responsePacksValidation.count} packs)`);
  } else {
    console.log(`   ❌ Invalid: ${responsePacksValidation.errors.join(', ')}`);
  }

  // Validate Phygital Tools
  console.log('🛠️  Validating phygital tools...');
  const phygitalToolsValidation = await validatePhygitalTools();
  validationResults.phygitalTools = phygitalToolsValidation;
  if (phygitalToolsValidation.valid) {
    console.log(`   ✅ Valid (${phygitalToolsValidation.count} tools)`);
  } else {
    console.log(`   ❌ Invalid: ${phygitalToolsValidation.errors.join(', ')}`);
  }

  // Summary
  console.log('\n📋 Validation Summary:');
  const allValid = Object.values(validationResults).every(v => v.valid);
  if (allValid) {
    console.log('✅ All files are valid and ready for import!');
  } else {
    console.log('❌ Some files have validation errors. Please fix them before importing.');
  }

  return validationResults;
}

/**
 * Validate role weights file
 */
async function validateRoleWeights() {
  const csvPath = path.join(CLIENT_DATA_DIR, 'role_weights.csv');
  const excelPath = path.join(CLIENT_DATA_DIR, 'role_weights.xlsx');

  if (!fs.existsSync(csvPath) && !fs.existsSync(excelPath)) {
    return {
      valid: false,
      errors: ['File not found (role_weights.csv or role_weights.xlsx)'],
      warnings: [],
      count: 0
    };
  }

  try {
    let data = [];
    if (fs.existsSync(csvPath)) {
      data = await readCSV(csvPath);
    } else {
      const workbook = XLSX.readFile(excelPath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      data = XLSX.utils.sheet_to_json(worksheet);
    }

    const errors = [];
    const warnings = [];
    const roles = new Set();

    data.forEach((row, index) => {
      const role = row.Role || row.role;
      if (!role) {
        errors.push(`Row ${index + 2}: Missing Role`);
        return;
      }

      if (roles.has(role)) {
        warnings.push(`Row ${index + 2}: Duplicate role "${role}"`);
      }
      roles.add(role);

      const stressWeight = parseFloat(row.Stress_Weight || row.stress_weight);
      if (isNaN(stressWeight) || stressWeight < 1 || stressWeight > 10) {
        errors.push(`Row ${index + 2}: Invalid Stress_Weight for "${role}" (must be 1-10)`);
      }

      const priorityWeight = parseFloat(row.Priority_Weight || row.priority_weight);
      if (isNaN(priorityWeight) || priorityWeight < 1 || priorityWeight > 10) {
        errors.push(`Row ${index + 2}: Invalid Priority_Weight for "${role}" (must be 1-10)`);
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      count: roles.size
    };
  } catch (error) {
    return {
      valid: false,
      errors: [`Error reading file: ${error.message}`],
      warnings: [],
      count: 0
    };
  }
}

/**
 * Validate activity mapping file
 */
async function validateActivityMapping() {
  const csvPath = path.join(CLIENT_DATA_DIR, 'activity_mapping.csv');
  const excelPath = path.join(CLIENT_DATA_DIR, 'activity_mapping.xlsx');

  if (!fs.existsSync(csvPath) && !fs.existsSync(excelPath)) {
    return {
      valid: false,
      errors: ['File not found (activity_mapping.csv or activity_mapping.xlsx)'],
      warnings: [],
      count: 0
    };
  }

  try {
    let data = [];
    if (fs.existsSync(csvPath)) {
      data = await readCSV(csvPath);
    } else {
      const workbook = XLSX.readFile(excelPath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      data = XLSX.utils.sheet_to_json(worksheet);
    }

    const errors = [];
    const warnings = [];
    const validZones = ['Focus', 'Creativity', 'Synergy', 'Recharge', 'Resilience', 'Habits', 'Mindset', 'Know Yourself'];

    data.forEach((row, index) => {
      if (!row.Problem_Type && !row.problem_type) {
        errors.push(`Row ${index + 2}: Missing Problem_Type`);
      }
      if (!row.Zone && !row.zone) {
        errors.push(`Row ${index + 2}: Missing Zone`);
      } else {
        const zone = row.Zone || row.zone;
        if (!validZones.includes(zone)) {
          warnings.push(`Row ${index + 2}: Unknown zone "${zone}"`);
        }
      }
      if (!row.Activity_ID && !row.activity_id) {
        errors.push(`Row ${index + 2}: Missing Activity_ID`);
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      count: data.length
    };
  } catch (error) {
    return {
      valid: false,
      errors: [`Error reading file: ${error.message}`],
      warnings: [],
      count: 0
    };
  }
}

/**
 * Validate response packs file
 */
async function validateResponsePacks() {
  const excelPath = path.join(CLIENT_DATA_DIR, 'response_packs.xlsx');

  if (!fs.existsSync(excelPath)) {
    return {
      valid: false,
      errors: ['File not found (response_packs.xlsx)'],
      warnings: [],
      count: 0
    };
  }

  try {
    const workbook = XLSX.readFile(excelPath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    const errors = [];
    const warnings = [];
    const insights = new Set();

    data.forEach((row, index) => {
      const insight = row.Business_Insight || row.business_insight;
      if (!insight) {
        errors.push(`Row ${index + 2}: Missing Business_Insight`);
        return;
      }

      if (insights.has(insight)) {
        warnings.push(`Row ${index + 2}: Duplicate Business_Insight "${insight}"`);
      }
      insights.add(insight);

      if (!row.Empathy && !row.empathy) {
        warnings.push(`Row ${index + 2}: Missing Empathy for "${insight}"`);
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      count: insights.size
    };
  } catch (error) {
    return {
      valid: false,
      errors: [`Error reading file: ${error.message}`],
      warnings: [],
      count: 0
    };
  }
}

/**
 * Validate phygital tools file
 */
async function validatePhygitalTools() {
  const excelPath = path.join(CLIENT_DATA_DIR, 'phygital_tools.xlsx');

  if (!fs.existsSync(excelPath)) {
    return {
      valid: false,
      errors: ['File not found (phygital_tools.xlsx)'],
      warnings: [],
      count: 0
    };
  }

  try {
    const workbook = XLSX.readFile(excelPath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    const errors = [];
    const warnings = [];
    const toolIds = new Set();
    const validZones = ['Focus', 'Creativity', 'Synergy', 'Recharge', 'Resilience', 'Habits', 'Mindset', 'Know Yourself'];
    const validTypes = ['Digital', 'Physical', 'Phygital'];

    data.forEach((row, index) => {
      const toolId = row.Tool_ID || row.tool_id;
      if (!toolId) {
        errors.push(`Row ${index + 2}: Missing Tool_ID`);
        return;
      }

      if (toolIds.has(toolId)) {
        errors.push(`Row ${index + 2}: Duplicate Tool_ID "${toolId}"`);
      }
      toolIds.add(toolId);

      if (!row.Zone && !row.zone) {
        errors.push(`Row ${index + 2}: Missing Zone`);
      } else {
        const zone = row.Zone || row.zone;
        if (!validZones.includes(zone)) {
          warnings.push(`Row ${index + 2}: Unknown zone "${zone}"`);
        }
      }

      if (!row.Type && !row.type) {
        errors.push(`Row ${index + 2}: Missing Type`);
      } else {
        const type = row.Type || row.type;
        if (!validTypes.includes(type)) {
          warnings.push(`Row ${index + 2}: Unknown type "${type}" (should be Digital, Physical, or Phygital)`);
        }
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      count: toolIds.size
    };
  } catch (error) {
    return {
      valid: false,
      errors: [`Error reading file: ${error.message}`],
      warnings: [],
      count: 0
    };
  }
}

/**
 * Helper function to read CSV file
 */
function readCSV(filePath) {
  return new Promise((resolve, reject) => {
    const data = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => data.push(row))
      .on('end', () => resolve(data))
      .on('error', reject);
  });
}

module.exports = { validateClientData };

// Run if called directly
if (require.main === module) {
  validateClientData()
    .then(results => {
      const allValid = Object.values(results).every(v => v.valid);
      process.exit(allValid ? 0 : 1);
    })
    .catch(error => {
      console.error('❌ Validation failed:', error);
      process.exit(1);
    });
}

