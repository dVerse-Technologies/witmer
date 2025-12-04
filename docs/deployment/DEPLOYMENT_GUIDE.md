# Deployment Guide - Mindn 2.0

This guide covers deploying your full-stack application (React frontend + Node.js backend + PostgreSQL) to various hosting platforms.

## Architecture Overview

- **Frontend**: React app (can deploy to Vercel/Netlify)
- **Backend**: Node.js/Express API with WebSocket support
- **Database**: PostgreSQL (requires hosted database)

## Option 1: Railway (Recommended for Full-Stack)

Railway is excellent for full-stack apps with WebSocket support.

### Steps:

1. **Sign up**: Go to [railway.app](https://railway.app) and sign up with GitHub

2. **Deploy Backend**:
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your repository
   - Select the `backend` folder
   - Railway will auto-detect Node.js

3. **Add PostgreSQL Database**:
   - In Railway dashboard, click "New" → "Database" → "PostgreSQL"
   - Railway will create a PostgreSQL instance
   - Copy the `DATABASE_URL` from the database service

4. **Set Environment Variables** (in backend service):
   ```
   PORT=3001
   DATABASE_URL=<from PostgreSQL service>
   JWT_SECRET=<generate a strong secret>
   OPENAI_API_KEY=<your OpenAI API key>
   TOOL_BACKEND_URL=https://api.mindn.ai/tools
   NODE_ENV=production
   ```

5. **Deploy Frontend**:
   - Create a new service in Railway
   - Select "Deploy from GitHub repo"
   - Choose the `frontend` folder
   - Set build command: `npm install && npm run build`
   - Set start command: `npx serve -s build -l 3000`
   - Add environment variable:
     ```
     REACT_APP_API_URL=https://your-backend-service.railway.app/api
     ```

6. **Update CORS** (in backend):
   - Add your frontend URL to CORS origins in `backend/server.js`

### Railway Pricing:
- Free tier: $5 credit/month
- Pay-as-you-go after that

---

## Option 2: Render (Good Alternative)

Render supports WebSockets and is similar to Railway.

### Steps:

1. **Sign up**: Go to [render.com](https://render.com)

2. **Deploy PostgreSQL Database**:
   - New → PostgreSQL
   - Choose free tier (or paid)
   - Copy the connection string

3. **Deploy Backend**:
   - New → Web Service
   - Connect your GitHub repo
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `node server.js`
   - Environment Variables:
     ```
     PORT=3001
     DATABASE_URL=<from PostgreSQL>
     JWT_SECRET=<strong secret>
     OPENAI_API_KEY=<your key>
     TOOL_BACKEND_URL=https://api.mindn.ai/tools
     NODE_ENV=production
     ```

4. **Deploy Frontend**:
   - New → Static Site
   - Connect GitHub repo
   - Root Directory: `frontend`
   - Build Command: `npm install && npm run build`
   - Publish Directory: `build`
   - Environment Variable:
     ```
     REACT_APP_API_URL=https://your-backend.onrender.com/api
     ```

### Render Pricing:
- Free tier available (with limitations)
- PostgreSQL: $7/month for production

---

## Option 3: Vercel (Frontend) + Railway/Render (Backend)

Vercel is excellent for frontend but doesn't support WebSockets well for backend.

### Frontend on Vercel:

1. **Install Vercel CLI**:
   ```bash
   npm i -g vercel
   ```

2. **Deploy**:
   ```bash
   cd frontend
   vercel
   ```

3. **Set Environment Variable**:
   - In Vercel dashboard → Settings → Environment Variables
   - Add: `REACT_APP_API_URL=https://your-backend-url/api`

4. **Build Settings**:
   - Framework Preset: Create React App
   - Build Command: `npm run build`
   - Output Directory: `build`

### Backend on Railway/Render:
- Follow Option 1 or 2 for backend deployment

---

## Option 4: Netlify (Frontend) + Railway/Render (Backend)

Similar to Vercel approach.

### Frontend on Netlify:

1. **Create `netlify.toml`** in `frontend` folder (see below)

2. **Deploy**:
   - Go to [netlify.com](https://netlify.com)
   - New site from Git
   - Connect repository
   - Base directory: `frontend`
   - Build command: `npm run build`
   - Publish directory: `build`

3. **Environment Variables**:
   - Site settings → Environment variables
   - Add: `REACT_APP_API_URL=https://your-backend-url/api`

---

## Database Options

### Free PostgreSQL Hosting:

1. **Supabase** (Recommended):
   - Go to [supabase.com](https://supabase.com)
   - Create project
   - Get connection string from Settings → Database
   - Free tier: 500MB database, 2GB bandwidth

2. **Neon**:
   - Go to [neon.tech](https://neon.tech)
   - Create project
   - Free tier: 3GB storage

3. **Railway/Render**:
   - Includes PostgreSQL in their services

---

## Pre-Deployment Checklist

### Backend:
- [ ] Update CORS to allow your frontend domain
- [ ] Set strong JWT_SECRET
- [ ] Set NODE_ENV=production
- [ ] Test database connection
- [ ] Run database migrations/schema

### Frontend:
- [ ] Update API URL in environment variables
- [ ] Update WebSocket URL in code (if needed)
- [ ] Test build locally: `npm run build`
- [ ] Check all environment variables are set

---

## Important Notes

1. **WebSocket Support**: 
   - Railway and Render support WebSockets
   - Vercel/Netlify don't support WebSockets for backend (only frontend)

2. **Environment Variables**:
   - Never commit `.env` files
   - Set all variables in hosting platform dashboard

3. **Database**:
   - Run `database/schema.sql` on your hosted database
   - Use a tool like pgAdmin or DBeaver to connect and run the schema

4. **HTTPS**:
   - All modern platforms provide HTTPS automatically
   - Update your frontend to use `wss://` for WebSocket connections in production

---

## Quick Start: Railway (Easiest)

1. Sign up at railway.app
2. Deploy backend from GitHub
3. Add PostgreSQL database
4. Set environment variables
5. Deploy frontend as separate service
6. Update frontend API URL
7. Done!

---

## Troubleshooting

### WebSocket Connection Fails:
- Check CORS settings
- Ensure backend URL uses `wss://` in production
- Verify WebSocket path is correct

### Database Connection Fails:
- Check DATABASE_URL format
- Verify database is accessible (not blocked by firewall)
- Check SSL settings

### Frontend Can't Connect to Backend:
- Verify REACT_APP_API_URL is set correctly
- Check CORS allows your frontend domain
- Ensure backend is running and accessible

---

## Cost Estimate

**Free Tier Options:**
- Railway: $5 credit/month (usually enough for small demos)
- Render: Free tier available
- Supabase: Free tier (500MB)
- Vercel: Free tier (unlimited for personal projects)

**Paid (Production):**
- Railway: ~$5-20/month
- Render: ~$7-25/month
- Database: ~$7-15/month
- **Total: ~$20-50/month for production**

---

## Need Help?

Check platform-specific documentation:
- [Railway Docs](https://docs.railway.app)
- [Render Docs](https://render.com/docs)
- [Vercel Docs](https://vercel.com/docs)
- [Netlify Docs](https://docs.netlify.com)

