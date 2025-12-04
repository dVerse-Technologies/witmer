# Scripts Directory

## convertIntentsToScript.js

Converts the Excel-based intent and response pack file into JavaScript/JSON formats that can be used by the AI service.

### Usage

```bash
npm run convert-intents
```

or

```bash
node scripts/convertIntentsToScript.js
```

### What it does

1. Reads `client_requirements/Intents-and-Response-Packs-Formatted.xlsx`
2. Parses INTENTS sheet (Intent Type, Role, User Query)
3. Parses RESPONSES sheet (Response Components, Links)
4. Generates:
   - `src/data/intentsAndResponses.json` - JSON format
   - `src/data/intentsAndResponses.js` - JavaScript module
   - `src/data/langChainIntents.json` - LangChain-compatible format

### Requirements

- Excel file must be at: `client_requirements/Intents-and-Response-Packs-Formatted.xlsx`
- `xlsx` package must be installed (included in dependencies)

### Output Structure

The script groups intents by name and collects:
- All example user queries for each intent
- All roles associated with each intent
- Response components from the RESPONSES sheet

### When to run

- After updating the Excel file
- When setting up the project for the first time
- When intents are not being detected properly

