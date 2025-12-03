# Troubleshooting Guide

## Common Issues and Solutions

### 1. "Failed to send message" Error

**Possible Causes:**
- Backend server is not running
- Database connection issue
- Missing environment variables
- CORS issue
- Invalid authentication token

**Solutions:**

#### Check Backend Server
1. Make sure the backend is running:
   ```bash
   cd backend
   npm start
   ```
   You should see: `🚀 Mindn 2.0 Backend running on port 3001`

2. Test the backend health endpoint:
   ```bash
   curl http://localhost:3001/api/health
   ```
   Should return: `{"status":"ok","message":"Mindn 2.0 API is running"}`

#### Check Database Connection
1. Verify PostgreSQL is running
2. Check your `.env` file in the `backend` directory:
   ```
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/mindn_db
   JWT_SECRET=your-secret-key-here
   OPENAI_API_KEY=your-openai-api-key-here (optional, but recommended)
   ```

3. Test database connection:
   ```bash
   cd backend
   node -e "require('dotenv').config(); const {query} = require('./src/utils/database'); query('SELECT NOW()').then(() => console.log('DB Connected!')).catch(e => console.error('DB Error:', e.message));"
   ```

#### Check Frontend Configuration
1. Verify `.env` file in `frontend` directory:
   ```
   REACT_APP_API_URL=http://localhost:3001/api
   ```

2. Check browser console (F12) for detailed error messages

#### Check Authentication
1. Make sure you're logged in
2. Check if token is stored in localStorage:
   - Open browser console (F12)
   - Run: `localStorage.getItem('token')`
   - Should return a JWT token string

3. If token is missing or invalid, log out and log back in

### 2. WebSocket Connection Errors

**Note:** WebSocket errors are normal if the connection fails. The app will automatically fall back to polling for notifications.

**If you see WebSocket errors in console:**
- This is expected behavior - notifications will still work via polling
- Check that the backend is running on port 3001
- WebSocket is optional - the app works fine without it

### 3. "Cannot connect to server" Error

**Solutions:**
1. Verify backend is running on port 3001
2. Check firewall settings
3. Verify `REACT_APP_API_URL` in frontend `.env` matches backend URL
4. Try accessing `http://localhost:3001/api/health` directly in browser

### 4. Database Errors

**Common Issues:**
- Database doesn't exist: Run `CREATE DATABASE mindn_db;` in PostgreSQL
- Tables don't exist: Run `database/schema.sql` to create tables
- Connection string incorrect: Check `DATABASE_URL` in backend `.env`

**To reset database:**
```bash
# Connect to PostgreSQL
psql -U postgres

# Drop and recreate database
DROP DATABASE mindn_db;
CREATE DATABASE mindn_db;
\q

# Run schema
psql -U postgres -d mindn_db -f database/schema.sql
```

### 5. OpenAI API Errors

**Note:** The app works without OpenAI API key, but with limited functionality.

**If you see OpenAI errors:**
- Mood analysis will use keyword-based fallback
- Chat responses will be basic fallback messages
- To enable full AI features, add `OPENAI_API_KEY` to backend `.env`

### 6. Tool Suggestions Not Appearing

**Check:**
1. Mood score must be < 6 OR emotions must be detected
2. Try messages like:
   - "I'm feeling really anxious"
   - "I'm stressed about work"
   - "I'm feeling down"

3. Check browser console for errors
4. Verify backend logs for tool suggestion errors

### 7. Frontend Not Loading

**Solutions:**
1. Clear browser cache
2. Stop and restart frontend:
   ```bash
   cd frontend
   npm start
   ```
3. Check for JavaScript errors in browser console (F12)
4. Verify all dependencies are installed:
   ```bash
   cd frontend
   npm install
   ```

## Debugging Steps

### Step 1: Check Backend Logs
Look at the terminal where backend is running for error messages.

### Step 2: Check Browser Console
Open browser DevTools (F12) and check:
- Console tab for JavaScript errors
- Network tab for failed API requests
- Application tab > Local Storage for token

### Step 3: Test API Endpoints Directly
Use curl or Postman to test:
```bash
# Health check
curl http://localhost:3001/api/health

# Login (replace with your credentials)
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Send message (replace TOKEN with actual token)
curl -X POST http://localhost:3001/api/chat/message \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message":"Hello"}'
```

### Step 4: Check Environment Variables
```bash
# Backend
cd backend
node -e "require('dotenv').config(); console.log('DB:', process.env.DATABASE_URL ? 'SET' : 'NOT SET'); console.log('JWT:', process.env.JWT_SECRET ? 'SET' : 'NOT SET');"

# Frontend
cd frontend
node -e "console.log('API URL:', process.env.REACT_APP_API_URL || 'NOT SET')"
```

## Still Having Issues?

1. Check that both backend and frontend are running
2. Verify all environment variables are set correctly
3. Check database connection and schema
4. Review browser console and backend logs for specific error messages
5. Try logging out and logging back in
6. Clear browser cache and localStorage

## Getting Help

When reporting issues, please include:
- Error message from browser console
- Backend terminal output
- Steps to reproduce
- Your environment (OS, Node version, etc.)


