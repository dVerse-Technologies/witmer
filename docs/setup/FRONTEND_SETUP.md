# Frontend Setup Guide

## Quick Start

### Step 1: Install Dependencies

```bash
cd frontend
npm install
```

This will install:
- React 18.2.0
- React Router DOM 6.20.0
- Axios 1.6.2
- React Scripts (for building/running)

### Step 2: Configure Environment

Create `.env` file in `frontend/` directory:

```env
REACT_APP_API_URL=http://localhost:3001/api
```

### Step 3: Start Frontend

```bash
npm start
```

The app will automatically open at `http://localhost:3000`

## What's Included

### Pages
- **Login** (`/login`) - User authentication
- **Register** (`/register`) - New user registration
- **Chat** (`/chat`) - Main chat interface with AI mentor
- **Dashboard** (`/dashboard`) - Progress tracking and insights

### Components
- **Header** - Navigation bar with notification bell
- **NotificationBell** - Real-time notification system with WebSocket
- **NotificationPreferences** - User notification settings

### Features
- ✅ Real-time WebSocket notifications
- ✅ Sound notifications (can be disabled)
- ✅ Click notification to open chat
- ✅ Proactive message highlighting
- ✅ Progress dashboard
- ✅ Responsive design

## Testing the App

1. **Start Backend** (in separate terminal):
   ```bash
   cd backend
   npm run dev
   ```

2. **Start Frontend**:
   ```bash
   cd frontend
   npm start
   ```

3. **Register a New User**:
   - Go to `http://localhost:3000`
   - Click "Register here"
   - Enter email and password (min 6 characters)
   - You'll be automatically logged in

4. **Test Chat**:
   - Type a message like "I'm feeling stressed"
   - See AI response with mood analysis
   - Check for tool suggestions

5. **Test Notifications**:
   - Wait for proactive message (or trigger manually via backend)
   - See red badge on bell icon
   - Click bell to see notifications
   - Click notification to open chat

6. **Test Dashboard**:
   - Navigate to Dashboard
   - See your progress statistics
   - View mood trends and insights

## Troubleshooting

### Port Already in Use
If port 3000 is taken, React will ask to use another port. Accept it.

### Backend Connection Failed
- Ensure backend is running on port 3001
- Check `.env` file has correct API URL
- Verify CORS is enabled on backend

### WebSocket Not Connecting
- Check backend WebSocket server is running
- Verify JWT token is valid
- Check browser console for errors

### Build Errors
- Delete `node_modules` and `package-lock.json`
- Run `npm install` again
- Try `npm start` again

## Production Build

To create a production build:

```bash
npm run build
```

This creates an optimized build in `build/` directory that can be served by any static file server.

## Next Steps

- Customize colors and styling
- Add more features
- Deploy to production
- Set up CI/CD

