const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');

const CLIENT_DATA_DIR = path.join(__dirname, '../../client_data/active');
const ARCHIVE_DIR = path.join(__dirname, '../../client_data/archive');
const OUTPUT_DIR = path.join(__dirname, '../src/data/client');

/**
 * Import all client data files
 */
async function importClientData() {
  console.log('🔄 Starting client data import...\n');
  
  const results = {
    roleWeights: null,
    activityMapping: null,
    responsePacks: null,
    phygitalTools: null,
    errors: [],
    warnings: []
  };

  try {
    // Ensure output directory exists
    if (!fs.existsSync(OUTPUT_DIR)) {
      fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }

    // Backup current data if it exists
    await backupCurrentData();

    // 1. Import Role Weights
    console.log('📊 Importing role weights...');
    try {
      results.roleWeights = await importRoleWeights();
      console.log(`   ✅ Imported ${Object.keys(results.roleWeights).length} roles`);
    } catch (error) {
      results.errors.push(`Role weights: ${error.message}`);
      console.error(`   ❌ Error: ${error.message}`);
    }

    // 2. Import Activity Mapping
    console.log('🗺️  Importing activity mapping...');
    try {
      results.activityMapping = await importActivityMapping();
      const totalActivities = Object.values(results.activityMapping).reduce((sum, arr) => sum + arr.length, 0);
      console.log(`   ✅ Imported ${totalActivities} activities across ${Object.keys(results.activityMapping).length} problem types`);
    } catch (error) {
      results.errors.push(`Activity mapping: ${error.message}`);
      console.error(`   ❌ Error: ${error.message}`);
    }

    // 3. Import Response Packs
    console.log('💬 Importing response packs...');
    try {
      results.responsePacks = await importResponsePacks();
      console.log(`   ✅ Imported ${Object.keys(results.responsePacks).length} response packs`);
    } catch (error) {
      results.errors.push(`Response packs: ${error.message}`);
      console.error(`   ❌ Error: ${error.message}`);
    }

    // 4. Import Phygital Tools
    console.log('🛠️  Importing phygital tools...');
    try {
      results.phygitalTools = await importPhygitalTools();
      console.log(`   ✅ Imported ${results.phygitalTools.length} phygital tools`);
    } catch (error) {
      results.errors.push(`Phygital tools: ${error.message}`);
      console.error(`   ❌ Error: ${error.message}`);
    }

    // 5. Validate all data
    console.log('\n🔍 Validating imported data...');
    const validation = validateAllData(results);
    if (!validation.valid) {
      results.errors.push(...validation.errors);
      results.warnings.push(...validation.warnings);
      console.error('   ⚠️  Validation issues found');
      validation.errors.forEach(err => console.error(`   ❌ ${err}`));
      validation.warnings.forEach(warn => console.warn(`   ⚠️  ${warn}`));
    } else {
      console.log('   ✅ All data validated successfully');
    }

    // 6. Save to application data format
    if (results.errors.length === 0 || validation.warnings.length > 0) {
      console.log('\n💾 Saving to application format...');
      await saveToApplicationFormat(results);
      console.log('   ✅ Data saved successfully');
    } else {
      console.error('\n❌ Import aborted due to errors');
      return results;
    }

    console.log('\n✅ Client data import completed successfully!');
    return results;

  } catch (error) {
    console.error('❌ Import failed:', error);
    results.errors.push(error.message);
    return results;
  }
}

/**
 * Backup current data before importing new data
 */
async function backupCurrentData() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    return;
  }

  const files = ['roleWeights.json', 'activityMapping.json', 'responsePacks.json', 'phygitalTools.json'];
  const existingFiles = files.filter(file => fs.existsSync(path.join(OUTPUT_DIR, file)));

  if (existingFiles.length === 0) {
    return;
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const backupDir = path.join(ARCHIVE_DIR, timestamp);

  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  existingFiles.forEach(file => {
    const source = path.join(OUTPUT_DIR, file);
    const dest = path.join(backupDir, file);
    fs.copyFileSync(source, dest);
  });

  console.log(`📦 Backed up ${existingFiles.length} files to archive/${timestamp}/`);
}

/**
 * Import role weights from CSV
 */
