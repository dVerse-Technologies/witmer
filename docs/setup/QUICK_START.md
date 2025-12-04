# Mindn 2.0 - Quick Start Guide

## For Coding Laymen: Step-by-Step Setup

This guide assumes you're new to coding. Follow each step carefully.

### Prerequisites Checklist

Before starting, make sure you have:
- [ ] Windows 10/11 computer
- [ ] Internet connection
- [ ] Administrator access to install software

---

## Step 1: Install Required Software

### 1.1 Install Node.js
1. Go to https://nodejs.org/
2. Download the "LTS" version (recommended)
3. Run the installer
4. Click "Next" through all prompts (default settings are fine)
5. Click "Finish" when done
6. **Verify**: Open PowerShell and type: `node --version`
   - You should see something like `v18.17.0` or higher

### 1.2 Install PostgreSQL
1. Go to https://www.postgresql.org/download/windows/
2. Download the Windows installer
3. Run the installer
4. **Important**: Remember the password you set for the "postgres" user
5. Keep default port (5432)
6. Complete the installation
7. **Verify**: PostgreSQL should be running (check Windows Services)

### 1.3 Install Git (Optional but Recommended)
1. Go to https://git-scm.com/download/win
2. Download and install
3. Use default settings

---

## Step 2: Set Up the Project

### 2.1 Open Project Folder
1. Navigate to: `C:\Users\krish\OneDrive\Documents\witmer_v1`
2. This is your project folder

### 2.2 Open Terminal/PowerShell
1. Right-click in the folder
2. Select "Open in Terminal" or "Open PowerShell window here"
3. Or press `Shift + Right-click` and select "Open PowerShell window here"

---

## Step 3: Set Up Database

### 3.1 Create Database
1. Open pgAdmin (installed with PostgreSQL)
2. Or use PowerShell:
   ```powershell
   psql -U postgres
   ```
3. Enter your PostgreSQL password when prompted
4. Run this command:
   ```sql
   CREATE DATABASE mindn_db;
   ```
5. Type `\q` to exit

### 3.2 Run Database Schema
1. In PowerShell (in your project folder), run:
   ```powershell
   psql -U postgres -d mindn_db -f database/schema.sql
   ```
2. Enter password when prompted
3. You should see "CREATE TABLE" messages

---

## Step 4: Set Up Backend

### 4.1 Navigate to Backend Folder
```powershell
cd backend
```

### 4.2 Install Dependencies
```powershell
npm install
```
**Wait for this to complete** (may take 2-5 minutes)

### 4.3 Create Environment File
1. Copy the example file:
   ```powershell
   copy .env.example .env
   ```
2. Open `.env` file in Notepad or VS Code
3. Update these values:
   ```
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/mindn_db
   JWT_SECRET=change-this-to-a-random-string-in-production
   OPENAI_API_KEY=your-openai-api-key-here
   ```
4. Replace `YOUR_PASSWORD` with your PostgreSQL password
5. Save the file

### 4.4 Get OpenAI API Key
1. Go to https://platform.openai.com/
2. Sign up or log in
3. Go to API Keys section
4. Create a new API key
5. Copy it and paste into `.env` file

### 4.5 Start Backend Server
```powershell
npm run dev
```
**Keep this window open!** You should see:
```
🚀 Mindn 2.0 Backend running on port 3001
✅ Connected to PostgreSQL database
```

---

## Step 5: Set Up Frontend (In New Terminal)

### 5.1 Open New PowerShell Window
1. Keep backend running
2. Open a **new** PowerShell window
3. Navigate to project folder:
   ```powershell
   cd C:\Users\krish\OneDrive\Documents\witmer_v1
   ```

### 5.2 Navigate to Frontend Folder
```powershell
cd frontend
```

### 5.3 Install Dependencies
```powershell
npm install
```
**Wait for this to complete**

### 5.4 Create Environment File
1. Copy the example:
   ```powershell
   copy .env.example .env
   ```
2. Open `.env` and make sure it has:
   ```
   REACT_APP_API_URL=http://localhost:3001/api
   ```

### 5.5 Start Frontend
```powershell
npm start
```
**Wait** - Your browser should automatically open to http://localhost:3000

---

## Step 6: Test the Application

### 6.1 Register a Test User
1. In the browser, you should see a registration/login page
2. Enter:
   - Email: `test@example.com`
   - Password: `test123456`
3. Click "Register"

### 6.2 Test Chat
1. After logging in, you should see a chat interface
2. Type: "Hello, I'm feeling stressed"
3. You should get a response from the AI

### 6.3 Check Backend Logs
- Look at your backend PowerShell window
- You should see API requests being logged

---

## Troubleshooting

### Problem: "npm is not recognized"
**Solution**: Node.js isn't installed or not in PATH. Reinstall Node.js and restart PowerShell.

### Problem: "Cannot connect to database"
**Solution**: 
1. Check PostgreSQL is running (Windows Services)
2. Verify password in `.env` file
3. Check DATABASE_URL format

### Problem: "Port 3001 already in use"
**Solution**: 
1. Change PORT in `backend/.env` to `3002`
2. Update `frontend/.env` API_URL to use port 3002

### Problem: "OpenAI API error"
**Solution**:
1. Check API key is correct in `.env`
2. Verify you have credits in OpenAI account
3. Check internet connection

### Problem: Frontend won't start
**Solution**:
1. Make sure backend is running first
2. Check `frontend/.env` has correct API URL
3. Try deleting `node_modules` and running `npm install` again

---

## Next Steps

Once everything is working:

1. **Read the Documentation**:
   - `docs/PROJECT_PLAN.md` - Overall architecture
   - `docs/setup/SETUP_GUIDE.md` - Detailed setup
   - `docs/INTEGRATION_GUIDE.md` - How to integrate with tool backend
   - `docs/API.md` - API documentation

2. **Test Features**:
   - Chat with AI
   - Check tool suggestions
   - View dashboard
   - Test memory system

3. **Customize**:
   - Update AI backstory
   - Add key memories
   - Configure proactive mode

---

## Getting Help

If you're stuck:
1. Check error messages in PowerShell
2. Review the documentation files
3. Check that all services are running:
   - PostgreSQL (Windows Services)
   - Backend (PowerShell window 1)
   - Frontend (PowerShell window 2)

## Common Commands Reference

```powershell
# Start backend
cd backend
npm run dev

# Start frontend (in new window)
cd frontend
npm start

# Check if database is running
psql -U postgres -c "SELECT version();"

# View database tables
psql -U postgres -d mindn_db -c "\dt"
```

---

**Congratulations!** You've set up Mindn 2.0. The backend is running on port 3001 and frontend on port 3000.

