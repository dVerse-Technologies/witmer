# Step-by-Step Setup Guide

## ✅ What You Already Have
- ✅ Node.js v22.17.0 (installed)
- ✅ npm v10.9.2 (installed)
- ⚠️ PostgreSQL (needs to be set up)

---

## STEP 1: Install PostgreSQL (if not installed)

### Check if PostgreSQL is installed:
1. Press `Windows Key`
2. Search for "PostgreSQL" or "pgAdmin"
3. If you see "pgAdmin" or "SQL Shell (psql)", PostgreSQL is installed!

### If PostgreSQL is NOT installed:
1. Download from: https://www.postgresql.org/download/windows/
2. Run the installer
3. **Important:** Remember the password you set for the "postgres" user
4. **Important:** Check "Add PostgreSQL to PATH" during installation
5. Restart your computer after installation

---

## STEP 2: Create the Database

### Option A: Using pgAdmin (Easier - GUI)

1. Open **pgAdmin** (search for it in Windows)
2. Enter your PostgreSQL password when prompted
3. In the left sidebar, right-click on **"Databases"**
4. Click **"Create"** → **"Database..."**
5. Name it: `mindn_db`
6. Click **"Save"**

### Option B: Using Command Line

1. Open **SQL Shell (psql)** from Windows Start Menu
2. Press Enter 4 times (for default values)
3. Enter your PostgreSQL password
4. Type: `CREATE DATABASE mindn_db;`
5. Press Enter
6. Type: `\q` and press Enter to exit

---

## STEP 3: Set Up Database Tables

### Find PostgreSQL Installation Path

PostgreSQL is usually installed in one of these locations:
- `C:\Program Files\PostgreSQL\15\bin\psql.exe`
- `C:\Program Files\PostgreSQL\14\bin\psql.exe`
- `C:\Program Files\PostgreSQL\13\bin\psql.exe`

### Run the Schema File

Open PowerShell in your project folder and run (replace `15` with your PostgreSQL version):

```powershell
# Navigate to project folder
cd C:\Users\krish\OneDrive\Documents\witmer_v1

# Run schema (replace '15' with your PostgreSQL version number)
& "C:\Program Files\PostgreSQL\15\bin\psql.exe" -U postgres -d mindn_db -f database\schema.sql
```

**You'll be asked for your PostgreSQL password** - enter it and press Enter.

**Alternative:** If you have pgAdmin open, you can:
1. Right-click on `mindn_db` database
2. Click "Query Tool"
3. Open `database/schema.sql` file
4. Copy all contents and paste into Query Tool
5. Click "Execute" (F5)

---

## STEP 4: Configure Backend

### 4.1: Edit the .env File

1. Go to: `C:\Users\krish\OneDrive\Documents\witmer_v1\backend`
2. Open the `.env` file (I just created it for you)
3. Edit these lines:

```env
# Replace 'your_password' with your actual PostgreSQL password
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/mindn_db

# Replace with your OpenAI API key (get from https://platform.openai.com/api-keys)
OPENAI_API_KEY=sk-your-openai-api-key-here

# Change this to any random string
JWT_SECRET=my-secret-key-abc123xyz789
```

**Example:**
```env
DATABASE_URL=postgresql://postgres:mypassword123@localhost:5432/mindn_db
OPENAI_API_KEY=sk-proj-abc123def456ghi789jkl012mno345pqr678
JWT_SECRET=super-secret-key-12345
```

### 4.2: Install Backend Dependencies

In PowerShell:

```powershell
cd C:\Users\krish\OneDrive\Documents\witmer_v1\backend
npm install
```

**Wait 2-5 minutes** for it to finish. You'll see lots of text scrolling.

---

## STEP 5: Configure Frontend

### 5.1: Edit Frontend .env (Optional)

The frontend `.env` file is already created. It should have:
```env
REACT_APP_API_URL=http://localhost:3001/api
```

You don't need to change this unless your backend runs on a different port.

