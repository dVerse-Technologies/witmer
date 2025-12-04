# Client Data Management - Technical Documentation

## Overview

The Client Data Management system allows the psychologist team to update system configurations (role weights, activity mappings, response packs, and phygital tools) via Excel/CSV templates without requiring code changes.

## Architecture

```
client_data/
├── templates/          # Template files (shared with client)
├── active/            # Active data files (loaded by system)
└── archive/           # Archived versions (backups)

backend/
├── scripts/
│   ├── generateClientDataTemplates.js  # Generate template files
│   ├── importClientData.js             # Import active files
│   └── validateClientData.js            # Validate before import
└── src/
    ├── data/
    │   └── client/                      # Imported JSON files
    │       ├── roleWeights.json
    │       ├── activityMapping.json
    │       ├── responsePacks.json
    │       ├── phygitalTools.json
    │       └── metadata.json
    └── services/
        └── clientDataService.js         # Service to access client data
```

## File Formats

### Role Weights
- **Format:** CSV or Excel (.xlsx)
- **Location:** `client_data/active/role_weights.csv` or `role_weights.xlsx`
- **Columns:**
  - `Role` (required): Job role name (e.g., SALES, HR)
  - `Stress_Weight` (required): 1-10 scale
  - `Priority_Weight` (required): 1-10 scale
  - `Activity_Frequency_Multiplier` (required): 0.5-2.0
  - `Notes` (optional): Additional notes

### Activity Mapping
- **Format:** CSV or Excel (.xlsx)
- **Location:** `client_data/active/activity_mapping.csv` or `activity_mapping.xlsx`
- **Columns:**
  - `Problem_Type` (required): Problem description
  - `Zone` (required): Valid zones only
  - `Activity_Name` (required): Activity name
  - `Activity_ID` (required): Unique identifier
  - `Duration_Min` (required): Minutes
  - `Difficulty` (optional): Low, Medium, High
  - `Phygital_Type` (optional): Digital, Physical, Phygital
  - `QR_Code` (optional): QR code identifier
  - `App_Link` (optional): App route

### Response Packs
- **Format:** Excel (.xlsx) only
- **Location:** `client_data/active/response_packs.xlsx`
- **Columns:**
  - `Business_Insight` (required): Business scenario
  - `Intent_Category` (optional): Intent category
  - `Empathy` (optional): Empathetic statement
  - `Micro_Action` (optional): Quick action
  - `Tool` (optional): Tool name
  - `Format` (optional): Response format
  - `Duration` (optional): Duration string
  - `Follow_Up` (optional): Follow-up question
  - `Safety` (optional): Safety notes

### Phygital Tools
- **Format:** Excel (.xlsx) only
- **Location:** `client_data/active/phygital_tools.xlsx`
- **Columns:**
  - `Tool_ID` (required): Unique identifier
  - `Tool_Name` (required): Tool name
  - `Zone` (required): Valid zone
  - `Type` (required): Digital, Physical, or Phygital
  - `Description` (optional): Tool description
  - `Physical_Location` (optional): Gym location
  - `QR_Code` (optional): QR code
  - `App_Link` (optional): App route
  - `Gym_Map_Location` (optional): Map reference

## Scripts

### Generate Templates

```bash
npm run generate-client-templates
```

Generates Excel template files in `client_data/templates/` with sample data.

### Validate Data

```bash
npm run validate-client-data
```

Validates all files in `client_data/active/` before import. Checks:
- File existence
- Required columns
- Data types
- Value ranges
- Duplicate IDs
- Valid zone/type names

### Import Data

```bash
npm run import-client-data
```

Imports all files from `client_data/active/` and:
1. Backs up current data to `client_data/archive/[timestamp]/`
2. Parses CSV/Excel files
3. Validates data
4. Converts to JSON format
5. Saves to `backend/src/data/client/`
6. Updates metadata

## Service API

### clientDataService.js

```javascript
const clientDataService = require('./services/clientDataService');

// Get role weight
const roleWeight = clientDataService.getRoleWeight('SALES');
// Returns: { stress_weight: 8.5, priority_weight: 9.0, ... }

// Get activities for problem
const activities = clientDataService.getActivitiesForProblem('Deadline Stress');
// Returns: Array of activity objects

// Get response pack
const pack = clientDataService.getResponsePack('Sales Deadline Pressure');
// Returns: Response pack object or null

// Get phygital tool
const tool = clientDataService.getPhygitalTool('TOOL_001');
// Returns: Tool object or null

// Get tools by zone
const tools = clientDataService.getToolsByZone('Focus');
// Returns: Array of tools in Focus zone

// Reload data (force cache refresh)
clientDataService.reloadClientData();

// Check if data is loaded
const isLoaded = clientDataService.isClientDataLoaded();
```

## API Endpoints

### Reload Client Data

```http
POST /api/admin/reload-client-data
Authorization: Bearer <admin_token>
```

Reloads client data without restarting the server.

**Response:**
```json
{
  "success": true,
  "message": "Client data reloaded successfully",
  "imported_at": "2025-12-04T19:00:00.000Z",
  "warnings": []
}
```

