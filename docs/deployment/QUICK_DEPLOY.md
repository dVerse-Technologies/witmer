# Quick Deployment Guide

## 🚀 Fastest Way: Railway (Recommended)

### Step 1: Prepare Your Code
1. Make sure your code is pushed to GitHub
2. Ensure `.env` files are in `.gitignore` (already done)

### Step 2: Deploy Backend
1. Go to [railway.app](https://railway.app) and sign up with GitHub
2. Click **"New Project"** → **"Deploy from GitHub repo"**
3. Select your repository
4. Railway will detect it's a Node.js app
5. Click on the service → **Settings** → **Root Directory** → Set to `backend`
6. Go to **Variables** tab and add:
   ```
   PORT=3001
   DATABASE_URL=<will be set automatically>
   JWT_SECRET=your-super-secret-key-change-this-12345
   OPENAI_API_KEY=your-openai-key-here
   TOOL_BACKEND_URL=https://api.mindn.ai/tools
   NODE_ENV=production
   ALLOWED_ORIGINS=https://your-frontend-url.railway.app,https://your-custom-domain.com
   ```

### Step 3: Add PostgreSQL Database
1. In Railway dashboard, click **"New"** → **"Database"** → **"PostgreSQL"**
2. Railway will create a PostgreSQL instance
3. Copy the `DATABASE_URL` from the database service
4. Go back to your backend service → **Variables** → Update `DATABASE_URL`

### Step 4: Run Database Schema
1. Get the connection string from Railway database
2. Use a tool like [pgAdmin](https://www.pgadmin.org/) or [DBeaver](https://dbeaver.io/)
3. Connect to your Railway PostgreSQL database
4. Run the SQL from `database/schema.sql`

### Step 5: Deploy Frontend
1. In Railway, click **"New"** → **"Deploy from GitHub repo"**
2. Select the same repository
3. Click on the service → **Settings** → **Root Directory** → Set to `frontend`
4. Go to **Variables** tab and add:
   ```
   REACT_APP_API_URL=https://your-backend-service.railway.app/api
   ```
5. Go to **Settings** → **Deploy** → Set:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npx serve -s build -l 3000`

### Step 6: Get Your URLs
- Backend URL: `https://your-backend-service.railway.app`
- Frontend URL: `https://your-frontend-service.railway.app`

### Step 7: Update Frontend WebSocket URL
Update `frontend/src/components/NotificationBell.js` to use the production backend URL for WebSocket connections.

---

## 🎯 Alternative: Render

### Backend:
1. Go to [render.com](https://render.com) → Sign up
2. **New** → **Web Service** → Connect GitHub
3. Settings:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Environment**: `Node`
4. Add environment variables (same as Railway)

### Database:
1. **New** → **PostgreSQL**
2. Copy connection string
3. Update `DATABASE_URL` in backend service

### Frontend:
1. **New** → **Static Site** → Connect GitHub
2. Settings:
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `build`
3. Add environment variable: `REACT_APP_API_URL`

---

## 📝 Important Notes

1. **WebSocket URLs**: In production, update WebSocket URLs to use `wss://` instead of `ws://`
2. **CORS**: Make sure `ALLOWED_ORIGINS` includes your frontend URL
3. **Database**: Always run `database/schema.sql` on your hosted database
4. **Environment Variables**: Never commit `.env` files to Git

---

## 🔧 Troubleshooting

**Backend won't start:**
- Check all environment variables are set
- Verify database connection string is correct
- Check logs in Railway/Render dashboard

**Frontend can't connect:**
- Verify `REACT_APP_API_URL` is set correctly
- Check CORS settings in backend
- Ensure backend is running

**WebSocket not working:**
- Railway/Render support WebSockets
- Use `wss://` in production
- Check CORS allows your frontend domain

---

## 💰 Cost Estimate

**Free Tier:**
- Railway: $5 credit/month (usually enough for demos)
- Render: Free tier available
- **Total: $0-5/month for demos**

**Production:**
- Railway: ~$10-20/month
- Database: ~$7-15/month
- **Total: ~$20-35/month**

---

## ✅ Pre-Deployment Checklist

- [ ] Code pushed to GitHub
- [ ] `.env` files in `.gitignore`
- [ ] Database schema ready (`database/schema.sql`)
- [ ] Environment variables documented
- [ ] CORS configured for production domains
- [ ] WebSocket URLs updated for production
- [ ] Test build locally: `npm run build` in frontend

---

**Need help?** Check `docs/deployment/DEPLOYMENT_GUIDE.md` for detailed instructions.

