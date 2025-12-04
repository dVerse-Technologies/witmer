# Deployment Documentation

This directory contains deployment-related documentation.

## Deployment Configuration Files

**Note:** Deployment configuration files (`railway.json`, `render.yaml`, `vercel.json`) are located in the **repository root** directory, not in this folder. This is because hosting platforms automatically detect these files when they are in the root directory.

### Why in Root?

- **Railway**: Automatically detects `railway.json` in the repository root
- **Render**: Automatically detects `render.yaml` in the repository root  
- **Vercel**: Automatically detects `vercel.json` in the repository root

Moving these files to a subdirectory would break automatic detection by these platforms.

## Documentation

For detailed deployment instructions, see:
- `docs/deployment/DEPLOYMENT_GUIDE.md` - Comprehensive deployment guide
- `docs/deployment/QUICK_DEPLOY.md` - Quick deployment guide

## Configuration Files Location

- `railway.json` - Railway.app deployment configuration (in root)
- `render.yaml` - Render.com deployment configuration (in root)
- `vercel.json` - Vercel deployment configuration (in root)

## Notes

- Environment variables should be set in the platform's dashboard, not in config files
- Database connection strings are typically provided by the hosting platform
- These config files define build and deployment settings only