### Get Client Data Status

```http
GET /api/admin/client-data-status
Authorization: Bearer <admin_token>
```

Returns metadata about imported client data.

**Response:**
```json
{
  "loaded": true,
  "last_imported": "2025-12-04T19:00:00.000Z",
  "version": "1.0.0",
  "role_count": 4,
  "activity_count": 12,
  "response_pack_count": 3,
  "tool_count": 4
}
```

## Integration Points

### Recommendation Service

Role weights are automatically applied to recommendation scoring:

```javascript
// In recommendationService.js
const roleWeight = clientDataService.getRoleWeight(userRole);
// Applied to score calculation
score *= roleWeight.activity_frequency_multiplier;
```

### AI Service

Response packs are matched to user messages:

```javascript
// In aiService.js
const matchedPacks = clientDataService.getAllResponsePacks();
// Added to system prompt when matched
```

### Tool Suggestions

Activity mapping is used for problem-to-activity recommendations:

```javascript
const activities = clientDataService.getActivitiesForProblem(problemType);
// Used to suggest activities
```

## Caching

Client data is cached for 5 minutes to improve performance. Cache is automatically refreshed:
- On service restart
- When `reloadClientData()` is called
- After cache expiration (5 minutes)

## Error Handling

### Default Values

If client data is not available, the service returns default values:
- Role weights: Default 5.0 for all roles
- Activity mapping: Empty object
- Response packs: Empty object
- Phygital tools: Empty array

### Validation Errors

Import script validates:
- File existence
- Required columns
- Data types
- Value ranges
- Duplicate IDs
- Valid enum values

Errors are reported but don't stop import if warnings only.

## Backup System

Before importing new data:
1. Current JSON files are backed up to `client_data/archive/[timestamp]/`
2. Timestamp format: `YYYY-MM-DDTHH-MM-SS`
3. All JSON files are copied
4. Old backups are preserved

## Production Deployment

### Initial Setup

1. Generate templates:
   ```bash
   npm run generate-client-templates
   ```

2. Share templates with client team

3. Wait for client to send updated files

### Regular Updates

1. Receive files from client
2. Place in `client_data/active/`
3. Validate:
   ```bash
   npm run validate-client-data
   ```
4. Import:
   ```bash
   npm run import-client-data
   ```
5. Verify:
   ```bash
   curl http://localhost:3001/api/admin/client-data-status
   ```

### Hot Reload (No Restart)

```bash
curl -X POST http://localhost:3001/api/admin/reload-client-data \
  -H "Authorization: Bearer <admin_token>"
```

## Troubleshooting

### Import Fails

**Check:**
1. Files exist in `client_data/active/`
2. File formats are correct (.xlsx or .csv)
3. Required columns are present
4. Data validation passes

**Solution:**
```bash
npm run validate-client-data
# Fix errors reported
npm run import-client-data
```

### Service Returns Default Values

**Check:**
1. Data was imported successfully
2. JSON files exist in `backend/src/data/client/`
3. Service can read files (permissions)

**Solution:**
```bash
# Check if files exist
ls backend/src/data/client/

# Reload service
clientDataService.reloadClientData()
```

### Cache Not Updating

**Solution:**
```javascript
// Force reload
clientDataService.reloadClientData();

// Or wait 5 minutes for automatic refresh
```

## Best Practices

1. **Always validate before import:**
   ```bash
   npm run validate-client-data
   ```

2. **Keep backups:**
   - Archive folder maintains history
   - Don't delete old backups immediately

3. **Test after import:**
   - Check API status endpoint
   - Verify data in service
   - Test recommendation system

4. **Monitor logs:**
   - Import script logs errors
   - Service logs warnings
   - API endpoints log requests

5. **Version control:**
   - Don't commit `client_data/active/` files
   - Commit templates only
   - Use `.gitignore` for active data

## File Structure

```
client_data/
├── .gitignore          # Ignore active/ files
├── README.md           # Client instructions
├── templates/          # Template files (committed)
│   ├── role_weights_template.xlsx
│   ├── activity_mapping_template.xlsx
│   ├── response_packs_template.xlsx
│   └── phygital_tools_template.xlsx
├── active/             # Active data (gitignored)
│   ├── role_weights.csv
│   ├── activity_mapping.csv
│   ├── response_packs.xlsx
│   └── phygital_tools.xlsx
└── archive/            # Backups (gitignored)
    └── 2025-12-04T19-00-00/
        ├── roleWeights.json
        ├── activityMapping.json
        ├── responsePacks.json
        └── phygitalTools.json
```

## Dependencies

- `xlsx`: Excel file parsing
- `csv-parser`: CSV file parsing
- `fs`: File system operations
- `path`: Path manipulation

## Future Enhancements

1. **Web UI:** Admin interface for uploading files
2. **Auto-validation:** Real-time validation in Excel
3. **Versioning:** Track changes over time
4. **Diff View:** Show what changed between versions
5. **Rollback:** Restore previous versions
6. **Scheduled Imports:** Auto-import on file change

---

**Last Updated:** December 2025  
**Version:** 1.0

