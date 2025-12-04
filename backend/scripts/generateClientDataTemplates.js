const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

/**
 * Generate Excel template files for client data management
 */

const TEMPLATES_DIR = path.join(__dirname, '../../client_data/templates');

// Ensure templates directory exists
if (!fs.existsSync(TEMPLATES_DIR)) {
  fs.mkdirSync(TEMPLATES_DIR, { recursive: true });
}

/**
 * Generate Role Weights Template
 */
function generateRoleWeightsTemplate() {
  const data = [
    {
      'Role': 'SALES',
      'Stress_Weight': 8.5,
      'Priority_Weight': 9.0,
      'Activity_Frequency_Multiplier': 1.2,
      'Notes': 'High-pressure role with frequent deadlines'
    },
    {
      'Role': 'HR',
      'Stress_Weight': 5.0,
      'Priority_Weight': 6.0,
      'Activity_Frequency_Multiplier': 0.9,
      'Notes': 'Lower stress, moderate priority'
    },
    {
      'Role': 'ENGINEERING',
      'Stress_Weight': 7.0,
      'Priority_Weight': 8.0,
      'Activity_Frequency_Multiplier': 1.1,
      'Notes': 'Technical role with project deadlines'
    },
    {
      'Role': 'MANAGER',
      'Stress_Weight': 7.5,
      'Priority_Weight': 8.5,
      'Activity_Frequency_Multiplier': 1.15,
      'Notes': 'Leadership role with team responsibilities'
    }
  ];

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Role Weights');
  
  const filePath = path.join(TEMPLATES_DIR, 'role_weights_template.xlsx');
  XLSX.writeFile(wb, filePath);
  console.log('✅ Generated: role_weights_template.xlsx');
}

/**
 * Generate Activity Mapping Template
 */
function generateActivityMappingTemplate() {
  const data = [
    {
      'Problem_Type': 'Deadline Stress',
      'Zone': 'Focus',
      'Activity_Name': 'Flow Sprint Timer',
      'Activity_ID': 'ACT_001',
      'Duration_Min': 25,
      'Difficulty': 'Medium',
      'Phygital_Type': 'Phygital',
      'QR_Code': 'QR_001',
      'App_Link': '/app/tools/flow-timer'
    },
    {
      'Problem_Type': 'Creative Block',
      'Zone': 'Creativity',
      'Activity_Name': 'Idea Flip Cards',
      'Activity_ID': 'ACT_002',
      'Duration_Min': 15,
      'Difficulty': 'Low',
      'Phygital_Type': 'Physical',
      'QR_Code': 'QR_002',
      'App_Link': '/app/tools/idea-cards'
    },
    {
      'Problem_Type': 'Team Conflict',
      'Zone': 'Synergy',
      'Activity_Name': 'Conflict Resolver Module',
      'Activity_ID': 'ACT_003',
      'Duration_Min': 30,
      'Difficulty': 'Medium',
      'Phygital_Type': 'Digital',
      'QR_Code': '-',
      'App_Link': '/app/tools/conflict-resolver'
    },
    {
      'Problem_Type': 'Low Morale',
      'Zone': 'Recharge',
      'Activity_Name': 'Gratitude Pulse App',
      'Activity_ID': 'ACT_004',
      'Duration_Min': 10,
      'Difficulty': 'Low',
      'Phygital_Type': 'Phygital',
      'QR_Code': 'QR_003',
      'App_Link': '/app/recharge/gratitude'
    }
  ];

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Activity Mapping');
  
  const filePath = path.join(TEMPLATES_DIR, 'activity_mapping_template.xlsx');
  XLSX.writeFile(wb, filePath);
  console.log('✅ Generated: activity_mapping_template.xlsx');
}

/**
 * Generate Response Packs Template
 */
