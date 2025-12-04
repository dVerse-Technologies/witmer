# Client Data Management - Quick Start Guide

## For Development Team

### Initial Setup (One-Time)

1. **Generate templates:**
   ```bash
   cd backend
   npm run generate-client-templates
   ```

2. **Share templates with client:**
   - Send files from `client_data/templates/` folder
   - Include `client_data/README.md` and `docs/CLIENT_DATA_GUIDE_FOR_NON_TECHNICAL.md`

### Regular Updates (When Client Sends Files)

1. **Place files in active folder:**
   ```bash
   # Copy client files to:
   client_data/active/
   
   # Rename to match expected names:
   # role_weights_template.xlsx → role_weights.xlsx
   # activity_mapping_template.xlsx → activity_mapping.xlsx
   # response_packs_template.xlsx → response_packs.xlsx
   # phygital_tools_template.xlsx → phygital_tools.xlsx
   ```

2. **Validate:**
   ```bash
   npm run validate-client-data
   ```

3. **Import:**
   ```bash
   npm run import-client-data
   ```

4. **Verify:**
   ```bash
   # Check files exist
   ls backend/src/data/client/
   
   # Or check via API (if server running)
   curl http://localhost:3001/api/admin/client-data-status
   ```

### Hot Reload (Without Restart)

If server is running:

```bash
# Import first
npm run import-client-data

# Then reload via API
curl -X POST http://localhost:3001/api/admin/reload-client-data \
  -H "Authorization: Bearer <admin_token>"
```

## For Client Team (Ms. Prafulla)

### Getting Started

1. **Download templates** from email/file sharing
2. **Open in Excel** (or Google Sheets)
3. **Fill in data** following the guide
4. **Save files** (keep same names)
5. **Email back** to development team

### Detailed Instructions

See: `docs/CLIENT_DATA_GUIDE_FOR_NON_TECHNICAL.md`

## Troubleshooting

### Import Fails

**Check:**
- Files are in `client_data/active/`
- Files have correct names
- Files are .xlsx format

**Fix:**
```bash
npm run validate-client-data
# Fix errors shown
npm run import-client-data
```

### Service Uses Default Values

**Check:**
- Data was imported: `ls backend/src/data/client/`
- Files exist and are readable

**Fix:**
```bash
# Re-import
npm run import-client-data

# Or reload service (if running)
# Call reload API endpoint
```

## Quick Reference

### File Locations

- **Templates:** `client_data/templates/`
- **Active Data:** `client_data/active/`
- **Imported JSON:** `backend/src/data/client/`
- **Backups:** `client_data/archive/[timestamp]/`

### Commands

```bash
# Generate templates
npm run generate-client-templates

# Validate data
npm run validate-client-data

# Import data
npm run import-client-data
```

### API Endpoints

```bash
# Get status
GET /api/admin/client-data-status

# Reload data
POST /api/admin/reload-client-data
```

---

**Need Help?** See full documentation:
- Technical: `docs/CLIENT_DATA_MANAGEMENT.md`
- Workflow: `docs/CLIENT_DATA_WORKFLOW.md`
- Client Guide: `docs/CLIENT_DATA_GUIDE_FOR_NON_TECHNICAL.md`

