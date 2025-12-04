# Complete Quick Start Guide - Mindn 2.0

## 🚀 Running the Complete Application

### Prerequisites
- Node.js 18+ installed
- PostgreSQL installed and running
- Database created: `mindn_db`

---

## Step 1: Database Setup

```bash
# Create database
psql -U postgres
CREATE DATABASE mindn_db;
\q

# Run schema
psql -U postgres -d mindn_db -f database/schema.sql
```

---

## Step 2: Backend Setup

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Create .env file (copy from .env.example)
# Update with your PostgreSQL password and OpenAI API key

# Start backend server
npm run dev
```

**Expected Output:**
```
🚀 Mindn 2.0 Backend running on port 3001
📡 WebSocket server ready at ws://localhost:3001/ws
✅ Connected to PostgreSQL database
```

---

## Step 3: Frontend Setup

**Open a NEW terminal window:**

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# .env file is already created with default settings
# If needed, update frontend/.env:
# REACT_APP_API_URL=http://localhost:3001/api

# Start frontend
npm start
```

**Expected Output:**
```
Compiled successfully!

You can now view mindn-frontend in the browser.

  Local:            http://localhost:3000
```

The browser should automatically open to `http://localhost:3000`

---

## Step 4: Test the Application

### 1. Register a New User
- Click "Register here" on login page
- Enter email: `test@example.com`
- Enter password: `test123456` (min 6 characters)
- You'll be automatically logged in

### 2. Test Chat
- Type: "I'm feeling stressed today"
- See AI response with mood analysis
- Check for tool suggestions

### 3. Test Notifications
- The notification bell appears in the header
- Green dot indicates WebSocket connection
- Wait for proactive message or trigger manually
- Red badge shows unread count
- Click bell to see notifications
- Click notification to open chat

### 4. Test Dashboard
- Navigate to Dashboard from header
- See your progress statistics
- View mood trends and tool completion stats

---

## File Structure

```
witmer_v1/
├── backend/
│   ├── src/
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   └── middleware/      # Auth middleware
│   ├── server.js            # Main server file
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/          # Page components
│   │   ├── context/        # React context
│   │   ├── hooks/          # Custom hooks
│   │   └── utils/          # Utilities
│   ├── public/
│   └── package.json
│
└── database/
    └── schema.sql          # Database schema
```

---

## Troubleshooting

### Backend Issues

**Database Connection Error:**
```bash
# Check PostgreSQL is running
# Verify DATABASE_URL in backend/.env
# Ensure database exists: psql -U postgres -l
```

**Port 3001 Already in Use:**
```bash
# Change PORT in backend/.env
# Update REACT_APP_API_URL in frontend/.env accordingly
```

**WebSocket Not Starting:**
- Check `ws` package is installed: `npm list ws`
- Verify server.js includes WebSocket setup
- Check console for errors

### Frontend Issues

**Port 3000 Already in Use:**
- React will ask to use another port - accept it
- Or kill the process using port 3000

**API Connection Failed:**
- Ensure backend is running
- Check `.env` file has correct API URL
- Verify CORS is enabled on backend

**WebSocket Not Connecting:**
- Check backend WebSocket server is running
- Verify JWT token is valid
- Check browser console for errors
- Look for green dot on notification bell

**Module Not Found:**
```bash
# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## Environment Variables

### Backend (.env)
```env
PORT=3001
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/mindn_db
JWT_SECRET=your-super-secret-jwt-key
OPENAI_API_KEY=your-openai-api-key
TOOL_BACKEND_URL=https://api.mindn.ai/tools
NODE_ENV=development
```

### Frontend (.env)
```env
REACT_APP_API_URL=http://localhost:3001/api
```

---

## Features Included

✅ **Authentication** - Login/Register with JWT
✅ **Chat Interface** - Real-time chat with AI mentor
✅ **WebSocket Notifications** - Real-time updates
✅ **Sound Notifications** - Audio alerts (can be disabled)
✅ **Click to Chat** - Click notification to open chat
✅ **Proactive Messages** - AI-initiated check-ins
✅ **Progress Dashboard** - Track mood, tools, engagement
✅ **400+ Mock Tools** - Comprehensive tool suggestions
✅ **Mood Analysis** - Automatic sentiment detection
✅ **Cascaded Memory** - Persistent context memory

---

## Next Steps

1. **Customize**: Update colors, branding, styling
2. **Add Features**: Implement additional functionality
3. **Test**: Thoroughly test all features
4. **Deploy**: Deploy to production when ready

---

## Support

- Check `docs/setup/FRONTEND_SETUP.md` for frontend details
- Check `docs/setup/SETUP_GUIDE.md` for detailed setup
- Check `docs/NOTIFICATION_SYSTEM.md` for notification system
- Review `docs/PROJECT_PLAN.md` for architecture overview

---

**You're all set! The complete Mindn 2.0 application is ready to run.** 🎉

