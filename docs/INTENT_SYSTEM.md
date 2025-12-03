# Intent and Response Pack System

This document explains how to use the psychologist-defined intents and response packs in the Mindn chatbot system.

## Overview

The intent system allows you to convert Excel-based intent definitions (created by psychologists) into a format that can be used by the AI service to provide more accurate and contextually appropriate responses.

## Excel File Structure

The Excel file (`client_requirements/Intents-and-Response-Packs-Formatted.xlsx`) contains two sheets:

1. **INTENTS Sheet**: Contains intent types, roles, and example user queries
   - `Intent Type`: The name/category of the intent (e.g., "stress_decompress")
   - `Role`: The user role this intent applies to (e.g., "SALES", "DEV", "HC", "GZ")
   - `User Query`: Example user messages that match this intent

2. **RESPONSES Sheet**: Contains response components and links
   - `Response Components`: Building blocks for crafting responses
   - `Link in mind-n app`: Associated app links (if applicable)

## Converting Excel to Script Format

### Automatic Conversion

Run the conversion script to process the Excel file:

```bash
cd backend
npm run convert-intents
```

Or directly:

```bash
node scripts/convertIntentsToScript.js
```

This will generate:
- `backend/src/data/intentsAndResponses.json` - JSON format
- `backend/src/data/intentsAndResponses.js` - JavaScript module
- `backend/src/data/langChainIntents.json` - LangChain-compatible format

### Manual Conversion

If you need to customize the conversion, edit `backend/scripts/convertIntentsToScript.js` and adjust the parsing logic to match your Excel structure.

## Using Intents in the AI Service

### Automatic Integration

The intent system is automatically integrated into the AI service. When a user sends a message:

1. The system detects matching intents based on keyword matching and semantic similarity
2. The detected intents are added to the system prompt
3. The AI uses these intents to better understand user needs and craft appropriate responses

### Enabling/Disabling Intents

Set the environment variable in your `.env` file:

```env
USE_INTENTS=true   # Enable intent system (default if intents are available)
USE_INTENTS=false  # Disable intent system
```

### Using Intent Service Directly

You can also use the intent service directly in your code:

```javascript
const intentService = require('./services/intentService');

// Find matching intents for a user message
const matchingIntents = intentService.findMatchingIntents(userMessage, 3);

// Get response components
const components = intentService.getResponseComponents('stress_decompress', 5);

// Generate intent-aware response
const result = await intentService.generateIntentAwareResponse(
  userMessage,
  contextMemory,
  relevantMemories,
  recentHistory
);
```

## Intent Detection Algorithm

The intent service uses a scoring system to match user messages:

1. **Exact phrase matching**: Checks if user message contains example queries (score: +10)
2. **Word overlap**: Counts common words between message and examples (score: +2 per word)
3. **Role matching**: Checks if user message mentions roles (score: +3)

Top 3 matching intents are selected and included in the system prompt.

## Response Components

Response components from the RESPONSES sheet are available as building blocks. The AI can use these components naturally in responses, adapting them to the user's specific situation.

## Updating Intents

When the psychologist updates the Excel file:

1. Replace `client_requirements/Intents-and-Response-Packs-Formatted.xlsx` with the new file
2. Run the conversion script: `npm run convert-intents`
3. Restart the backend server to load new intents

## LangChain Integration

If you're using LangChain, the system generates a LangChain-compatible format:

- **Few-shot examples**: User query → Response pairs for few-shot learning
- **Intent examples**: Intent name → Keywords → Response mappings
- **System prompt**: Enhanced prompt with all intent guidelines

You can import and use this in your LangChain chains:

```javascript
const langChainIntents = require('./data/langChainIntents');

// Use in your LangChain prompt
const prompt = ChatPromptTemplate.fromMessages([
  ["system", langChainIntents.systemPrompt],
  // ... your other messages
]);
```

## File Structure

```
backend/
├── scripts/
│   └── convertIntentsToScript.js    # Conversion script
├── src/
│   ├── data/
│   │   ├── intentsAndResponses.json # JSON format
│   │   ├── intentsAndResponses.js  # JS module
│   │   └── langChainIntents.json    # LangChain format
│   └── services/
│       ├── aiService.js             # Main AI service (uses intents)
│       └── intentService.js         # Intent detection service
```

## Troubleshooting

### Intents not being detected

1. Check that conversion script ran successfully
2. Verify `backend/src/data/intentsAndResponses.js` exists
3. Check server logs for "Intent service loaded successfully"
4. Ensure `USE_INTENTS` is not set to `false`

### Excel file not found

- Ensure the Excel file is at: `client_requirements/Intents-and-Response-Packs-Formatted.xlsx`
- Check file permissions
- Verify the file is not corrupted

### Conversion errors

- Check Excel file structure matches expected format
- Review script output for parsing errors
- Ensure `xlsx` package is installed: `npm install xlsx`

## Best Practices

1. **Regular Updates**: Run conversion script whenever Excel file is updated
2. **Testing**: Test intent detection with various user messages
3. **Monitoring**: Log detected intents in production to verify accuracy
4. **Refinement**: Adjust scoring algorithm in `intentService.js` if needed

## Example Usage

```javascript
// In your route handler
const aiService = require('../services/aiService');
const intentService = require('../services/intentService');

router.post('/message', async (req, res) => {
  const { message } = req.body;
  
  // Standard response (automatically uses intents if enabled)
  const response = await aiService.generateChatResponse(
    message,
    contextMemory,
    relevantMemories,
    recentHistory
  );
  
  // Or use intent-aware response directly
  const intentResult = await intentService.generateIntentAwareResponse(
    message,
    contextMemory,
    relevantMemories,
    recentHistory
  );
  
  console.log('Detected intents:', intentResult.detectedIntents);
  
  res.json({ response: intentResult.response });
});
```

## Support

For questions or issues with the intent system, refer to:
- Conversion script: `backend/scripts/convertIntentsToScript.js`
- Intent service: `backend/src/services/intentService.js`
- AI service integration: `backend/src/services/aiService.js`

