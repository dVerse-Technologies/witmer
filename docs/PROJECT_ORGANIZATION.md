# Project Organization Summary

This document describes the organization structure of the Mindn 2.0 project.

## Directory Structure

```
witmer-Dec_3_2025/
├── backend/                    # Node.js backend application
├── frontend/                   # React frontend application
├── database/                   # Database schema and scripts
├── client_data/                # Client data files (Excel templates)
├── client_requirements/        # Client requirements and specifications
├── deployment/                 # Deployment documentation
│   └── README.md              # Info about deployment configs
├── docs/                       # Project documentation
│   ├── setup/                 # Setup and installation guides
│   │   ├── SETUP_GUIDE.md
│   │   ├── QUICK_START.md
│   │   ├── QUICK_START_COMPLETE.md
│   │   ├── STEP_BY_STEP_SETUP.md
│   │   └── FRONTEND_SETUP.md
│   ├── deployment/            # Deployment guides
│   │   ├── DEPLOYMENT_GUIDE.md
│   │   └── QUICK_DEPLOY.md
│   ├── testing/               # Testing guides
│   │   ├── TESTING_GUIDE.md
│   │   ├── TEST_API.md
│   │   └── TESTING_AUTOMATION.md
│   ├── troubleshooting/       # Troubleshooting guides
│   │   └── TROUBLESHOOTING.md
│   └── ...                   # Other documentation files
├── old_files/                 # Obsolete/debug files (archived)
│   ├── README.md
│   ├── DEBUG_REGISTRATION_ERROR.md
│   ├── FIX_REGISTRATION_ERROR.md
│   ├── REGISTRATION_DEBUG.md
│   ├── REGISTRATION_FIXED.md
│   ├── QUICK_FIX_REGISTRATION.md
│   ├── EA_IMPLEMENTATION_COMPLETE.md
│   └── CHANGES_SUMMARY.md
├── railway.json              # Railway deployment config (root - required)
├── render.yaml                # Render deployment config (root - required)
├── vercel.json                # Vercel deployment config (root - required)
└── README.md                  # Main project README
```

## File Organization Principles

### Root Directory
The root directory contains only essential files:
- **README.md** - Main project documentation
- **railway.json**, **render.yaml**, **vercel.json** - Deployment configuration files (must remain in root for platform detection)

### Documentation Structure
Documentation is organized by purpose:
- **docs/setup/** - All setup and installation guides
- **docs/deployment/** - Deployment guides and instructions
- **docs/testing/** - Testing guides and documentation
- **docs/troubleshooting/** - Troubleshooting guides
- **docs/** - Other general documentation

### Archived Files
Obsolete, debug, and historical files are stored in **old_files/**:
- Debug files from past issues
- Implementation summaries that are no longer current
- Historical change logs

These files are kept for reference but are not actively maintained.

### Deployment Configurations
Deployment configuration files (`railway.json`, `render.yaml`, `vercel.json`) remain in the root directory because:
- Hosting platforms automatically detect them in the root
- Moving them to a subdirectory would break automatic detection
- This follows industry standard practices

See `deployment/README.md` for more information.

## Quick Reference

### Setup Guides
- Quick Start: `docs/setup/QUICK_START.md`
- Complete Setup: `docs/setup/SETUP_GUIDE.md`
- Step-by-Step: `docs/setup/STEP_BY_STEP_SETUP.md`
- Frontend Setup: `docs/setup/FRONTEND_SETUP.md`

### Deployment
- Deployment Guide: `docs/deployment/DEPLOYMENT_GUIDE.md`
- Quick Deploy: `docs/deployment/QUICK_DEPLOY.md`

### Testing
- Testing Guide: `docs/testing/TESTING_GUIDE.md`
- Testing Automation: `docs/testing/TESTING_AUTOMATION.md`
- API Testing: `docs/testing/TEST_API.md`

### Troubleshooting
- Troubleshooting Guide: `docs/troubleshooting/TROUBLESHOOTING.md`

### Other Documentation
- Project Plan: `docs/PROJECT_PLAN.md`
- Integration Guide: `docs/INTEGRATION_GUIDE.md`
- API Documentation: `docs/API.md`
- Architecture: `docs/architecture/system-architecture.md`

## Migration Notes

This organization was implemented on December 5, 2025. All file references have been updated to reflect the new structure. If you find any broken references, please update them to use the new paths.

## Benefits of This Organization

1. **Clear Structure** - Easy to find documentation by purpose
2. **Reduced Clutter** - Root directory is clean and focused
3. **Better Maintainability** - Related files are grouped together
4. **Industry Standards** - Follows common project organization practices
5. **Preserved History** - Old files are archived, not deleted