### 5.2: Install Frontend Dependencies

Open a **NEW PowerShell window**:

```powershell
cd C:\Users\krish\OneDrive\Documents\witmer_v1\frontend
npm install
```

**Wait 3-5 minutes** for it to finish.

---

## STEP 6: Start the Servers

You need **TWO PowerShell windows** - one for backend, one for frontend.

### Window 1: Start Backend

```powershell
cd C:\Users\krish\OneDrive\Documents\witmer_v1\backend
npm run dev
```

**You should see:**
```
🚀 Mindn 2.0 Backend running on port 3001
📡 WebSocket server ready at ws://localhost:3001/ws
📝 Environment: development
```

**✅ Keep this window open!**

### Window 2: Start Frontend

```powershell
cd C:\Users\krish\OneDrive\Documents\witmer_v1\frontend
npm start
```

**You should see:**
- Browser opens automatically to http://localhost:3000
- Or you'll see "Compiled successfully!"

**✅ Keep this window open too!**

---

## STEP 7: Test the Application

### 7.1: Open the App

Your browser should open to: **http://localhost:3000**

If not, open your browser and type: `http://localhost:3000`

### 7.2: Register Your First Account

1. Click **"Register here"** or go to `/register`
2. Fill in the form:
   - **Email:** `test@example.com`
   - **Password:** `password123` (at least 6 characters)
   - **Account Type:** Select "Individual User"
   - **Check the consent box** ✅
3. Click **"Register"**

**If it works:** You'll be logged in and see the Chat page! 🎉

### 7.3: Test Chat

1. Type: `Hello, I'm feeling stressed`
2. Click **Send**
3. You should see:
   - AI response from Mindn
   - Mood score (1-10)
   - Tool suggestions (if mood is low)

---

## 🎯 Quick Command Reference

Copy and paste these commands in order:

```powershell
# 1. Navigate to project
cd C:\Users\krish\OneDrive\Documents\witmer_v1

# 2. Install backend dependencies
cd backend
npm install

# 3. Install frontend dependencies (NEW window)
cd ..\frontend
npm install

# 4. Start backend (Window 1)
cd ..\backend
npm run dev

# 5. Start frontend (Window 2 - NEW window)
cd ..\frontend
npm start
```

---

## ❌ Common Errors & Fixes

### Error: "Cannot connect to database"
**Fix:**
- Check PostgreSQL is running (Windows: Services → look for "postgresql")
- Verify password in `backend/.env` is correct
- Make sure database `mindn_db` exists

### Error: "Port 3001 already in use"
**Fix:**
- Close other programs using port 3001
- Or change PORT in `backend/.env` to 3002

### Error: "psql: command not found"
**Fix:**
- Use pgAdmin instead (GUI method)
- Or add PostgreSQL to PATH (reinstall PostgreSQL and check "Add to PATH")

### Error: "OpenAI API error"
**Fix:**
- Check your API key in `backend/.env` is correct
- Make sure you have credits in OpenAI account
- API key should start with `sk-`

### Error: "npm install fails"
**Fix:**
- Check internet connection
- Try: `npm cache clean --force` then `npm install` again

---

## ✅ Success Checklist

After setup, verify:
- [ ] Backend shows "running on port 3001"
- [ ] Frontend shows "Compiled successfully"
- [ ] Browser opens to http://localhost:3000
- [ ] Can register a new account
- [ ] Can login
- [ ] Chat sends messages and gets AI responses
- [ ] Can navigate to different pages (Dashboard, Recommendations, etc.)

---

## 📞 Still Stuck?

1. **Check the terminal** - Error messages usually tell you what's wrong
2. **Check browser console** - Press F12, look at "Console" tab
3. **Verify .env files** - Make sure passwords and API keys are correct
4. **Check PostgreSQL** - Make sure it's running and database exists

---

## 🎉 You're Done!

If everything works, you're ready to demo the application!

**Next:** Follow `docs/DEMO_SETUP.md` for testing different features.