async function importRoleWeights() {
  const filePath = path.join(CLIENT_DATA_DIR, 'role_weights.csv');

  // Try CSV first, then Excel
  if (fs.existsSync(filePath)) {
    return new Promise((resolve, reject) => {
      const weights = {};
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (row) => {
          const role = row.Role || row.role;
          if (role) {
            weights[role] = {
              stress_weight: parseFloat(row.Stress_Weight || row.stress_weight) || 5.0,
              priority_weight: parseFloat(row.Priority_Weight || row.priority_weight) || 5.0,
              activity_frequency_multiplier: parseFloat(row.Activity_Frequency_Multiplier || row.activity_frequency_multiplier) || 1.0,
              notes: row.Notes || row.notes || ''
            };
          }
        })
        .on('end', () => resolve(weights))
        .on('error', reject);
    });
  }

  // Try Excel file
  const excelPath = path.join(CLIENT_DATA_DIR, 'role_weights.xlsx');
  if (fs.existsSync(excelPath)) {
    const workbook = XLSX.readFile(excelPath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    const weights = {};
    data.forEach(row => {
      const role = row.Role || row.role;
      if (role) {
        weights[role] = {
          stress_weight: parseFloat(row.Stress_Weight || row.stress_weight) || 5.0,
          priority_weight: parseFloat(row.Priority_Weight || row.priority_weight) || 5.0,
          activity_frequency_multiplier: parseFloat(row.Activity_Frequency_Multiplier || row.activity_frequency_multiplier) || 1.0,
          notes: row.Notes || row.notes || ''
        };
      }
    });
    return weights;
  }

  throw new Error('No role weights file found (role_weights.csv or role_weights.xlsx)');
}

/**
 * Import activity mapping from CSV or Excel
 */
async function importActivityMapping() {
  const csvPath = path.join(CLIENT_DATA_DIR, 'activity_mapping.csv');
  const excelPath = path.join(CLIENT_DATA_DIR, 'activity_mapping.xlsx');

  if (fs.existsSync(csvPath)) {
    return new Promise((resolve, reject) => {
      const mapping = {};
      fs.createReadStream(csvPath)
        .pipe(csv())
        .on('data', (row) => {
          const problemType = row.Problem_Type || row.problem_type;
          if (problemType) {
            if (!mapping[problemType]) {
              mapping[problemType] = [];
            }
            mapping[problemType].push({
              zone: row.Zone || row.zone,
              activity_name: row.Activity_Name || row.activity_name,
              activity_id: row.Activity_ID || row.activity_id,
              duration_min: parseInt(row.Duration_Min || row.duration_min) || 15,
              difficulty: row.Difficulty || row.difficulty || 'Medium',
              phygital_type: row.Phygital_Type || row.phygital_type || 'Digital',
              qr_code: row.QR_Code || row.qr_code || null,
              app_link: row.App_Link || row.app_link || null
            });
          }
        })
        .on('end', () => resolve(mapping))
        .on('error', reject);
    });
  }

  if (fs.existsSync(excelPath)) {
    const workbook = XLSX.readFile(excelPath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    const mapping = {};
    data.forEach(row => {
      const problemType = row.Problem_Type || row.problem_type;
      if (problemType) {
        if (!mapping[problemType]) {
          mapping[problemType] = [];
        }
        mapping[problemType].push({
          zone: row.Zone || row.zone,
          activity_name: row.Activity_Name || row.activity_name,
          activity_id: row.Activity_ID || row.activity_id,
          duration_min: parseInt(row.Duration_Min || row.duration_min) || 15,
          difficulty: row.Difficulty || row.difficulty || 'Medium',
          phygital_type: row.Phygital_Type || row.phygital_type || 'Digital',
          qr_code: row.QR_Code || row.qr_code || null,
          app_link: row.App_Link || row.app_link || null
        });
      }
    });
    return mapping;
  }

  throw new Error('No activity mapping file found (activity_mapping.csv or activity_mapping.xlsx)');
}

/**
 * Import response packs from Excel
 */
async function importResponsePacks() {
  const excelPath = path.join(CLIENT_DATA_DIR, 'response_packs.xlsx');

  if (!fs.existsSync(excelPath)) {
    throw new Error('Response packs file not found (response_packs.xlsx)');
  }

  const workbook = XLSX.readFile(excelPath);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet);

  const responsePacks = {};
  data.forEach(row => {
    const insight = row.Business_Insight || row.business_insight;
    if (insight) {
      responsePacks[insight] = {
        intent_category: row.Intent_Category || row.intent_category || '',
        empathy: row.Empathy || row.empathy || '',
        micro_action: row.Micro_Action || row.micro_action || '',
        tool: row.Tool || row.tool || '',
        format: row.Format || row.format || '',
        duration: row.Duration || row.duration || '',
        follow_up: row.Follow_Up || row.follow_up || '',
        safety: row.Safety || row.safety || ''
      };
    }
  });

  return responsePacks;
}

