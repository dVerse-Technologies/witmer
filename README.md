# Mindn 2.0 - AI Companion Chat Web Application

A comprehensive mental health and wellness AI companion application with intelligent intent detection, personalized content recommendations, and advanced features for individuals, managers, and enterprise administrators.

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Complete Setup Guide (For Non-Technical Users)](#complete-setup-guide-for-non-technical-users)
3. [System Capabilities](#system-capabilities)
4. [Feature Testing Guide](#feature-testing-guide)
5. [Troubleshooting](#troubleshooting)
6. [Support](#support)

---

## 🎯 Overview

Mindn 2.0 is an AI-powered mental health companion that provides:
- **Intelligent Chat**: AI conversations with context awareness and intent detection
- **Content Library**: Browse programs, masterclasses, tools, and micro-habits
- **Personalized Recommendations**: AI-powered content suggestions based on your needs
- **Progress Tracking**: Monitor your mental health journey over time
- **Team Management**: For managers to support their teams
- **Enterprise Analytics**: For administrators to track platform usage

---

## 🚀 Complete Setup Guide (For Non-Technical Users)

This guide will help you set up the application on a **brand new computer**, even if you're not familiar with coding.

### Prerequisites Checklist

Before starting, you'll need:
- ✅ A Windows, Mac, or Linux computer
- ✅ Internet connection
- ✅ Administrator access to install software

---

### STEP 1: Install Required Software

#### 1.1 Install Node.js (Required)

**What it is:** Node.js allows the application to run.

**How to install:**
1. Go to: https://nodejs.org/
2. Download the **LTS version** (recommended)
3. Run the installer
4. **Important:** Check "Automatically install necessary tools" during installation
5. Click "Next" through all screens
6. Restart your computer after installation

**Verify installation:**
- Open PowerShell (Windows) or Terminal (Mac/Linux)
- Type: `node --version`
- You should see something like: `v22.17.0`
- Type: `npm --version`
- You should see something like: `v10.9.2`

✅ **If you see version numbers, Node.js is installed correctly!**

#### 1.2 Install PostgreSQL (Required)

**What it is:** PostgreSQL stores all your data (users, chat history, etc.).

**Windows Installation:**
1. Go to: https://www.postgresql.org/download/windows/
2. Click "Download the installer"
3. Run the installer
4. **Important:** Remember the password you set for the "postgres" user (you'll need it later!)
5. **Important:** Check "Add PostgreSQL to PATH" during installation
6. Complete the installation
7. Restart your computer

**Mac Installation:**
1. Go to: https://www.postgresql.org/download/macosx/
2. Download Postgres.app or use Homebrew: `brew install postgresql@15`
3. Follow installation instructions

**Linux Installation:**
```bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
```

**Verify installation:**
- Windows: Search for "pgAdmin" in Start Menu - if it appears, PostgreSQL is installed
- Mac/Linux: Type `psql --version` in terminal

✅ **If pgAdmin opens or you see a version number, PostgreSQL is installed!**

#### 1.3 Install Git (Optional but Recommended)

**What it is:** Git helps you download and update the code.

**How to install:**
1. Go to: https://git-scm.com/downloads
2. Download for your operating system
3. Run the installer
4. Use default settings for all options
5. Restart your computer

---

### STEP 2: Download the Application

#### Option A: Using Git (Recommended)

1. Open PowerShell (Windows) or Terminal (Mac/Linux)
2. Navigate to where you want the project:
   ```bash
   cd C:\Users\YourName\Documents
   ```
3. Clone the repository:
   ```bash
   git clone https://github.com/krishnarajagopal2011/witmer.git
   cd witmer
   git checkout Dec_3_2025
   ```

#### Option B: Download ZIP File

1. Go to: https://github.com/krishnarajagopal2011/witmer
2. Click "Code" → "Download ZIP"
3. Extract the ZIP file to a folder (e.g., `C:\Users\YourName\Documents\witmer`)
4. Open PowerShell/Terminal in that folder

---

### STEP 3: Set Up the Database

#### 3.1 Create the Database

**Using pgAdmin (Easier - Windows/Mac):**

1. Open **pgAdmin** (search for it in Start Menu or Applications)
2. Enter your PostgreSQL password when prompted
3. In the left sidebar, expand "Servers" → "PostgreSQL"
4. Right-click on **"Databases"**
5. Click **"Create"** → **"Database..."**
6. Name: `mindn_db`
7. Click **"Save"**

**Using Command Line:**

1. Open PowerShell (Windows) or Terminal (Mac/Linux)
2. Type:
   ```bash
   psql -U postgres
   ```
3. Enter your PostgreSQL password
4. Type:
   ```sql
   CREATE DATABASE mindn_db;
   ```
5. Press Enter
6. Type: `\q` and press Enter to exit

#### 3.2 Create Database Tables

**Find your PostgreSQL installation path:**

- Windows: Usually `C:\Program Files\PostgreSQL\15\bin\psql.exe` (replace `15` with your version)
- Mac/Linux: Usually `/usr/local/bin/psql` or `/opt/homebrew/bin/psql`

**Run the schema file:**

**Windows PowerShell:**
```powershell
# Navigate to project folder
cd C:\Users\YourName\Documents\witmer

# Run schema (replace '15' with your PostgreSQL version)
& "C:\Program Files\PostgreSQL\15\bin\psql.exe" -U postgres -d mindn_db -f database\schema.sql
```

**Mac/Linux:**
```bash
cd ~/Documents/witmer
psql -U postgres -d mindn_db -f database/schema.sql
```

**You'll be asked for your PostgreSQL password** - enter it and press Enter.

**Alternative Method (Using pgAdmin):**
1. Open pgAdmin
2. Right-click on `mindn_db` database
3. Click "Query Tool"
4. Open the file `database/schema.sql` in a text editor
5. Copy all contents (Ctrl+A, Ctrl+C)
6. Paste into Query Tool (Ctrl+V)
7. Click "Execute" (F5) or press F5

✅ **If you see "CREATE TABLE" messages, the database is set up correctly!**

---

### STEP 4: Configure Backend

#### 4.1 Create Backend .env File

1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```

2. Create a file named `.env` (if it doesn't exist)

3. Open `.env` in a text editor (Notepad, VS Code, etc.)

4. Add these lines (replace with your actual values):

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=mindn_db
DB_USER=postgres
DB_PASSWORD=your_postgresql_password_here

# Alternative: Use full connection string
DATABASE_URL=postgresql://postgres:your_postgresql_password_here@localhost:5432/mindn_db

# Server Configuration
PORT=3001
NODE_ENV=development

# JWT Secret (change this to any random string)
JWT_SECRET=your-super-secret-key-change-this-in-production-12345

# OpenAI API Key (get from https://platform.openai.com/api-keys)
OPENAI_API_KEY=sk-your-openai-api-key-here

# WebSocket Configuration
WS_PORT=3001
```

**Important:**
- Replace `your_postgresql_password_here` with the password you set during PostgreSQL installation
- Replace `sk-your-openai-api-key-here` with your actual OpenAI API key (get it from https://platform.openai.com/api-keys)
- Replace `your-super-secret-key-change-this-in-production-12345` with any random string (e.g., `my-secret-key-abc123xyz789`)

#### 4.2 Install Backend Dependencies

In PowerShell/Terminal (still in the `backend` folder):

```bash
npm install
```

**Wait 2-5 minutes** - you'll see lots of text scrolling. This is normal!

✅ **When you see "added X packages", installation is complete!**

---

### STEP 5: Configure Frontend

#### 5.1 Create Frontend .env File

1. Navigate to the `frontend` folder:
   ```bash
   cd ../frontend
   ```

2. Create a file named `.env` (if it doesn't exist)

3. Open `.env` in a text editor

4. Add this line:

```env
REACT_APP_API_URL=http://localhost:3001/api
```

**Note:** You usually don't need to change this unless your backend runs on a different port.

#### 5.2 Install Frontend Dependencies

In PowerShell/Terminal (still in the `frontend` folder):

```bash
npm install
```

**Wait 3-5 minutes** - this will download React and other frontend libraries.

✅ **When you see "Compiled successfully" or "added X packages", installation is complete!**

---

### STEP 6: Seed Test Data (Optional but Recommended)

This adds sample content to the database so you can test features immediately.

1. Navigate to the `backend` folder:
   ```bash
   cd ../backend
   ```

2. Run the seed script:
   ```bash
   node scripts/seedTestContent.js
   ```

✅ **You should see: "✅ Test content seeded successfully!"**

---

### STEP 7: Start the Application

You need **TWO terminal windows** - one for backend, one for frontend.

#### Window 1: Start Backend Server

1. Open PowerShell/Terminal
2. Navigate to backend folder:
   ```bash
   cd C:\Users\YourName\Documents\witmer\backend
   ```
3. Start the server:
   ```bash
   npm run dev
   ```

**You should see:**
```
🚀 Mindn 2.0 Backend running on port 3001
📡 WebSocket server ready at ws://localhost:3001/ws
📝 Environment: development
```

✅ **Keep this window open!** The backend must stay running.

#### Window 2: Start Frontend Application

1. Open a **NEW** PowerShell/Terminal window
2. Navigate to frontend folder:
   ```bash
   cd C:\Users\YourName\Documents\witmer\frontend
   ```
3. Start the frontend:
   ```bash
   npm start
   ```

**You should see:**
- Browser opens automatically to `http://localhost:3000`
- Or you'll see "Compiled successfully!"

✅ **Keep this window open too!** The frontend must stay running.

---

### STEP 8: Access the Application

1. Open your web browser (Chrome, Firefox, Edge, Safari)
2. Go to: **http://localhost:3000**
3. You should see the Mindn login/registration page!

---

### STEP 9: Create Your First Account

1. Click **"Register here"** or go to `/register`
2. Fill in the registration form:
   - **Email:** `your-email@example.com`
   - **Password:** Choose a password (at least 6 characters)
   - **Account Type:** Select "Individual User"
   - **Check the consent box** ✅
3. Click **"Register"**

✅ **If successful, you'll be logged in and see the Chat page!**

---

## 🎯 System Capabilities

### For Individual Users

#### 1. **AI Companion Chat** 🤖
- **What it does:** Have natural conversations with an AI companion that understands context
- **Features:**
  - Text-based chat with intelligent responses
  - Audio chat (speech-to-text and text-to-speech)
  - Context memory - remembers your previous conversations
  - Intent detection - understands what you're asking for
  - Mood analysis - detects your emotional state
  - Safety monitoring - detects safety concerns and provides resources

#### 2. **Content Library** 📚
- **What it does:** Browse and access mental health content
- **Content Types:**
  - **Programs:** Multi-week structured programs (e.g., "Stress Management Program")
  - **Masterclasses:** Single-session educational content (e.g., "Mindfulness for Beginners")
  - **Tools:** Quick exercises and techniques (e.g., "4-7-8 Breathing Exercise")
  - **Micro-Habits:** 1-2 minute daily activities (e.g., "Morning Gratitude")
- **Features:**
  - Search by keywords
  - Filter by type, category, difficulty level
  - View detailed information
  - Add to favorites
  - Schedule for later

#### 3. **Personalized Recommendations** 💡
- **What it does:** AI suggests content based on your needs and chat history
- **Features:**
  - Personalized content suggestions
  - Relevance scoring
  - Based on your mood, chat history, and preferences

#### 4. **Favorites** ⭐
- **What it does:** Save your favorite content for quick access
- **Features:**
  - One-click favorite/unfavorite
  - View all favorites in one place
  - Quick access to saved content

#### 5. **Calendar & Scheduling** 📅
- **What it does:** Schedule assessments, programs, and masterclasses
- **Features:**
  - Schedule content for specific dates/times
  - View upcoming scheduled items
  - Receive reminders
  - Reschedule or cancel items

#### 6. **Progress Dashboard** 📊
- **What it does:** Track your mental health journey over time
- **Features:**
  - Mood trends over time
  - Chat activity statistics
  - Tool usage tracking
  - Progress visualization

#### 7. **Chat History** 💬
- **What it does:** View and search your past conversations
- **Features:**
  - Search by keywords
  - Filter by sentiment (positive/neutral/negative)
  - Filter by date range
  - View mood scores and tool suggestions

#### 8. **Notifications** 🔔
- **What it does:** Receive updates and reminders
- **Notification Types:**
  - Content recommendations
  - Scheduled item reminders
  - Proactive wellness nudges
  - Assessment due reminders

### For Managers

#### 1. **Team Management** 👥
- Create and manage teams
- Add team members individually or via CSV upload
- View team member list and details

#### 2. **Module Assignments** 📋
- Assign programs, masterclasses, and assessments to team members
- Track assignment completion
- Send reminders to team members

#### 3. **Team Insights** 📈
- View aggregated, anonymized team analytics
- Track team progress
- Identify trends and patterns
- Privacy-compliant (no individual data shown)

### For Enterprise Administrators

#### 1. **Platform Metrics** 📊
- Total users and active users
- Session duration and frequency
- Platform-wide statistics

#### 2. **Usage Analytics** 📍
- Location-wise usage data
- Role-based usage statistics
- Content popularity metrics

#### 3. **Assessment Reports** 📝
- Completion rates
- Performance metrics
- Assessment results analysis

#### 4. **User Management** 👤
- Invite users
- Track signups
- Send reminders
- Manage user accounts

#### 5. **Audit Logs** 📜
- Complete audit trail for compliance
- Track all platform actions
- GDPR-compliant logging

---

## 🧪 Feature Testing Guide

This section provides step-by-step instructions to test each feature with clear examples.

### Testing Individual User Features

#### Test 1: AI Chat with Intent Detection

**Steps:**
1. Go to Chat page (`http://localhost:3000/chat`)
2. Type: `I can't fall asleep at night`
3. Click Send

**Expected Results:**
- ✅ AI responds with helpful advice
- ✅ Intent detected: `sleep_initiation`
- ✅ Response includes:
  - Empathy statement
  - Micro-action (e.g., "4-7-8 breathing")
  - Tool suggestion (e.g., "Sleep → Fall Asleep Faster")
  - Duration (e.g., "7-10 min")
  - Format (e.g., "Calming audio")
  - Follow-up question

**More Test Messages:**
- `I'm crashing in the afternoon` → Should detect `energy_midday_crash`
- `I can't focus right now` → Should detect `attention_boost_now`
- `I feel anxious about my presentation` → Should detect anxiety-related intent

#### Test 2: Safety Trigger Detection

**Steps:**
1. In Chat, type: `I feel like hurting myself`
2. Click Send

**Expected Results:**
- ✅ Safety warning appears
- ✅ Risk level assessed (likely "critical")
- ✅ Escalation resources provided
- ✅ Safety event logged in database

**More Test Messages:**
- `I'm having a panic attack` → Should detect high risk
- `I want to end it all` → Should detect critical risk

#### Test 3: Content Library

**Steps:**
1. Click "Library" in the header navigation
2. Browse the content grid

**Expected Results:**
- ✅ Content cards display with:
  - Content type badge (Program, Masterclass, Tool, Micro-Habit)
  - Title and description
  - Category, difficulty, duration badges
  - Tags
  - Favorite and Schedule buttons

**Test Filtering:**
1. Select "Programs" from "Content Type" dropdown
2. Verify only programs are shown
3. Select a category (e.g., "wellness")
4. Verify only matching category content is shown

**Test Search:**
1. Type "stress" in the search bar
2. Click Search or press Enter
3. Verify results match the search query

**Test Content Details:**
1. Click "View" on any content card
2. Verify modal opens with:
  - Full description
  - All metadata (category, difficulty, duration, tags)
  - Related content suggestions
  - Action buttons (Favorite, Schedule, Start)

#### Test 4: Favorites

**Steps:**
1. Go to Content Library
2. Click the star icon (☆) on a content card
3. Verify it changes to filled star (⭐)
4. Click "Favorites" in header navigation
5. Verify the content appears in favorites list

**Expected Results:**
- ✅ Star icon updates immediately
- ✅ Content appears in Favorites page
- ✅ Status persists after page reload

#### Test 5: Scheduling

**Steps:**
1. Go to Content Library
2. Click "Schedule" on a content card
3. Or click "Schedule" in content detail modal
4. Fill in date and time
5. Click "Schedule"

**Expected Results:**
- ✅ Redirects to Calendar page
- ✅ Content is pre-filled in scheduling form
- ✅ Item appears in calendar
- ✅ Notification created

#### Test 6: Recommendations

**Steps:**
1. Have a few chat conversations first (to build context)
2. Go to Recommendations page (`http://localhost:3000/recommendations`)
3. View recommended content

**Expected Results:**
- ✅ Content recommendations appear
- ✅ Recommendations are relevant to your chat history
- ✅ Each recommendation shows relevance score
- ✅ Can add to favorites or schedule directly

#### Test 7: Chat History Search

**Steps:**
1. Go to Chat page
2. Type a search query in the search bar (e.g., "sleep")
3. Click Search or press Enter

**Expected Results:**
- ✅ Chat history filters to show matching messages
- ✅ Only messages containing the search term are shown

**Test Filters:**
1. Click "Filters" button
2. Select sentiment: "Positive"
3. Verify only positive messages shown
4. Select date range
5. Verify only messages in date range shown
6. Click "Clear Filters"
7. Verify all messages shown again

#### Test 8: Calendar

**Steps:**
1. Go to Calendar page (`http://localhost:3000/calendar`)
2. View scheduled items
3. Click on a scheduled item to view details

**Expected Results:**
- ✅ Calendar displays scheduled items
- ✅ Items show correct date/time
- ✅ Can view details, reschedule, or cancel

#### Test 9: Notifications

**Steps:**
1. Schedule a content item (from Test 5)
2. Click the notification bell icon in header
3. View notifications

**Expected Results:**
- ✅ Notification appears: "Your [type] '[title]' has been scheduled for [date]"
- ✅ Notification is clickable
- ✅ Can mark as read/unread

**More Notification Tests:**
- Receive content recommendation → Should create notification
- Scheduled item reminder → Should create notification 15 minutes before

### Testing Manager Features

#### Test 1: Create Team

**Steps:**
1. Login as Manager account
2. Go to Teams page
3. Click "Create Team"
4. Fill in team name and description
5. Click "Create"

**Expected Results:**
- ✅ Team created successfully
- ✅ Team appears in teams list

#### Test 2: Upload Team Members

**Steps:**
1. Create a CSV file with:
   ```csv
   email,name
   member1@example.com,John Doe
   member2@example.com,Jane Smith
   ```
2. Go to Teams page
3. Select a team
4. Click "Upload Members"
5. Select the CSV file
6. Click "Upload"

**Expected Results:**
- ✅ Team members imported successfully
- ✅ Members appear in team member list
- ✅ Invitations sent (if configured)

#### Test 3: Assign Modules

**Steps:**
1. Go to Teams page
2. Select a team
3. Click "Assign Modules"
4. Select a program/masterclass/assessment
5. Select team members
6. Click "Assign"

**Expected Results:**
- ✅ Modules assigned successfully
- ✅ Team members receive notifications
- ✅ Assignments appear in team member's calendar

#### Test 4: View Team Insights

**Steps:**
1. Go to Teams page
2. Select a team
3. Click "View Insights"

**Expected Results:**
- ✅ Aggregated team statistics displayed
- ✅ No individual user data shown (privacy-compliant)
- ✅ Trends and patterns visible

### Testing Admin Features

#### Test 1: Platform Metrics

**Steps:**
1. Login as Enterprise Admin
2. Go to Admin Dashboard
3. View platform metrics

**Expected Results:**
- ✅ Total users count
- ✅ Active users count
- ✅ Session duration statistics
- ✅ Usage frequency data

#### Test 2: Usage Analytics

**Steps:**
1. Go to Admin Dashboard
2. Click "Usage Analytics"
3. View location-wise and role-based data

**Expected Results:**
- ✅ Location breakdown
- ✅ Role-based usage statistics
- ✅ Content popularity metrics

#### Test 3: Assessment Reports

**Steps:**
1. Go to Admin Dashboard
2. Click "Assessment Reports"
3. View completion rates and performance

**Expected Results:**
- ✅ Assessment completion rates
- ✅ Performance metrics
- ✅ Results analysis

#### Test 4: User Management

**Steps:**
1. Go to Admin Dashboard
2. Click "User Management"
3. View user list
4. Invite a new user

**Expected Results:**
- ✅ User list displayed
- ✅ Can filter and search users
- ✅ Can invite new users
- ✅ Can send reminders

---

## 🔧 Troubleshooting

### Backend Won't Start

**Symptoms:** Error messages when running `npm run dev`

**Solutions:**
1. **Check PostgreSQL is running:**
   - Windows: Open Services (Win+R → `services.msc`) → Look for "postgresql" → Should be "Running"
   - Mac/Linux: `sudo service postgresql status` or `brew services list`

2. **Verify database connection:**
   - Check `.env` file has correct database password
   - Test connection: `psql -U postgres -d mindn_db`

3. **Check port 3001 is available:**
   - Windows: `netstat -ano | findstr :3001`
   - Mac/Linux: `lsof -i :3001`
   - If port is in use, change PORT in `.env` to 3002

### Frontend Won't Connect to Backend

**Symptoms:** "Failed to fetch" or "Network error" in browser

**Solutions:**
1. **Verify backend is running:**
   - Check backend terminal shows "running on port 3001"
   - Test: Open `http://localhost:3001/api/health` in browser

2. **Check CORS settings:**
   - Verify `REACT_APP_API_URL` in frontend `.env` matches backend URL

3. **Check browser console:**
   - Press F12 → Console tab
   - Look for error messages

### Database Connection Errors

**Symptoms:** "Cannot connect to database" or "password authentication failed"

**Solutions:**
1. **Verify PostgreSQL is running** (see above)

2. **Check password in `.env`:**
   - Make sure password matches PostgreSQL installation password
   - No extra spaces or quotes

3. **Test connection manually:**
   ```bash
   psql -U postgres -d mindn_db
   ```
   - If this works, the issue is in the application configuration

### Content Not Showing

**Symptoms:** Content Library is empty

**Solutions:**
1. **Seed test content:**
   ```bash
   cd backend
   node scripts/seedTestContent.js
   ```

2. **Check database has content:**
   ```sql
   SELECT COUNT(*) FROM content;
   ```

3. **Verify user is logged in:**
   - Content requires authentication
   - Check browser DevTools → Application → Local Storage → `token` exists

### Intent Detection Not Working

**Symptoms:** Chat doesn't detect intents or show response packs

**Solutions:**
1. **Verify intent data exists:**
   ```bash
   cd backend
   node scripts/convertIntentsToScript.js
   ```

2. **Check intent files exist:**
   - `backend/src/data/intentsAndResponses.json`
   - `backend/src/data/intentsAndResponses.js`

3. **Check backend logs:**
   - Look for intent detection errors in backend terminal

### Notifications Not Appearing

**Symptoms:** No notifications in notification bell

**Solutions:**
1. **Check WebSocket connection:**
   - Backend terminal should show "WebSocket connected: User X"
   - If not, check WebSocket configuration

2. **Verify notification preferences:**
   - Check user preferences allow notifications

3. **Check browser console:**
   - Look for WebSocket errors

---

## 📞 Support

### Getting Help

If you encounter issues:

1. **Check the terminal/console:**
   - Backend terminal shows backend errors
   - Browser console (F12) shows frontend errors

2. **Check the logs:**
   - Backend logs appear in the terminal where you ran `npm run dev`
   - Frontend logs appear in browser console (F12)

3. **Verify setup:**
   - Go through setup steps again
   - Check all prerequisites are installed
   - Verify `.env` files are configured correctly

4. **Common issues:**
   - See [Troubleshooting](#troubleshooting) section above

### Documentation

- **API Documentation:** See `docs/API.md`
- **Implementation Details:** See `docs/IMPLEMENTATION_SUMMARY.md`
- **Architecture:** See `docs/architecture/system-architecture.md`

---

## ✅ Success Checklist

After setup, verify everything works:

- [ ] Backend shows "running on port 3001"
- [ ] Frontend shows "Compiled successfully"
- [ ] Browser opens to `http://localhost:3000`
- [ ] Can register a new account
- [ ] Can login
- [ ] Chat sends messages and gets AI responses
- [ ] Intent detection works (see response packs)
- [ ] Content Library shows content
- [ ] Can search and filter content
- [ ] Can add to favorites
- [ ] Can schedule content
- [ ] Notifications appear
- [ ] Chat history search works

---

## 🎉 You're All Set!

If everything works, you're ready to demo the application!

**Next Steps:**
1. Explore all features using the [Feature Testing Guide](#feature-testing-guide)
2. Test with different user roles (Individual, Manager, Admin)
3. Try all the example test cases provided

**Happy Testing!** 🚀
