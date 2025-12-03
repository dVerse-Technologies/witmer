const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

/**
 * Convert Excel intents and response packs to a JSON format for AI service
 * This script reads the Excel file and converts it to a structured format
 * that can be used with LangChain or OpenAI API
 */

const EXCEL_FILE_PATH = path.join(__dirname, '../../client_requirements/Intents-and-Response-Packs-Formatted.xlsx');
const OUTPUT_JSON_PATH = path.join(__dirname, '../src/data/intentsAndResponses.json');
const OUTPUT_JS_PATH = path.join(__dirname, '../src/data/intentsAndResponses.js');

function convertExcelToIntents() {
  try {
    console.log('Reading Excel file:', EXCEL_FILE_PATH);
    
    // Check if file exists
    if (!fs.existsSync(EXCEL_FILE_PATH)) {
      throw new Error(`Excel file not found at: ${EXCEL_FILE_PATH}`);
    }

    // Read the Excel file
    const workbook = XLSX.readFile(EXCEL_FILE_PATH);
    
    // Get all sheet names
    const sheetNames = workbook.SheetNames;
    console.log('Found sheets:', sheetNames);

    // Structure to store intents and responses
    const intentsData = {
      version: '1.0.0',
      lastUpdated: new Date().toISOString(),
      intents: [],
      responsePacks: {},
      intentResponseMap: {} // Maps intent names to structured response packs
    };

    // Process each sheet
    sheetNames.forEach((sheetName, index) => {
      console.log(`\nProcessing sheet ${index + 1}: ${sheetName}`);
      const worksheet = workbook.Sheets[sheetName];
      
      // Convert sheet to JSON
      const sheetData = XLSX.utils.sheet_to_json(worksheet, { 
        defval: '', // Default value for empty cells
        raw: false // Get formatted values
      });

      console.log(`Found ${sheetData.length} rows in sheet "${sheetName}"`);

      // Process the data based on sheet structure
      if (sheetData.length > 0) {
        // Get headers (first row keys)
        const headers = Object.keys(sheetData[0]);
        console.log('Headers found:', headers);

        if (sheetName === 'INTENTS') {
          // INTENTS sheet structure: Intent Type | Role | User Query
          sheetData.forEach((row, rowIndex) => {
            // Skip empty rows
            if (Object.values(row).every(val => !val || val.toString().trim() === '')) {
              return;
            }

            const intentType = row['Intent Type'] || row['IntentType'] || row[headers[0]] || '';
            const role = row['Role'] || row[headers[1]] || '';
            const userQuery = row['User Query'] || row['UserQuery'] || row[headers[2]] || '';

            if (intentType && userQuery) {
              // Group intents by type
              let existingIntent = intentsData.intents.find(i => i.name === intentType.toString().trim());
              
              if (!existingIntent) {
                existingIntent = {
                  id: `intent_${intentType.toString().trim().toLowerCase().replace(/\s+/g, '_')}`,
                  name: intentType.toString().trim(),
                  examples: [],
                  roles: [],
                  contexts: [],
                  sheet: sheetName
                };
                intentsData.intents.push(existingIntent);
              }

              // Add user query as example
              if (userQuery && userQuery.toString().trim()) {
                existingIntent.examples.push(userQuery.toString().trim());
              }

              // Track roles
              if (role && role.toString().trim() && !existingIntent.roles.includes(role.toString().trim())) {
                existingIntent.roles.push(role.toString().trim());
              }
            }
          });
        } else if (sheetName === 'RESPONSES') {
          // RESPONSES sheet structure: Response Components | Link in mind-n app
          // Parse to create intent-to-response mapping
          let currentIntent = null;
          let currentResponsePack = null;
          
          // Initialize intentResponseMap
          if (!intentsData.intentResponseMap) {
            intentsData.intentResponseMap = {};
          }

          sheetData.forEach((row, rowIndex) => {
            // Skip empty rows
            if (Object.values(row).every(val => !val || val.toString().trim() === '')) {
              return;
            }

            const responseComponent = row['Response Components'] || row['ResponseComponents'] || row[headers[0]] || '';
            const link = row['Link in mind-n app'] || row['Link in mind-n app'] || row[headers[1]] || '';

            if (!responseComponent || !responseComponent.toString().trim()) {
              return;
            }

            const componentText = responseComponent.toString().trim();
            
            // Skip category headers (all uppercase with "RESPONSE PACKS" or similar)
            const isCategoryHeader = componentText === componentText.toUpperCase() && 
                                   (componentText.includes('RESPONSE PACKS') || 
                                    componentText.includes('RESPONSE PACK') ||
                                    (componentText.match(/^[A-Z\s—–-]+$/) && componentText.length > 5));
            
            // Skip component type headers (like "✔ Empathy sentence")
            const isComponentTypeHeader = componentText.match(/^✔\s+/i) || 
                                         componentText.match(/^response\s+components?$/i);
            
            if (isCategoryHeader || isComponentTypeHeader) {
              // Skip these headers - don't process them
              return;
            }
            
            // Check if this is an intent header (e.g., "sleep_initiation — Fall asleep support")
            // Must contain underscore to be a valid intent name - require underscore in regex
            const intentMatch = componentText.match(/^([a-z]+_[a-z_]+)\s*[—–-]\s*(.+)$/i);
            if (intentMatch) {
              const potentialIntentName = intentMatch[1].toLowerCase();
              
              // Only create intent if it has underscore (actual intent names like sleep_initiation)
              // Skip single words like "sleep", "energy", "micro", "follow" etc.
              if (potentialIntentName.includes('_') && potentialIntentName.length > 5) {
                // Save previous intent if exists
                if (currentIntent && currentResponsePack) {
                  intentsData.intentResponseMap[currentIntent] = currentResponsePack;
                }
                
                // Start new intent
                currentIntent = potentialIntentName;
                currentResponsePack = {
                  intentName: currentIntent,
                  title: intentMatch[2].trim(),
                  empathy: '',
                  microAction: '',
                  tool: '',
                  format: '',
                  duration: '',
                  followUp: '',
                  safety: '',
                  link: link ? link.toString().trim() : ''
                };
              }
            } else if (currentIntent && currentResponsePack) {
              // Categorize component based on content - components are prefixed with labels
              const compLower = componentText.toLowerCase();
              
              // Check for explicit prefixes with colon (most common format)
              // Use more flexible matching to handle variations
              // Order matters - check most specific patterns first
              if (componentText.match(/^micro\s*[-–—]\s*action:\s*/i)) {
                // Handle "Micro-action:" with different dash types (check this first as it's most flexible)
                // Only set if currently empty
                if (!currentResponsePack.microAction) {
                  currentResponsePack.microAction = componentText.replace(/^micro\s*[-–—]\s*action:\s*/i, '').trim();
                }
              } else if (componentText.match(/^empathy:\s*/i)) {
                const value = componentText.replace(/^empathy:\s*/i, '').trim();
                // Remove quotes if present
                if (!currentResponsePack.empathy) {
                  currentResponsePack.empathy = value.replace(/^["']|["']$/g, '').trim();
                }
              } else if (componentText.match(/^tool:\s*/i)) {
                if (!currentResponsePack.tool) {
                  currentResponsePack.tool = componentText.replace(/^tool:\s*/i, '').trim();
                }
              } else if (componentText.match(/^format:\s*/i)) {
                if (!currentResponsePack.format) {
                  currentResponsePack.format = componentText.replace(/^format:\s*/i, '').trim();
                }
              } else if (componentText.match(/^duration:\s*/i)) {
                if (!currentResponsePack.duration) {
                  currentResponsePack.duration = componentText.replace(/^duration:\s*/i, '').trim();
                }
              } else if (componentText.match(/^follow-up:\s*/i)) {
                const value = componentText.replace(/^follow-up:\s*/i, '').trim();
                if (!currentResponsePack.followUp) {
                  currentResponsePack.followUp = value.replace(/^["']|["']$/g, '').trim();
                }
              } else if (componentText.match(/^follow-up\s+/i)) {
                const value = componentText.replace(/^follow-up\s+/i, '').trim();
                if (!currentResponsePack.followUp) {
                  currentResponsePack.followUp = value.replace(/^["']|["']$/g, '').trim();
                }
              } else if (componentText.match(/^safety:\s*/i)) {
                if (!currentResponsePack.safety) {
                  currentResponsePack.safety = componentText.replace(/^safety:\s*/i, '').trim();
                }
              } else {
                // Fallback: try to infer from content if field is empty
                // Only fill if field is currently empty
                if (!currentResponsePack.empathy && (compLower.includes('"') || (compLower.includes('your') && compLower.includes('we\'ll')))) {
                  currentResponsePack.empathy = componentText.replace(/^["']|["']$/g, '').trim();
                } else if (!currentResponsePack.microAction && (compLower.includes('breath') || compLower.includes('action') || compLower.includes('grounding'))) {
                  currentResponsePack.microAction = componentText.trim();
                } else if (!currentResponsePack.tool && (compLower.includes('→') || (compLower.includes('tool') && compLower.length < 50))) {
                  currentResponsePack.tool = componentText.trim();
                } else if (!currentResponsePack.format && (compLower.includes('audio') || compLower.includes('visual') || compLower.includes('worksheet') || compLower.includes('game'))) {
                  currentResponsePack.format = componentText.trim();
                } else if (!currentResponsePack.duration && compLower.match(/\d+\s*[-–—]\s*\d+\s*min/i)) {
                  currentResponsePack.duration = componentText.trim();
                } else if (!currentResponsePack.followUp && compLower.includes('?')) {
                  currentResponsePack.followUp = componentText.replace(/^["']|["']$/g, '').trim();
                } else if (!currentResponsePack.safety && (compLower.includes('safety') || compLower.match(/>\s*\d+/) || compLower.includes('weeks'))) {
                  currentResponsePack.safety = componentText.trim();
                }
              }
            }

            // Also store in legacy format for backward compatibility
            if (!intentsData.responsePacks[sheetName]) {
              intentsData.responsePacks[sheetName] = [];
            }
            
            intentsData.responsePacks[sheetName].push({
              component: componentText,
              link: link ? link.toString().trim() : '',
              id: `response_${sheetName}_${rowIndex}`
            });
          });

          // Save last intent
          if (currentIntent && currentResponsePack) {
            intentsData.intentResponseMap[currentIntent] = currentResponsePack;
          }
          
          // Clean up invalid entries (remove entries without underscores or with empty fields)
          if (intentsData.intentResponseMap) {
            const validIntents = {};
            Object.keys(intentsData.intentResponseMap).forEach(key => {
              const pack = intentsData.intentResponseMap[key];
              // Only keep entries that:
              // 1. Have underscore in name (actual intent names)
              // 2. Have at least one non-empty field (not just title)
              if (key.includes('_') && (pack.empathy || pack.microAction || pack.tool || pack.format || pack.duration || pack.followUp || pack.safety)) {
                validIntents[key] = pack;
              }
            });
            intentsData.intentResponseMap = validIntents;
          }
        } else {
          // Generic processing for other sheets
          sheetData.forEach((row, rowIndex) => {
            if (Object.values(row).every(val => !val || val.toString().trim() === '')) {
              return;
            }

            // Try to identify intent structure
            const intentName = row['Intent'] || row['Intent Name'] || row['IntentName'] || 
                              row['intent'] || row['intent_name'] || row[headers[0]] || '';
            const response = row['Response'] || row['Response Pack'] || row['ResponsePack'] || 
                            row['response'] || row['response_pack'] || row[headers[1]] || '';
            const keywords = row['Keywords'] || row['keywords'] || row['Examples'] || 
                            row['examples'] || row[headers[2]] || '';
            const context = row['Context'] || row['context'] || row['Category'] || 
                          row['category'] || row[headers[3]] || '';

            if (intentName) {
              const intentEntry = {
                id: `intent_${sheetName}_${rowIndex}`,
                name: intentName.toString().trim(),
                response: response ? response.toString().trim() : '',
                keywords: keywords ? keywords.toString().split(',').map(k => k.trim()).filter(k => k) : [],
                context: context ? context.toString().trim() : '',
                examples: [],
                sheet: sheetName
              };

              intentsData.intents.push(intentEntry);
            }
          });
        }
      }
    });

    console.log(`\nTotal intents processed: ${intentsData.intents.length}`);
    console.log(`Response packs: ${Object.keys(intentsData.responsePacks).length}`);
    console.log(`Intent-response mappings: ${Object.keys(intentsData.intentResponseMap || {}).length}`);
    
    if (intentsData.intentResponseMap && Object.keys(intentsData.intentResponseMap).length > 0) {
      console.log('\nIntent-response mappings created:');
      Object.keys(intentsData.intentResponseMap).slice(0, 10).forEach(intent => {
        const pack = intentsData.intentResponseMap[intent];
        console.log(`  - ${intent}: ${pack.empathy ? '✓' : '✗'} empathy, ${pack.microAction ? '✓' : '✗'} micro-action, ${pack.tool ? '✓' : '✗'} tool`);
      });
      if (Object.keys(intentsData.intentResponseMap).length > 10) {
        console.log(`  ... and ${Object.keys(intentsData.intentResponseMap).length - 10} more`);
      }
    }

    // Ensure output directory exists
    const outputDir = path.dirname(OUTPUT_JSON_PATH);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Save as JSON
    fs.writeFileSync(OUTPUT_JSON_PATH, JSON.stringify(intentsData, null, 2), 'utf8');
    console.log(`\n✅ JSON file saved to: ${OUTPUT_JSON_PATH}`);

    // Also create a JS module for easier import
    const jsContent = `// Auto-generated from Excel file: Intents-and-Response-Packs-Formatted.xlsx
// Generated on: ${new Date().toISOString()}
// DO NOT EDIT MANUALLY - Regenerate using: node scripts/convertIntentsToScript.js

module.exports = ${JSON.stringify(intentsData, null, 2)};
`;
    fs.writeFileSync(OUTPUT_JS_PATH, jsContent, 'utf8');
    console.log(`✅ JS module saved to: ${OUTPUT_JS_PATH}`);

    // Generate LangChain-compatible format (if needed)
    generateLangChainFormat(intentsData);

    return intentsData;
  } catch (error) {
    console.error('Error converting Excel to intents:', error);
    throw error;
  }
}

/**
 * Generate LangChain-compatible format
 * This creates examples and few-shot prompts that can be used with LangChain
 */
function generateLangChainFormat(intentsData) {
  const langChainOutput = {
    fewShotExamples: [],
    intentExamples: [],
    systemPrompt: generateSystemPrompt(intentsData)
  };

  // Create few-shot examples for LangChain
  intentsData.intents.forEach(intent => {
    if (intent.examples && intent.examples.length > 0) {
      intent.examples.forEach(example => {
        langChainOutput.fewShotExamples.push({
          input: example,
          output: intent.response,
          intent: intent.name
        });
      });
    } else {
      // Use keywords as examples if no explicit examples provided
      if (intent.keywords.length > 0) {
        langChainOutput.intentExamples.push({
          intent: intent.name,
          keywords: intent.keywords,
          response: intent.response
        });
      }
    }
  });

  // Save LangChain format
  const langChainPath = path.join(__dirname, '../src/data/langChainIntents.json');
  fs.writeFileSync(langChainPath, JSON.stringify(langChainOutput, null, 2), 'utf8');
  console.log(`✅ LangChain format saved to: ${langChainPath}`);
}

/**
 * Generate a system prompt that includes all intents and responses
 * This can be used to enhance the AI service's understanding
 */
function generateSystemPrompt(intentsData) {
  let prompt = `=== INTENT AND RESPONSE GUIDELINES ===\n\n`;
  prompt += `You are Mindn, a professional AI mental health and productivity mentor.\n\n`;
  prompt += `Below are predefined intents and example user queries. Use these to understand user intent and respond appropriately:\n\n`;

  // Group intents by name
  const intentsByName = {};
  intentsData.intents.forEach(intent => {
    if (!intentsByName[intent.name]) {
      intentsByName[intent.name] = {
        name: intent.name,
        examples: [],
        roles: []
      };
    }
    if (intent.examples) {
      intentsByName[intent.name].examples.push(...intent.examples);
    }
    if (intent.roles) {
      intentsByName[intent.name].roles.push(...intent.roles);
    }
  });

  Object.keys(intentsByName).forEach(intentName => {
    const intent = intentsByName[intentName];
    prompt += `\n--- Intent: ${intent.name} ---\n`;
    if (intent.roles.length > 0) {
      prompt += `Relevant Roles: ${[...new Set(intent.roles)].join(', ')}\n`;
    }
    if (intent.examples.length > 0) {
      prompt += `Example User Queries:\n`;
      intent.examples.slice(0, 5).forEach((example, idx) => {
        prompt += `  ${idx + 1}. "${example}"\n`;
      });
      if (intent.examples.length > 5) {
        prompt += `  ... and ${intent.examples.length - 5} more examples\n`;
      }
    }
  });

  // Add response components if available
  if (intentsData.responsePacks && Object.keys(intentsData.responsePacks).length > 0) {
    prompt += `\n\n=== RESPONSE COMPONENTS ===\n`;
    prompt += `Use these response components as building blocks for your responses:\n`;
    Object.keys(intentsData.responsePacks).forEach(packName => {
      const components = intentsData.responsePacks[packName];
      components.slice(0, 10).forEach(comp => {
        prompt += `- ${comp.component}\n`;
      });
    });
  }

  prompt += `\n\n=== IMPORTANT NOTES ===\n`;
  prompt += `- Use these intents as guidelines to understand user needs, not strict rules\n`;
  prompt += `- Adapt responses to the user's specific context, role, and emotional state\n`;
  prompt += `- Maintain empathy and personalization\n`;
  prompt += `- Reference relevant memories and conversation history\n`;
  prompt += `- Combine response components naturally to create personalized responses\n`;

  return prompt;
}

// Run the conversion if this script is executed directly
if (require.main === module) {
  console.log('🚀 Starting Excel to Intents conversion...\n');
  try {
    convertExcelToIntents();
    console.log('\n✅ Conversion completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Conversion failed:', error);
    process.exit(1);
  }
}

module.exports = { convertExcelToIntents, generateSystemPrompt };