/**
 * Import phygital tools from Excel
 */
async function importPhygitalTools() {
  const excelPath = path.join(CLIENT_DATA_DIR, 'phygital_tools.xlsx');

  if (!fs.existsSync(excelPath)) {
    throw new Error('Phygital tools file not found (phygital_tools.xlsx)');
  }

  const workbook = XLSX.readFile(excelPath);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet);

  return data.map(row => ({
    tool_id: row.Tool_ID || row.tool_id,
    tool_name: row.Tool_Name || row.tool_name,
    zone: row.Zone || row.zone,
    type: row.Type || row.type,
    description: row.Description || row.description,
    physical_location: row.Physical_Location || row.physical_location || null,
    qr_code: row.QR_Code || row.qr_code || null,
    app_link: row.App_Link || row.app_link || null,
    gym_map_location: row.Gym_Map_Location || row.gym_map_location || null
  })).filter(tool => tool.tool_id); // Filter out empty rows
}

/**
 * Validate all imported data
 */
function validateAllData(data) {
  const errors = [];
  const warnings = [];

  // Validate role weights
  if (!data.roleWeights || Object.keys(data.roleWeights).length === 0) {
    errors.push('Role weights are empty or missing');
  } else {
    Object.entries(data.roleWeights).forEach(([role, weights]) => {
      if (weights.stress_weight < 1 || weights.stress_weight > 10) {
        warnings.push(`Role ${role}: Stress weight should be between 1-10`);
      }
      if (weights.priority_weight < 1 || weights.priority_weight > 10) {
        warnings.push(`Role ${role}: Priority weight should be between 1-10`);
      }
    });
  }

  // Validate activity mapping
  if (!data.activityMapping || Object.keys(data.activityMapping).length === 0) {
    errors.push('Activity mapping is empty or missing');
  }

  // Validate response packs
  if (!data.responsePacks || Object.keys(data.responsePacks).length === 0) {
    errors.push('Response packs are empty or missing');
  }

  // Validate phygital tools
  if (!data.phygitalTools || data.phygitalTools.length === 0) {
    errors.push('Phygital tools are empty or missing');
  } else {
    const toolIds = data.phygitalTools.map(t => t.tool_id).filter(Boolean);
    const uniqueIds = new Set(toolIds);
    if (toolIds.length !== uniqueIds.size) {
      errors.push('Duplicate Tool_IDs found in phygital tools');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Save data to application format (JSON files)
 */
async function saveToApplicationFormat(data) {
  // Save each data type
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'roleWeights.json'),
    JSON.stringify(data.roleWeights, null, 2)
  );

  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'activityMapping.json'),
    JSON.stringify(data.activityMapping, null, 2)
  );

  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'responsePacks.json'),
    JSON.stringify(data.responsePacks, null, 2)
  );

  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'phygitalTools.json'),
    JSON.stringify(data.phygitalTools, null, 2)
  );

  // Save metadata
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'metadata.json'),
    JSON.stringify({
      imported_at: new Date().toISOString(),
      version: '1.0.0',
      role_count: Object.keys(data.roleWeights || {}).length,
      activity_count: Object.values(data.activityMapping || {}).reduce((sum, arr) => sum + arr.length, 0),
      response_pack_count: Object.keys(data.responsePacks || {}).length,
      tool_count: (data.phygitalTools || []).length
    }, null, 2)
  );
}

module.exports = { importClientData };

// Run if called directly
if (require.main === module) {
  importClientData()
    .then(results => {
      if (results.errors.length > 0) {
        console.error('\n❌ Import completed with errors:');
        results.errors.forEach(err => console.error(`   - ${err}`));
        process.exit(1);
      } else {
        console.log('\n✅ Import completed successfully!');
        if (results.warnings.length > 0) {
          console.log('\n⚠️  Warnings:');
          results.warnings.forEach(warn => console.warn(`   - ${warn}`));
        }
        process.exit(0);
      }
    })
    .catch(error => {
      console.error('❌ Import failed:', error);
      process.exit(1);
    });
}

