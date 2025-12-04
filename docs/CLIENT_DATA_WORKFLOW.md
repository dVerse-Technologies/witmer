# Client Data Management - Complete Workflow

## Overview

This document describes the complete workflow for managing client data updates, from initial setup to regular updates.

---

## 🔄 Complete Workflow Diagram

```
Client Team                    Development Team                  System
    │                                │                             │
    │  1. Request Templates          │                             │
    │──────────────────────────────>│                             │
    │                                │                             │
    │  2. Generate Templates         │                             │
    │                                │───npm run generate──────>  │
    │                                │                             │
    │  3. Send Templates             │                             │
    │<───────────────────────────────│                             │
    │                                │                             │
    │  4. Fill Templates             │                             │
    │    (Excel editing)             │                             │
    │                                │                             │
    │  5. Send Updated Files         │                             │
    │──────────────────────────────>│                             │
    │                                │                             │
    │                                │  6. Place in active/        │
    │                                │───Copy files─────────────> │
    │                                │                             │
    │                                │  7. Validate               │
    │                                │───npm run validate───────> │
    │                                │<──Validation Results───────│
    │                                │                             │
    │                                │  8. Import                 │
    │                                │───npm run import─────────> │
    │                                │<──Import Results───────────│
    │                                │                             │
    │                                │  9. Verify                 │
    │                                │───Check API───────────────> │
    │                                │<──Status Response──────────│
    │                                │                             │
    │  10. Confirmation              │                             │
    │<───────────────────────────────│                             │
    │                                │                             │
```

---

## 📋 Detailed Workflow Steps

### Phase 1: Initial Setup (One-Time)

#### Step 1.1: Generate Templates

**Who:** Development Team  
**When:** First time setup

```bash
cd backend
npm run generate-client-templates
```

**Result:** Template files created in `client_data/templates/`

**Files Created:**
- `role_weights_template.xlsx`
- `activity_mapping_template.xlsx`
- `response_packs_template.xlsx`
- `phygital_tools_template.xlsx`

---

#### Step 1.2: Share Templates with Client

**Who:** Development Team  
**Action:** Send template files to client team (Ms. Prafulla)

**Method:**
- Email with attachments
- File sharing service (Google Drive, Dropbox)
- Direct folder access

**Include:**
- Template files
- `client_data/README.md` (client instructions)
- `docs/CLIENT_DATA_GUIDE_FOR_NON_TECHNICAL.md` (detailed guide)

---

### Phase 2: Client Updates (Regular)

#### Step 2.1: Client Receives Templates

**Who:** Client Team (Ms. Prafulla)  
**Action:** Download template files

**Instructions:**
1. Open email/file sharing link
2. Download all 4 template files
3. Save to a folder (e.g., Desktop > EA Templates)

---

#### Step 2.2: Client Fills Templates

**Who:** Client Team  
**Action:** Fill in data using Excel

**Process:**
1. Open template file in Excel
2. Review sample data
3. Add/modify rows as needed
4. Fill all required columns
5. Save file (keep same name)

**Reference:** See `docs/CLIENT_DATA_GUIDE_FOR_NON_TECHNICAL.md` for detailed instructions

**Time Estimate:** 30-60 minutes per file

---

#### Step 2.3: Client Sends Files Back

**Who:** Client Team  
**Action:** Email updated files

**Email Format:**
```
To: [dev-team@example.com]
Subject: Client Data Update - December 4, 2025

Hi,

I've updated the following files:
- role_weights_template.xlsx
- activity_mapping_template.xlsx

Changes made:
- Added new role: MARKETING
- Updated SALES stress weight to 9.0
- Added 3 new activities for "Team Conflict"

Files attached.

Thanks,
Ms. Prafulla
```

**Attachments:** Only files that were changed

---

### Phase 3: Development Team Processing

#### Step 3.1: Receive Files

**Who:** Development Team  
**Action:** Download files from email

**Checklist:**
- [ ] All expected files received
- [ ] Files are .xlsx format
- [ ] Filenames match templates

---

#### Step 3.2: Place Files in Active Folder

**Who:** Development Team  
**Action:** Copy files to `client_data/active/`

**Commands:**
```bash
# Copy files to active folder
cp role_weights_template.xlsx client_data/active/role_weights.xlsx
cp activity_mapping_template.xlsx client_data/active/activity_mapping.xlsx
# etc.
```

**Note:** Rename to match expected filenames (remove `_template`)

---

#### Step 3.3: Validate Data

**Who:** Development Team  
**Action:** Run validation script

```bash
cd backend
npm run validate-client-data
```

**Expected Output:**
```
🔍 Validating client data files...

📊 Validating role weights...
   ✅ Valid (5 roles)

🗺️  Validating activity mapping...
   ✅ Valid (15 activities)

💬 Validating response packs...
   ✅ Valid (8 packs)

🛠️  Validating phygital tools...
   ✅ Valid (12 tools)

📋 Validation Summary:
✅ All files are valid and ready for import!
```

**If Errors:**
1. Review error messages
2. Contact client with specific issues
3. Wait for corrected files
4. Re-validate

---

#### Step 3.4: Import Data

**Who:** Development Team  
**Action:** Run import script

```bash
npm run import-client-data
```

