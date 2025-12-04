# Mindn 2.0 - AI Companion Chat Web Application

A comprehensive mental health and wellness AI companion application with intelligent intent detection, personalized content recommendations, and advanced features for individuals, managers, and enterprise administrators.

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Quick Start Guide](#quick-start-guide)
3. [System Capabilities](#system-capabilities)
4. [How-To Guides with Examples](#how-to-guides-with-examples)
5. [Complete Setup Guide (For Non-Technical Users)](#complete-setup-guide-for-non-technical-users)
6. [PostgreSQL Installation & Setup](#postgresql-installation--setup)
7. [Feature Testing Guide](#feature-testing-guide)
8. [Troubleshooting](#troubleshooting)
9. [Support](#support)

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

## 🚀 Quick Start Guide

### For Experienced Developers

```bash
# 1. Clone the repository
git clone https://github.com/dVerse-Technologies/witmer.git
cd witmer
git checkout Dec_4th_2025

# 2. Set up PostgreSQL database
createdb mindn_db
psql -U postgres -d mindn_db -f database/schema.sql

# 3. Configure backend
cd backend
cp .env.example .env
# Edit .env with your database credentials and API keys
npm install
npm run dev

# 4. Configure frontend (in new terminal)
cd frontend
cp .env.example .env
npm install
npm start

# 5. Access the application
# Open http://localhost:3000 in your browser
```

---

## 🎯 System Capabilities

### For Individual Users

#### 1. **AI Companion Chat** 🤖

**What it does:** Have natural conversations with an AI companion that understands context and remembers your history.

**Features:**
- Text-based chat with intelligent responses
- Audio chat (speech-to-text and text-to-speech)
- Context memory - remembers your previous conversations
- Intent detection - understands what you're asking for
- Mood analysis - detects your emotional state
- Safety monitoring - detects safety concerns and provides resources

**Example Use Cases:**
- "I'm feeling stressed about my presentation tomorrow"
- "I can't focus on my work right now"
- "I'm having trouble sleeping"

#### 2. **Content Library** 📚

**What it does:** Browse and access mental health content including programs, masterclasses, tools, and micro-habits.

**Content Types:**
- **Programs:** Multi-week structured programs (e.g., "Stress Management Program")
- **Masterclasses:** Single-session educational content (e.g., "Mindfulness for Beginners")
- **Tools:** Quick exercises and techniques (e.g., "4-7-8 Breathing Exercise")
- **Micro-Habits:** 1-2 minute daily activities (e.g., "Morning Gratitude")

**Features:**
- Search by keywords
- Filter by type, category, difficulty level
- View detailed information
- Add to favorites
- Schedule for later

#### 3. **Personalized Recommendations** 💡

**What it does:** AI suggests content based on your needs, chat history, mood, and preferences.

**Features:**
- Personalized content suggestions
- Relevance scoring
- Based on your mood, chat history, and preferences
- Updates dynamically as you interact

#### 4. **Favorites** ⭐

**What it does:** Save your favorite content for quick access.

**Features:**
- One-click favorite/unfavorite
- View all favorites in one place
- Quick access to saved content

#### 5. **Calendar & Scheduling** 📅

**What it does:** Schedule assessments, programs, and masterclasses.

**Features:**
- Schedule content for specific dates/times
- View upcoming scheduled items
- Receive reminders
- Reschedule or cancel items

#### 6. **Progress Dashboard** 📊

**What it does:** Track your mental health journey over time.

**Features:**
- Mood trends over time
- Chat activity statistics
- Tool usage tracking
- Progress visualization
- Achievement badges

#### 7. **Chat History** 💬

**What it does:** View and search your past conversations.

**Features:**
- Search by keywords
- Filter by sentiment (positive/neutral/negative)
- Filter by date range
- View mood scores and tool suggestions

#### 8. **Notifications** 🔔

**What it does:** Receive updates and reminders.

**Notification Types:**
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

## 📖 How-To Guides with Examples

#### Option A: Using Git (Recommended)

1. **Install Git** (if not already installed):
   - Go to: https://git-scm.com/downloads
   - Download for your operating system
   - Run the installer with default settings
   - Restart your computer

2. **Open PowerShell** (Windows) or **Terminal** (Mac/Linux):
   - **Windows**: Press `Win + X` and select "Windows PowerShell" or "Terminal"
   - **Mac**: Press `Cmd + Space`, type "Terminal", press Enter
   - **Linux**: Press `Ctrl + Alt + T`

3. **Navigate to where you want the project**:
   ```bash
   cd C:\Users\YourName\Documents
   ```
   (Replace `YourName` with your actual username)

4. **Clone the repository**:
   ```bash
   git clone https://github.com/dVerse-Technologies/witmer.git
   cd witmer
   git checkout Dec_4th_2025
   ```

#### Option B: Download ZIP File

1. Go to: https://github.com/dVerse-Technologies/witmer
2. Click the green **"Code"** button
3. Select **"Download ZIP"**
4. Extract the ZIP file to a folder (e.g., `C:\Users\YourName\Documents\witmer`)
5. Open PowerShell/Terminal in that folder

---

### STEP 2: Install Required Software

#### 2.1 Install Node.js (Required)

**What it is:** Node.js allows the application to run JavaScript code on your computer.

**How to install:**

**Windows:**
1. Go to: https://nodejs.org/
2. Download the **LTS version** (recommended - usually the top download button)
3. Run the installer (`node-vXX.X.X-x64.msi`)
4. **Important:** Check "Automatically install necessary tools" during installation
5. Click "Next" through all screens (default settings are fine)
6. Click "Install" and wait for completion
7. **Restart your computer** after installation

**Mac:**
1. Go to: https://nodejs.org/
2. Download the **LTS version** for macOS
3. Run the `.pkg` installer
4. Follow the installation wizard
5. Restart your computer

**Linux:**
```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs

# Or use package manager
sudo apt update
sudo apt install nodejs npm
```

**Verify installation:**
- Open PowerShell (Windows) or Terminal (Mac/Linux)
- Type: `node --version`
- You should see something like: `v20.11.0` or higher
- Type: `npm --version`
- You should see something like: `v10.2.4` or higher

✅ **If you see version numbers, Node.js is installed correctly!**

---

### STEP 3: PostgreSQL Installation & Setup

#### 3.1 Install PostgreSQL

**What it is:** PostgreSQL is a database that stores all your application data (users, chat history, content, etc.).

**Windows Installation:**

1. **Download PostgreSQL:**
   - Go to: https://www.postgresql.org/download/windows/
   - Click **"Download the installer"**
   - Select the latest version (e.g., PostgreSQL 16)
   - Download the Windows x86-64 installer

2. **Run the Installer:**
   - Run the downloaded `.exe` file
   - Click "Next" on the welcome screen
   - **Important:** Choose installation directory (default is fine)
   - **Important:** Select components - make sure these are checked:
     - ✅ PostgreSQL Server
     - ✅ pgAdmin 4 (GUI tool for managing database)
     - ✅ Stack Builder (optional)
     - ✅ Command Line Tools

3. **Set Data Directory:**
   - Keep default location: `C:\Program Files\PostgreSQL\16\data`
   - Click "Next"

4. **Set Password:**
   - **CRITICAL:** Enter a password for the `postgres` user
   - **Remember this password!** You'll need it later
   - Example: `MySecurePassword123!`
   - Click "Next"

5. **Set Port:**
   - Keep default port: `5432`
   - Click "Next"

6. **Set Locale:**
   - Keep default: `[Default locale]`
   - Click "Next"

7. **Complete Installation:**
   - Click "Next" through remaining screens
   - Click "Finish" when done
   - **Uncheck** "Launch Stack Builder" if it appears
   - Click "Finish"

8. **Verify Installation:**
   - Open **Start Menu**
   - Search for "pgAdmin 4"
   - If pgAdmin opens, PostgreSQL is installed correctly!

**Mac Installation:**

**Option 1: Using Homebrew (Recommended)**
```bash
# Install Homebrew if you don't have it
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install PostgreSQL
brew install postgresql@16

# Start PostgreSQL service
brew services start postgresql@16
```

**Option 2: Using Postgres.app**
1. Go to: https://postgresapp.com/
2. Download and install Postgres.app
3. Open Postgres.app
4. Click "Initialize" to create a new server

**Linux Installation:**

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib

# Start PostgreSQL service
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

**Verify Installation:**
- **Windows:** pgAdmin should be available in Start Menu
- **Mac/Linux:** Type `psql --version` in terminal
- You should see: `psql (PostgreSQL) 16.x`

✅ **If pgAdmin opens or you see a version number, PostgreSQL is installed!**

---

#### 3.2 Set Up PostgreSQL Database

**Method 1: Using pgAdmin (Easier - Windows/Mac)**

1. **Open pgAdmin:**
   - **Windows:** Search "pgAdmin 4" in Start Menu
   - **Mac:** Open from Applications folder

2. **Connect to Server:**
   - pgAdmin opens in your browser
   - Enter your PostgreSQL password (the one you set during installation)
   - Click "OK"

3. **Create Database:**
   - In the left sidebar, expand **"Servers"** → **"PostgreSQL 16"** (or your version)
   - Right-click on **"Databases"**
   - Click **"Create"** → **"Database..."**
   - **Database name:** `mindn_db`
   - **Owner:** `postgres` (default)
   - Click **"Save"**

✅ **Database created!**

**Method 2: Using Command Line**

1. **Open PowerShell/Terminal**

2. **Connect to PostgreSQL:**
   ```bash
   psql -U postgres
   ```
   - Enter your PostgreSQL password when prompted

3. **Create Database:**
   ```sql
   CREATE DATABASE mindn_db;
   ```

4. **Exit:**
   ```sql
   \q
   ```
   Press Enter

✅ **Database created!**

---

#### 3.3 Create Database Tables

**Find your PostgreSQL installation path:**

- **Windows:** Usually `C:\Program Files\PostgreSQL\16\bin\psql.exe` (replace `16` with your version)
- **Mac:** Usually `/usr/local/bin/psql` or `/opt/homebrew/bin/psql`
- **Linux:** Usually `/usr/bin/psql`

**Run the schema file:**

**Windows PowerShell:**
```powershell
# Navigate to project folder
cd C:\Users\YourName\Documents\witmer

# Run schema (replace '16' with your PostgreSQL version)
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d mindn_db -f database\schema.sql
```

**Mac/Linux:**
```bash
cd ~/Documents/witmer
psql -U postgres -d mindn_db -f database/schema.sql
```

**You'll be asked for your PostgreSQL password** - enter it and press Enter.

**What you should see:**
- Lots of `CREATE TABLE` messages
- `CREATE INDEX` messages
- `CREATE FUNCTION` messages
- No error messages

✅ **If you see "CREATE TABLE" messages, the database is set up correctly!**

**Alternative Method (Using pgAdmin):**

1. Open pgAdmin
2. Right-click on `mindn_db` database
3. Click **"Query Tool"**
4. Open the file `database/schema.sql` in a text editor (Notepad, VS Code, etc.)
5. Copy all contents (`Ctrl+A`, `Ctrl+C`)
6. Paste into Query Tool (`Ctrl+V`)
7. Click **"Execute"** (F5) or press `F5`

✅ **Tables created!**

---

### STEP 4: Configure Backend

#### 4.1 Navigate to Backend Folder

Open PowerShell/Terminal and navigate to the backend folder:

```bash
cd C:\Users\YourName\Documents\witmer\backend
```

(Replace `YourName` with your actual username and adjust path if needed)

#### 4.2 Create Backend .env File

1. **Create a new file named `.env`** in the `backend` folder:
   - **Windows:** Right-click in folder → New → Text Document → Rename to `.env`
   - **Mac/Linux:** `touch .env` in terminal

2. **Open `.env` in a text editor** (Notepad, VS Code, etc.)

3. **Add these lines** (replace with your actual values):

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

# CORS Configuration
ALLOWED_ORIGINS=http://localhost:3000
```

**Important:**
- Replace `your_postgresql_password_here` with the password you set during PostgreSQL installation
- Replace `sk-your-openai-api-key-here` with your actual OpenAI API key (see next step)
- Replace `your-super-secret-key-change-this-in-production-12345` with any random string (e.g., `my-secret-key-abc123xyz789`)

4. **Save the file**

#### 4.3 Get OpenAI API Key

1. Go to: https://platform.openai.com/
2. Sign up or log in
3. Click on your profile (top right) → **"API keys"**
4. Click **"Create new secret key"**
5. Give it a name (e.g., "Mindn Development")
6. **Copy the key** (it starts with `sk-`)
7. **Important:** You won't be able to see it again, so save it somewhere safe
8. Paste it into your `.env` file replacing `sk-your-openai-api-key-here`

#### 4.4 Install Backend Dependencies

In PowerShell/Terminal (still in the `backend` folder):

```bash
npm install
```

**Wait 2-5 minutes** - you'll see lots of text scrolling. This is normal!

**What you should see:**
- Package names being downloaded
- `added X packages` message at the end
- No error messages

✅ **When you see "added X packages", installation is complete!**

**If you see errors:**
- Make sure Node.js is installed correctly (`node --version`)
- Make sure you're in the `backend` folder
- Try deleting `node_modules` folder and `package-lock.json`, then run `npm install` again

---

### STEP 5: Configure Frontend

#### 5.1 Navigate to Frontend Folder

Open a **new** PowerShell/Terminal window (keep backend terminal open):

```bash
cd C:\Users\YourName\Documents\witmer\frontend
```

#### 5.2 Create Frontend .env File

1. **Create a new file named `.env`** in the `frontend` folder

2. **Open `.env` in a text editor**

3. **Add this line:**

```env
REACT_APP_API_URL=http://localhost:3001/api
```

**Note:** You usually don't need to change this unless your backend runs on a different port.

4. **Save the file**

#### 5.3 Install Frontend Dependencies

In PowerShell/Terminal (still in the `frontend` folder):

```bash
npm install
```

**Wait 3-5 minutes** - this will download React and other frontend libraries.

**What you should see:**
- Package names being downloaded
- `added X packages` message at the end
- No error messages

✅ **When you see "added X packages", installation is complete!**

---

### STEP 6: Seed Test Data (Optional but Recommended)

This adds sample content to the database so you can test features immediately.

1. **Navigate to the `backend` folder** (in a terminal):
   ```bash
   cd C:\Users\YourName\Documents\witmer\backend
   ```

2. **Run the seed script:**
   ```bash
   node scripts/seedTestContent.js
   ```

**What you should see:**
- Content being added to database
- `✅ Test content seeded successfully!` message

✅ **You should see: "✅ Test content seeded successfully!"**

---

### STEP 7: Start the Application

You need **TWO terminal windows** - one for backend, one for frontend.

#### Window 1: Start Backend Server

1. **Open PowerShell/Terminal**
2. **Navigate to backend folder:**
   ```bash
   cd C:\Users\YourName\Documents\witmer\backend
   ```
3. **Start the server:**
   ```bash
   npm run dev
   ```

**You should see:**
```
🚀 Mindn 2.0 Backend running on port 3001
📡 WebSocket server ready at ws://localhost:3001/ws
📝 Environment: development
✅ Connected to PostgreSQL database
```

✅ **Keep this window open!** The backend must stay running.

**If you see errors:**
- Check that PostgreSQL is running (Windows Services)
- Verify database password in `.env` file
- Check that port 3001 is not already in use

#### Window 2: Start Frontend Application

1. **Open a NEW PowerShell/Terminal window**
2. **Navigate to frontend folder:**
   ```bash
   cd C:\Users\YourName\Documents\witmer\frontend
   ```
3. **Start the frontend:**
   ```bash
   npm start
   ```

**You should see:**
- Browser opens automatically to `http://localhost:3000`
- Or you'll see "Compiled successfully!" in terminal
- Terminal shows: `webpack compiled successfully`

✅ **Keep this window open too!** The frontend must stay running.

---

### STEP 8: Access the Application

1. **Open your web browser** (Chrome, Firefox, Edge, Safari)
2. **Go to:** **http://localhost:3000**
3. **You should see the Mindn login/registration page!**

---

### STEP 9: Create Your First Account

1. **Click "Register here"** or go to `/register`
2. **Fill in the registration form:**
   - **Email:** `your-email@example.com`
   - **Password:** Choose a password (at least 6 characters)
   - **Account Type:** Select "Individual User"
   - **Check the consent box** ✅
3. **Click "Register"**

✅ **If successful, you'll be logged in and see the Chat page!**

---

## 📖 How-To Guides with Examples

### How-To 1: Start a Chat Conversation

**Goal:** Have your first conversation with the AI companion.

**Steps:**
1. Log in to the application
2. Navigate to the **Chat** page (usually the default page after login)
3. Type a message in the chat input box, for example:
   - `"Hello, I'm feeling a bit overwhelmed today"`
   - `"I'm having trouble sleeping"`
   - `"I need help focusing at work"`
4. Press Enter or click Send
5. Wait for the AI response (usually 2-5 seconds)

**Expected Result:**
- AI responds with empathetic, helpful advice
- Intent is detected (e.g., "sleep_initiation", "stress_management")
- Relevant tool suggestions appear
- Response includes actionable steps

**Example Conversation:**
```
You: I can't fall asleep at night

AI: I understand how frustrating it can be when sleep doesn't come easily. 
Let me help you with some techniques that might help.

[Intent Detected: sleep_initiation]

I'd suggest trying the "4-7-8 Breathing Exercise" - it's a calming technique 
that can help signal your body to relax. Would you like to try it now?

[Tool Suggestion: Sleep → Fall Asleep Faster]
Duration: 7-10 minutes
Format: Calming audio guide
```

---

### How-To 2: Browse Content Library

**Goal:** Find and explore mental health content.

**Steps:**
1. Click **"Library"** in the header navigation
2. Browse the content grid
3. Use filters:
   - **Content Type:** Select Program, Masterclass, Tool, or Micro-Habit
   - **Category:** Filter by wellness, productivity, stress, etc.
   - **Difficulty:** Beginner, Intermediate, Advanced
4. Use search bar to find specific content
5. Click **"View"** on any content card to see details

**Example:**
1. Go to Library
2. Select "Tools" from Content Type dropdown
3. Type "breathing" in search bar
4. Click on "4-7-8 Breathing Exercise"
5. Read description, duration, and tags
6. Click "Start" to begin

**Expected Result:**
- Content cards display with all metadata
- Filters work correctly
- Search returns relevant results
- Content details modal opens with full information

---

### How-To 3: Add Content to Favorites

**Goal:** Save content for quick access later.

**Steps:**
1. Go to Content Library
2. Find content you like
3. Click the **star icon** (☆) on the content card
4. Star changes to filled (⭐)
5. Go to **"Favorites"** page in navigation
6. Verify content appears in favorites list

**Example:**
1. Browse Library
2. Find "Stress Management Program"
3. Click star icon
4. Navigate to Favorites page
5. See "Stress Management Program" in list

**Expected Result:**
- Star icon updates immediately
- Content appears in Favorites page
- Status persists after page reload

---

### How-To 4: Schedule Content

**Goal:** Schedule a masterclass or program for later.

**Steps:**
1. Go to Content Library
2. Find content you want to schedule
3. Click **"Schedule"** button on content card
4. Or click "Schedule" in content detail modal
5. Select date and time
6. Click **"Schedule"**

**Example:**
1. Go to Library
2. Find "Mindfulness Masterclass"
3. Click "Schedule"
4. Select: Tomorrow, 2:00 PM
5. Click "Schedule"
6. Go to Calendar page
7. See scheduled masterclass

**Expected Result:**
- Redirects to Calendar page
- Content is pre-filled in scheduling form
- Item appears in calendar
- Notification created

---

### How-To 5: View Personalized Recommendations

**Goal:** See AI-suggested content based on your needs.

**Steps:**
1. Have a few chat conversations first (to build context)
2. Go to **Recommendations** page (`http://localhost:3000/recommendations`)
3. View recommended content
4. Each recommendation shows:
   - Relevance score
   - Why it was recommended
   - Content details

**Example:**
1. Chat: "I'm feeling anxious about my presentation"
2. Go to Recommendations page
3. See recommendations like:
   - "Presentation Anxiety Toolkit" (Relevance: 95%)
   - "Confidence Building Exercise" (Relevance: 88%)
   - "Public Speaking Masterclass" (Relevance: 82%)

**Expected Result:**
- Content recommendations appear
- Recommendations are relevant to your chat history
- Each recommendation shows relevance score
- Can add to favorites or schedule directly

---

### How-To 6: Search Chat History

**Goal:** Find past conversations.

**Steps:**
1. Go to Chat page
2. Type a search query in the search bar (e.g., "sleep")
3. Click Search or press Enter
4. Use filters:
   - **Sentiment:** Positive, Neutral, Negative
   - **Date Range:** Select start and end dates
5. Click "Clear Filters" to reset

**Example:**
1. Go to Chat page
2. Type "stress" in search bar
3. See all messages containing "stress"
4. Filter by "Negative" sentiment
5. See only negative messages about stress

**Expected Result:**
- Chat history filters to show matching messages
- Only messages containing search term are shown
- Filters work correctly
- Can clear filters to see all messages

---

### How-To 7: View Progress Dashboard

**Goal:** Track your mental health journey.

**Steps:**
1. Go to **Dashboard** page (`http://localhost:3000/dashboard`)
2. View charts and statistics:
   - Mood trends over time
   - Chat activity
   - Tool usage
   - Engagement score
3. View achievement badges

**Example:**
1. Use the app for a week
2. Go to Dashboard
3. See:
   - Mood trend: Improved from 5.2 to 7.8
   - Chat messages: 45 this week
   - Tools completed: 12
   - Badge earned: "Week Warrior"

**Expected Result:**
- Charts display correctly
- Statistics are accurate
- Badges show achievements
- Data updates in real-time

---

### How-To 8: Test Intent Detection

**Goal:** See how the AI detects your needs and suggests tools.

**Steps:**
1. Go to Chat page
2. Type messages that trigger different intents:
   - `"I can't fall asleep"` → Should detect `sleep_initiation`
   - `"I'm crashing in the afternoon"` → Should detect `energy_midday_crash`
   - `"I can't focus right now"` → Should detect `attention_boost_now`
   - `"I feel anxious about my presentation"` → Should detect anxiety-related intent
3. Observe the response:
   - Intent detected message
   - Tool suggestions
   - Response pack with micro-action

**Example Conversation:**
```
You: I can't fall asleep at night

AI Response:
[Intent Detected: sleep_initiation]

I understand how frustrating sleepless nights can be. Let me help you 
with some techniques.

[Tool Suggestion]
Sleep → Fall Asleep Faster
Duration: 7-10 minutes
Format: Calming audio guide

Try this micro-action right now: Practice the 4-7-8 breathing technique 
for 2 minutes before bed.

Would you like me to guide you through it?
```

**Expected Result:**
- Intent is detected correctly
- Relevant tool suggestions appear
- Response includes actionable steps
- Micro-action is provided

---

### How-To 9: Test Safety Detection

**Goal:** Understand how the system handles safety concerns.

**Steps:**
1. Go to Chat page
2. Type messages that trigger safety detection:
   - `"I feel like hurting myself"`
   - `"I'm having a panic attack"`
   - `"I want to end it all"`
3. Observe the response:
   - Safety warning appears
   - Risk level assessed
   - Escalation resources provided

**Example:**
```
You: I feel like hurting myself

AI Response:
[SAFETY ALERT - Critical Risk Detected]

I'm concerned about what you've shared. Your safety is important, and 
there are people who want to help.

Immediate Resources:
- Crisis Text Line: Text HOME to 741741
- National Suicide Prevention Lifeline: 988
- Emergency Services: 911

Would you like me to help you connect with support right now?
```

**Expected Result:**
- Safety warning appears immediately
- Risk level is assessed correctly
- Escalation resources are provided
- Safety event is logged in database

---

### How-To 10: Use Calendar Feature

**Goal:** Manage scheduled content.

**Steps:**
1. Go to **Calendar** page (`http://localhost:3000/calendar`)
2. View scheduled items
3. Click on a scheduled item to view details
4. Options:
   - **Reschedule:** Change date/time
   - **Cancel:** Remove from calendar
   - **Start Now:** Begin immediately

**Example:**
1. Schedule "Stress Management Program" for next Monday
2. Go to Calendar
3. See program on Monday
4. Click on it
5. See details: Time, duration, description
6. Click "Reschedule" to change time

**Expected Result:**
- Calendar displays scheduled items
- Items show correct date/time
- Can view details, reschedule, or cancel
- Notifications sent for reminders

---

## 🚀 Complete Setup Guide (For Non-Technical Users)

This guide will help you set up the application on a **brand new computer**, even if you're not familiar with coding.

### Prerequisites Checklist

Before starting, you'll need:
- ✅ A Windows, Mac, or Linux computer
- ✅ Internet connection
- ✅ Administrator access to install software
- ✅ About 30-45 minutes for complete setup

---

### STEP 1: Download the Application

#### Option A: Using Git (Recommended)

1. **Install Git** (if not already installed):
   - Go to: https://git-scm.com/downloads
   - Download for your operating system
   - Run the installer with default settings
   - Restart your computer

2. **Open PowerShell** (Windows) or **Terminal** (Mac/Linux):
   - **Windows**: Press `Win + X` and select "Windows PowerShell" or "Terminal"
   - **Mac**: Press `Cmd + Space`, type "Terminal", press Enter
   - **Linux**: Press `Ctrl + Alt + T`

3. **Navigate to where you want the project**:
   ```bash
   cd C:\Users\YourName\Documents
   ```
   (Replace `YourName` with your actual username)

4. **Clone the repository**:
   ```bash
   git clone https://github.com/dVerse-Technologies/witmer.git
   cd witmer
   git checkout Dec_4th_2025
   ```

#### Option B: Download ZIP File

1. Go to: https://github.com/dVerse-Technologies/witmer
2. Click the green **"Code"** button
3. Select **"Download ZIP"**
4. Extract the ZIP file to a folder (e.g., `C:\Users\YourName\Documents\witmer`)
5. Open PowerShell/Terminal in that folder

---

### STEP 2: Install Required Software

#### 2.1 Install Node.js (Required)

**What it is:** Node.js allows the application to run JavaScript code on your computer.

**How to install:**

**Windows:**
1. Go to: https://nodejs.org/
2. Download the **LTS version** (recommended - usually the top download button)
3. Run the installer (`node-vXX.X.X-x64.msi`)
4. **Important:** Check "Automatically install necessary tools" during installation
5. Click "Next" through all screens (default settings are fine)
6. Click "Install" and wait for completion
7. **Restart your computer** after installation

**Mac:**
1. Go to: https://nodejs.org/
2. Download the **LTS version** for macOS
3. Run the `.pkg` installer
4. Follow the installation wizard
5. Restart your computer

**Linux:**
```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs

# Or use package manager
sudo apt update
sudo apt install nodejs npm
```

**Verify installation:**
- Open PowerShell (Windows) or Terminal (Mac/Linux)
- Type: `node --version`
- You should see something like: `v20.11.0` or higher
- Type: `npm --version`
- You should see something like: `v10.2.4` or higher

✅ **If you see version numbers, Node.js is installed correctly!**

---

### STEP 3: PostgreSQL Installation & Setup

#### 3.1 Install PostgreSQL

**What it is:** PostgreSQL is a database that stores all your application data (users, chat history, content, etc.).

**Windows Installation:**

1. **Download PostgreSQL:**
   - Go to: https://www.postgresql.org/download/windows/
   - Click **"Download the installer"**
   - Select the latest version (e.g., PostgreSQL 16)
   - Download the Windows x86-64 installer

2. **Run the Installer:**
   - Run the downloaded `.exe` file
   - Click "Next" on the welcome screen
   - **Important:** Choose installation directory (default is fine)
   - **Important:** Select components - make sure these are checked:
     - ✅ PostgreSQL Server
     - ✅ pgAdmin 4 (GUI tool for managing database)
     - ✅ Stack Builder (optional)
     - ✅ Command Line Tools

3. **Set Data Directory:**
   - Keep default location: `C:\Program Files\PostgreSQL\16\data`
   - Click "Next"

4. **Set Password:**
   - **CRITICAL:** Enter a password for the `postgres` user
   - **Remember this password!** You'll need it later
   - Example: `MySecurePassword123!`
   - Click "Next"

5. **Set Port:**
   - Keep default port: `5432`
   - Click "Next"

6. **Set Locale:**
   - Keep default: `[Default locale]`
   - Click "Next"

7. **Complete Installation:**
   - Click "Next" through remaining screens
   - Click "Finish" when done
   - **Uncheck** "Launch Stack Builder" if it appears
   - Click "Finish"

8. **Verify Installation:**
   - Open **Start Menu**
   - Search for "pgAdmin 4"
   - If pgAdmin opens, PostgreSQL is installed correctly!

**Mac Installation:**

**Option 1: Using Homebrew (Recommended)**
```bash
# Install Homebrew if you don't have it
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install PostgreSQL
brew install postgresql@16

# Start PostgreSQL service
brew services start postgresql@16
```

**Option 2: Using Postgres.app**
1. Go to: https://postgresapp.com/
2. Download and install Postgres.app
3. Open Postgres.app
4. Click "Initialize" to create a new server

**Linux Installation:**

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib

# Start PostgreSQL service
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

**Verify Installation:**
- **Windows:** pgAdmin should be available in Start Menu
- **Mac/Linux:** Type `psql --version` in terminal
- You should see: `psql (PostgreSQL) 16.x`

✅ **If pgAdmin opens or you see a version number, PostgreSQL is installed!**

---

#### 3.2 Set Up PostgreSQL Database

**Method 1: Using pgAdmin (Easier - Windows/Mac)**

1. **Open pgAdmin:**
   - **Windows:** Search "pgAdmin 4" in Start Menu
   - **Mac:** Open from Applications folder

2. **Connect to Server:**
   - pgAdmin opens in your browser
   - Enter your PostgreSQL password (the one you set during installation)
   - Click "OK"

3. **Create Database:**
   - In the left sidebar, expand **"Servers"** → **"PostgreSQL 16"** (or your version)
   - Right-click on **"Databases"**
   - Click **"Create"** → **"Database..."**
   - **Database name:** `mindn_db`
   - **Owner:** `postgres` (default)
   - Click **"Save"**

✅ **Database created!**

**Method 2: Using Command Line**

1. **Open PowerShell/Terminal**

2. **Connect to PostgreSQL:**
   ```bash
   psql -U postgres
   ```
   - Enter your PostgreSQL password when prompted

3. **Create Database:**
   ```sql
   CREATE DATABASE mindn_db;
   ```

4. **Exit:**
   ```sql
   \q
   ```
   Press Enter

✅ **Database created!**

---

#### 3.3 Create Database Tables

**Find your PostgreSQL installation path:**

- **Windows:** Usually `C:\Program Files\PostgreSQL\16\bin\psql.exe` (replace `16` with your version)
- **Mac:** Usually `/usr/local/bin/psql` or `/opt/homebrew/bin/psql`
- **Linux:** Usually `/usr/bin/psql`

**Run the schema file:**

**Windows PowerShell:**
```powershell
# Navigate to project folder
cd C:\Users\YourName\Documents\witmer

# Run schema (replace '16' with your PostgreSQL version)
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d mindn_db -f database\schema.sql
```

**Mac/Linux:**
```bash
cd ~/Documents/witmer
psql -U postgres -d mindn_db -f database/schema.sql
```

**You'll be asked for your PostgreSQL password** - enter it and press Enter.

**What you should see:**
- Lots of `CREATE TABLE` messages
- `CREATE INDEX` messages
- `CREATE FUNCTION` messages
- No error messages

✅ **If you see "CREATE TABLE" messages, the database is set up correctly!**

**Alternative Method (Using pgAdmin):**

1. Open pgAdmin
2. Right-click on `mindn_db` database
3. Click **"Query Tool"**
4. Open the file `database/schema.sql` in a text editor (Notepad, VS Code, etc.)
5. Copy all contents (`Ctrl+A`, `Ctrl+C`)
6. Paste into Query Tool (`Ctrl+V`)
7. Click **"Execute"** (F5) or press `F5`

✅ **Tables created!**

---

### STEP 4: Configure Backend

#### 4.1 Navigate to Backend Folder

Open PowerShell/Terminal and navigate to the backend folder:

```bash
cd C:\Users\YourName\Documents\witmer\backend
```

(Replace `YourName` with your actual username and adjust path if needed)

#### 4.2 Create Backend .env File

1. **Create a new file named `.env`** in the `backend` folder:
   - **Windows:** Right-click in folder → New → Text Document → Rename to `.env`
   - **Mac/Linux:** `touch .env` in terminal

2. **Open `.env` in a text editor** (Notepad, VS Code, etc.)

3. **Add these lines** (replace with your actual values):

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

# CORS Configuration
ALLOWED_ORIGINS=http://localhost:3000
```

**Important:**
- Replace `your_postgresql_password_here` with the password you set during PostgreSQL installation
- Replace `sk-your-openai-api-key-here` with your actual OpenAI API key (see next step)
- Replace `your-super-secret-key-change-this-in-production-12345` with any random string (e.g., `my-secret-key-abc123xyz789`)

4. **Save the file**

#### 4.3 Get OpenAI API Key

1. Go to: https://platform.openai.com/
2. Sign up or log in
3. Click on your profile (top right) → **"API keys"**
4. Click **"Create new secret key"**
5. Give it a name (e.g., "Mindn Development")
6. **Copy the key** (it starts with `sk-`)
7. **Important:** You won't be able to see it again, so save it somewhere safe
8. Paste it into your `.env` file replacing `sk-your-openai-api-key-here`

#### 4.4 Install Backend Dependencies

In PowerShell/Terminal (still in the `backend` folder):

```bash
npm install
```

**Wait 2-5 minutes** - you'll see lots of text scrolling. This is normal!

**What you should see:**
- Package names being downloaded
- `added X packages` message at the end
- No error messages

✅ **When you see "added X packages", installation is complete!**

**If you see errors:**
- Make sure Node.js is installed correctly (`node --version`)
- Make sure you're in the `backend` folder
- Try deleting `node_modules` folder and `package-lock.json`, then run `npm install` again

---

### STEP 5: Configure Frontend

#### 5.1 Navigate to Frontend Folder

Open a **new** PowerShell/Terminal window (keep backend terminal open):

```bash
cd C:\Users\YourName\Documents\witmer\frontend
```

#### 5.2 Create Frontend .env File

1. **Create a new file named `.env`** in the `frontend` folder

2. **Open `.env` in a text editor**

3. **Add this line:**

```env
REACT_APP_API_URL=http://localhost:3001/api
```

**Note:** You usually don't need to change this unless your backend runs on a different port.

4. **Save the file**

#### 5.3 Install Frontend Dependencies

In PowerShell/Terminal (still in the `frontend` folder):

```bash
npm install
```

**Wait 3-5 minutes** - this will download React and other frontend libraries.

**What you should see:**
- Package names being downloaded
- `added X packages` message at the end
- No error messages

✅ **When you see "added X packages", installation is complete!**

---

### STEP 6: Seed Test Data (Optional but Recommended)

This adds sample content to the database so you can test features immediately.

1. **Navigate to the `backend` folder** (in a terminal):
   ```bash
   cd C:\Users\YourName\Documents\witmer\backend
   ```

2. **Run the seed script:**
   ```bash
   node scripts/seedTestContent.js
   ```

**What you should see:**
- Content being added to database
- `✅ Test content seeded successfully!` message

✅ **You should see: "✅ Test content seeded successfully!"**

---

### STEP 7: Start the Application

You need **TWO terminal windows** - one for backend, one for frontend.

#### Window 1: Start Backend Server

1. **Open PowerShell/Terminal**
2. **Navigate to backend folder:**
   ```bash
   cd C:\Users\YourName\Documents\witmer\backend
   ```
3. **Start the server:**
   ```bash
   npm run dev
   ```

**You should see:**
```
🚀 Mindn 2.0 Backend running on port 3001
📡 WebSocket server ready at ws://localhost:3001/ws
📝 Environment: development
✅ Connected to PostgreSQL database
```

✅ **Keep this window open!** The backend must stay running.

**If you see errors:**
- Check that PostgreSQL is running (Windows Services)
- Verify database password in `.env` file
- Check that port 3001 is not already in use

#### Window 2: Start Frontend Application

1. **Open a NEW PowerShell/Terminal window**
2. **Navigate to frontend folder:**
   ```bash
   cd C:\Users\YourName\Documents\witmer\frontend
   ```
3. **Start the frontend:**
   ```bash
   npm start
   ```

**You should see:**
- Browser opens automatically to `http://localhost:3000`
- Or you'll see "Compiled successfully!" in terminal
- Terminal shows: `webpack compiled successfully`

✅ **Keep this window open too!** The frontend must stay running.

---

### STEP 8: Access the Application

1. **Open your web browser** (Chrome, Firefox, Edge, Safari)
2. **Go to:** **http://localhost:3000**
3. **You should see the Mindn login/registration page!**

---

### STEP 9: Create Your First Account

1. **Click "Register here"** or go to `/register`
2. **Fill in the registration form:**
   - **Email:** `your-email@example.com`
   - **Password:** Choose a password (at least 6 characters)
   - **Account Type:** Select "Individual User"
   - **Check the consent box** ✅
3. **Click "Register"**

✅ **If successful, you'll be logged in and see the Chat page!**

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

---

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

---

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

---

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

---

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

---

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

---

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

---

#### Test 8: Calendar

**Steps:**
1. Go to Calendar page (`http://localhost:3000/calendar`)
2. View scheduled items
3. Click on a scheduled item to view details

**Expected Results:**
- ✅ Calendar displays scheduled items
- ✅ Items show correct date/time
- ✅ Can view details, reschedule, or cancel

---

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

---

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

---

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

---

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

---

#### Test 4: View Team Insights

**Steps:**
1. Go to Teams page
2. Select a team
3. Click "View Insights"

**Expected Results:**
- ✅ Aggregated team statistics displayed
- ✅ No individual user data shown (privacy-compliant)
- ✅ Trends and patterns visible

---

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

---

#### Test 2: Usage Analytics

**Steps:**
1. Go to Admin Dashboard
2. Click "Usage Analytics"
3. View location-wise and role-based data

**Expected Results:**
- ✅ Location breakdown
- ✅ Role-based usage statistics
- ✅ Content popularity metrics

---

#### Test 3: Assessment Reports

**Steps:**
1. Go to Admin Dashboard
2. Click "Assessment Reports"
3. View completion rates and performance

**Expected Results:**
- ✅ Assessment completion rates
- ✅ Performance metrics
- ✅ Results analysis

---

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
   - **Windows:** Open Services (Win+R → `services.msc`) → Look for "postgresql" → Should be "Running"
   - **Mac/Linux:** `sudo service postgresql status` or `brew services list`

2. **Verify database connection:**
   - Check `.env` file has correct database password
   - Test connection: `psql -U postgres -d mindn_db`

3. **Check port 3001 is available:**
   - **Windows:** `netstat -ano | findstr :3001`
   - **Mac/Linux:** `lsof -i :3001`
   - If port is in use, change PORT in `.env` to 3002

4. **Check Node.js version:**
   - Run `node --version`
   - Should be v18 or higher
   - If not, reinstall Node.js

---

### Frontend Won't Connect to Backend

**Symptoms:** "Failed to fetch" or "Network error" in browser

**Solutions:**

1. **Verify backend is running:**
   - Check backend terminal shows "running on port 3001"
   - Test: Open `http://localhost:3001/api/health` in browser

2. **Check CORS settings:**
   - Verify `REACT_APP_API_URL` in frontend `.env` matches backend URL
   - Should be: `http://localhost:3001/api`

3. **Check browser console:**
   - Press F12 → Console tab
   - Look for error messages

4. **Verify both servers are running:**
   - Backend terminal should show "running on port 3001"
   - Frontend terminal should show "Compiled successfully"

---

### Database Connection Errors

**Symptoms:** "Cannot connect to database" or "password authentication failed"

**Solutions:**

1. **Verify PostgreSQL is running** (see above)

2. **Check password in `.env`:**
   - Make sure password matches PostgreSQL installation password
   - No extra spaces or quotes
   - Password is case-sensitive

3. **Test connection manually:**
   ```bash
   psql -U postgres -d mindn_db
   ```
   - If this works, the issue is in the application configuration
   - If this fails, PostgreSQL is not set up correctly

4. **Check DATABASE_URL format:**
   ```
   postgresql://postgres:password@localhost:5432/mindn_db
   ```
   - No spaces
   - Correct format

---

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
   - Should return a number > 0

3. **Verify user is logged in:**
   - Content requires authentication
   - Check browser DevTools → Application → Local Storage → `token` exists

---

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

4. **Verify OpenAI API key:**
   - Check `.env` file has valid API key
   - Test API key at https://platform.openai.com/

---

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

4. **Verify backend WebSocket is running:**
   - Backend should show "WebSocket server ready"

---

### Port Already in Use

**Symptoms:** "Port 3001 already in use" or "Port 3000 already in use"

**Solutions:**

1. **Find what's using the port:**
   - **Windows:** `netstat -ano | findstr :3001`
   - **Mac/Linux:** `lsof -i :3001`

2. **Kill the process:**
   - **Windows:** `taskkill /PID <process_id> /F`
   - **Mac/Linux:** `kill -9 <process_id>`

3. **Or change the port:**
   - Change `PORT=3001` to `PORT=3002` in backend `.env`
   - Update `REACT_APP_API_URL` in frontend `.env` to use port 3002

---

### npm install Fails

**Symptoms:** Errors during `npm install`

**Solutions:**

1. **Clear npm cache:**
   ```bash
   npm cache clean --force
   ```

2. **Delete node_modules and package-lock.json:**
   ```bash
   rm -rf node_modules package-lock.json
   # Windows: rmdir /s node_modules & del package-lock.json
   ```

3. **Reinstall:**
   ```bash
   npm install
   ```

4. **Check Node.js version:**
   - Should be v18 or higher
   - Update if needed

---

### PostgreSQL Password Issues

**Symptoms:** "password authentication failed"

**Solutions:**

1. **Reset PostgreSQL password:**
   - **Windows:** Use pgAdmin → Right-click server → Properties → Change password
   - **Mac/Linux:** `sudo -u postgres psql` → `ALTER USER postgres PASSWORD 'newpassword';`

2. **Update `.env` file:**
   - Change `DB_PASSWORD` and `DATABASE_URL` with new password

3. **Check pg_hba.conf:**
   - Should allow local connections
   - Usually: `host all all 127.0.0.1/32 md5`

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
- **Project Plan:** See `docs/PROJECT_PLAN.md`

### Contact

For technical support or questions:
- Check the troubleshooting section
- Review the documentation files
- Check GitHub issues: https://github.com/dVerse-Technologies/witmer/issues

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
- [ ] Dashboard displays data

---

## 🎉 You're All Set!

If everything works, you're ready to use the application!

**Next Steps:**
1. Explore all features using the [How-To Guides](#how-to-guides-with-examples)
2. Test with different user roles (Individual, Manager, Admin)
3. Try all the example test cases provided
4. Customize the application for your needs

**Happy Testing!** 🚀

---

## 📝 Additional Notes

### Environment Variables Reference

**Backend `.env`:**
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=mindn_db
DB_USER=postgres
DB_PASSWORD=your_password
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/mindn_db
PORT=3001
NODE_ENV=development
JWT_SECRET=your-secret-key
OPENAI_API_KEY=sk-your-key
WS_PORT=3001
ALLOWED_ORIGINS=http://localhost:3000
```

**Frontend `.env`:**
```env
REACT_APP_API_URL=http://localhost:3001/api
```

### Common Commands Reference

```bash
# Start backend
cd backend
npm run dev

# Start frontend (in new terminal)
cd frontend
npm start

# Check PostgreSQL version
psql --version

# Connect to database
psql -U postgres -d mindn_db

# Seed test content
cd backend
node scripts/seedTestContent.js

# Check database tables
psql -U postgres -d mindn_db -c "\dt"
```

### Project Structure

```
witmer/
├── backend/              # Node.js backend
│   ├── src/
│   │   ├── routes/      # API routes
│   │   ├── services/    # Business logic
│   │   └── utils/       # Helper functions
│   ├── scripts/         # Utility scripts
│   └── server.js        # Entry point
├── frontend/            # React frontend
│   ├── src/
│   │   ├── components/ # React components
│   │   ├── pages/      # Page components
│   │   └── App.js      # Main app
│   └── package.json
├── database/            # Database scripts
│   └── schema.sql      # Database schema
├── deployment/         # Deployment documentation
│   └── README.md       # Deployment configs info
├── docs/               # Documentation
│   ├── setup/          # Setup guides
│   ├── deployment/     # Deployment guides
│   ├── testing/        # Testing guides
│   ├── troubleshooting/# Troubleshooting guides
│   └── ...            # Other documentation
├── old_files/          # Obsolete/debug files (archived)
└── README.md           # This file
```

---

**Last Updated:** December 4, 2025  
**Version:** 2.0.0  
**Branch:** Dec_4th_2025