function generateResponsePacksTemplate() {
  const data = [
    {
      'Business_Insight': 'Sales Deadline Pressure',
      'Intent_Category': 'deadline_stress',
      'Empathy': 'That deadline sounds intense—it\'s common in high-stakes roles like yours. Let\'s unpack it together.',
      'Micro_Action': 'Take a 2-min breathing break',
      'Tool': 'Flow Sprint Timer',
      'Format': 'Digital',
      'Duration': '5 min',
      'Follow_Up': 'How did the break help?',
      'Safety': '-'
    },
    {
      'Business_Insight': 'Team Misalignment',
      'Intent_Category': 'team_conflict',
      'Empathy': 'Team friction is common under pressure. Let\'s address this systematically.',
      'Micro_Action': 'Schedule a 15-min sync',
      'Tool': 'Conflict Resolver Module',
      'Format': 'Phygital',
      'Duration': '15 min',
      'Follow_Up': 'Did the sync clarify things?',
      'Safety': '-'
    },
    {
      'Business_Insight': 'Creative Drought',
      'Intent_Category': 'creative_block',
      'Empathy': 'Creative blocks happen to everyone. Let\'s break through this together.',
      'Micro_Action': 'Try a 5-min idea generation exercise',
      'Tool': 'Idea Flip Cards',
      'Format': 'Physical',
      'Duration': '5 min',
      'Follow_Up': 'Did you generate any new ideas?',
      'Safety': '-'
    }
  ];

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Response Packs');
  
  const filePath = path.join(TEMPLATES_DIR, 'response_packs_template.xlsx');
  XLSX.writeFile(wb, filePath);
  console.log('✅ Generated: response_packs_template.xlsx');
}

/**
 * Generate Phygital Tools Template
 */
function generatePhygitalToolsTemplate() {
  const data = [
    {
      'Tool_ID': 'TOOL_001',
      'Tool_Name': 'Gratitude Pulse App',
      'Zone': 'Recharge',
      'Type': 'Phygital',
      'Description': '10-min shared wins boost dopamine; 75% morale lift in fatigued teams',
      'Physical_Location': 'Zone A, Station 3',
      'QR_Code': 'QR_GRAT_001',
      'App_Link': '/app/recharge/gratitude',
      'Gym_Map_Location': 'map/zones/recharge/station3'
    },
    {
      'Tool_ID': 'TOOL_002',
      'Tool_Name': 'Idea Flip Cards',
      'Zone': 'Creativity',
      'Type': 'Physical',
      'Description': 'Break patterns via random prompts; 60% more ideas in 15 min',
      'Physical_Location': 'Zone B, Station 1',
      'QR_Code': 'QR_IDEA_002',
      'App_Link': '/app/creativity/flip-cards',
      'Gym_Map_Location': 'map/zones/creativity/station1'
    },
    {
      'Tool_ID': 'TOOL_003',
      'Tool_Name': 'Flow Sprint Timer',
      'Zone': 'Focus',
      'Type': 'Digital',
      'Description': 'Builds micro-flows + ruthless prioritization; Cut 20 days avg. while maintaining quality',
      'Physical_Location': '-',
      'QR_Code': '-',
      'App_Link': '/app/focus/sprint-timer',
      'Gym_Map_Location': '-'
    },
    {
      'Tool_ID': 'TOOL_004',
      'Tool_Name': 'Conflict Resolver Module',
      'Zone': 'Synergy',
      'Type': 'Digital',
      'Description': 'Simulates scenarios for empathy; 65% resolution rate in trials',
      'Physical_Location': '-',
      'QR_Code': '-',
      'App_Link': '/app/tools/conflict-resolver',
      'Gym_Map_Location': '-'
    }
  ];

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Phygital Tools');
  
  const filePath = path.join(TEMPLATES_DIR, 'phygital_tools_template.xlsx');
  XLSX.writeFile(wb, filePath);
  console.log('✅ Generated: phygital_tools_template.xlsx');
}

/**
 * Main function
 */
function generateAllTemplates() {
  console.log('📝 Generating client data templates...\n');
  
  try {
    generateRoleWeightsTemplate();
    generateActivityMappingTemplate();
    generateResponsePacksTemplate();
    generatePhygitalToolsTemplate();
    
    console.log('\n✅ All templates generated successfully!');
    console.log(`📁 Templates saved to: ${TEMPLATES_DIR}`);
  } catch (error) {
    console.error('❌ Error generating templates:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  generateAllTemplates();
}

module.exports = { generateAllTemplates };