**Expected Output:**
```
🔄 Starting client data import...

📦 Backed up 4 files to archive/2025-12-04T19-00-00/

📊 Importing role weights...
   ✅ Imported 5 roles

🗺️  Importing activity mapping...
   ✅ Imported 15 activities across 8 problem types

💬 Importing response packs...
   ✅ Imported 8 response packs

🛠️  Importing phygital tools...
   ✅ Imported 12 phygital tools

🔍 Validating imported data...
   ✅ All data validated successfully

💾 Saving to application format...
   ✅ Data saved successfully

✅ Client data import completed successfully!
```

**If Errors:**
1. Check error messages
2. Review backup in `client_data/archive/`
3. Fix issues and re-import
4. Contact client if data issues

---

#### Step 3.5: Verify Import

**Who:** Development Team  
**Action:** Check import status

**Method 1: Check Files**
```bash
ls backend/src/data/client/
# Should see:
# - roleWeights.json
# - activityMapping.json
# - responsePacks.json
# - phygitalTools.json
# - metadata.json
```

**Method 2: Check API**
```bash
curl http://localhost:3001/api/admin/client-data-status \
  -H "Authorization: Bearer <admin_token>"
```

**Expected Response:**
```json
{
  "loaded": true,
  "last_imported": "2025-12-04T19:00:00.000Z",
  "version": "1.0.0",
  "role_count": 5,
  "activity_count": 15,
  "response_pack_count": 8,
  "tool_count": 12
}
```

---

#### Step 3.6: Test System

**Who:** Development Team  
**Action:** Verify system uses new data

**Tests:**
1. Check recommendations use role weights
2. Verify activity mapping works
3. Test response packs in chat
4. Confirm phygital tools accessible

---

#### Step 3.7: Send Confirmation

**Who:** Development Team  
**Action:** Email client confirmation

**Email Format:**
```
To: [client@example.com]
Subject: Client Data Updated Successfully - December 4, 2025

Hi Ms. Prafulla,

Your data updates have been successfully imported:

✅ Role weights: 5 roles imported
✅ Activity mapping: 15 activities imported
✅ Response packs: 8 packs imported
✅ Phygital tools: 12 tools imported

The system is now using your updated data.

Thanks,
Development Team
```

---

### Phase 4: Hot Reload (Alternative Workflow)

If system is already running and you want to reload without restart:

#### Step 4.1: Import Data (Same as 3.4)

```bash
npm run import-client-data
```

#### Step 4.2: Reload via API

```bash
curl -X POST http://localhost:3001/api/admin/reload-client-data \
  -H "Authorization: Bearer <admin_token>"
```

**Response:**
```json
{
  "success": true,
  "message": "Client data reloaded successfully",
  "imported_at": "2025-12-04T19:05:00.000Z"
}
```

**Note:** Cache expires automatically after 5 minutes, but API reload is immediate.

---

## 🔍 Validation Rules

### Role Weights
- ✅ Role names must be unique
- ✅ Stress_Weight: 1-10
- ✅ Priority_Weight: 1-10
- ✅ Activity_Frequency_Multiplier: 0.5-2.0

### Activity Mapping
- ✅ Problem_Type required
- ✅ Zone must be valid (Focus, Creativity, etc.)
- ✅ Activity_ID must be unique
- ✅ Duration_Min must be positive number

### Response Packs
- ✅ Business_Insight must be unique
- ✅ All fields optional except Business_Insight

### Phygital Tools
- ✅ Tool_ID must be unique
- ✅ Zone must be valid
- ✅ Type must be: Digital, Physical, or Phygital

---

## ⚠️ Common Issues & Solutions

### Issue: Import Fails with "File not found"

**Cause:** Files not in `client_data/active/`  
**Solution:** Copy files to correct location

### Issue: Validation Errors

**Cause:** Data format issues  
**Solution:** 
1. Review error messages
2. Fix data in Excel
3. Re-save and re-import

### Issue: Duplicate IDs

**Cause:** Same ID used twice  
**Solution:** 
1. Find duplicates in Excel
2. Assign unique IDs
3. Re-import

### Issue: Service Returns Default Values

**Cause:** Data not imported or cache issue  
**Solution:**
1. Check if JSON files exist
2. Reload service: `clientDataService.reloadClientData()`
3. Re-import if needed

---

## 📊 Monitoring

### Check Import Status

```bash
# Via API
curl http://localhost:3001/api/admin/client-data-status

# Via files
cat backend/src/data/client/metadata.json
```

### View Archive

```bash
ls client_data/archive/
# Lists all backup timestamps
```

### Check Logs

```bash
# Import logs are printed to console
# Check server logs for service warnings
```

---

## 🎯 Best Practices

1. **Always validate before import**
2. **Keep backups** (automatic via archive)
3. **Test after import**
4. **Document changes** in email to client
5. **Monitor for errors** after deployment
6. **Communicate with client** about issues

---

## 📅 Typical Timeline

- **Client receives templates:** Day 1
- **Client fills templates:** Day 1-3
- **Client sends files:** Day 3
- **Development processes:** Day 3 (same day)
- **System updated:** Day 3
- **Confirmation sent:** Day 3

**Total Time:** 1-3 days (mostly client time)

---

## 🔐 Security Considerations

1. **Admin-only access:** API endpoints require admin authentication
2. **File validation:** Prevents malicious data injection
3. **Backup system:** Allows rollback if issues
4. **Git ignore:** Active data files not committed to repo

---

**Last Updated:** December 2025  
**Version:** 1.0

