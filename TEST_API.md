# Testing the API Endpoints

## ✅ What's Working

1. **Health Check** - `GET http://localhost:3001/api/health` ✅
2. **Chat** - Requires authentication (expected) ✅
3. **Notifications** - Requires authentication (expected) ✅

## ⚠️ Login Route Issue

The `/api/auth/login` endpoint requires a **POST** request with JSON data, not a GET request from the browser.

### Why "Route not found"?

When you type a URL in the browser, it sends a **GET** request. But `/api/auth/login` is a **POST** route that expects:
- Method: POST
- Content-Type: application/json
- Body: `{ "email": "...", "password": "..." }`

## How to Test Login

### Option 1: Use the Frontend (Recommended)

The frontend is designed to handle this. Just start the frontend:

```powershell
cd frontend
npm install
npm start
```

Then use the login page at `http://localhost:3000/login`

### Option 2: Use Postman or Similar Tool

1. Download Postman: https://www.postman.com/downloads/
2. Create a POST request to: `http://localhost:3001/api/auth/login`
3. Set Headers: `Content-Type: application/json`
4. Set Body (raw JSON):
   ```json
   {
     "email": "test@example.com",
     "password": "test123456"
   }
   ```

### Option 3: Use PowerShell/curl

```powershell
# Register a user first
Invoke-RestMethod -Uri "http://localhost:3001/api/auth/register" -Method Post -ContentType "application/json" -Body '{"email":"test@example.com","password":"test123456"}'

# Then login
Invoke-RestMethod -Uri "http://localhost:3001/api/auth/login" -Method Post -ContentType "application/json" -Body '{"email":"test@example.com","password":"test123456"}'
```

## Summary

**Your backend is working correctly!** ✅

The "Route not found" for login is expected when accessing via browser because:
- Browser sends GET request
- Login requires POST request with JSON body

**Solution:** Start the frontend and use the web interface, or use a tool like Postman to test POST endpoints.

