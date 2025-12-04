# Mindn 2.0 Frontend

React frontend application for Mindn 2.0 - AI Mental Health and Productivity Mentor.

## Setup Instructions

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Update `.env` if your backend is running on a different port:

```
REACT_APP_API_URL=http://localhost:3001/api
```

### 3. Start Development Server

```bash
npm start
```

The app will open at `http://localhost:3000`

## Features

- **Authentication**: Login and Registration
- **Chat Interface**: Real-time chat with AI mentor
- **Notifications**: Bell icon with real-time WebSocket updates
- **Dashboard**: Progress tracking and insights
- **Proactive Messages**: Click notifications to open chat

## Project Structure

```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── Header.js
│   │   ├── NotificationBell.js
│   │   └── NotificationPreferences.js
│   ├── context/
│   │   └── AuthContext.js
│   ├── hooks/
│   │   └── useWebSocket.js
│   ├── pages/
│   │   ├── Login.js
│   │   ├── Register.js
│   │   ├── Chat.js
│   │   └── Dashboard.js
│   ├── utils/
│   │   └── notificationSound.js
│   ├── App.js
│   ├── App.css
│   ├── index.js
│   └── index.css
├── package.json
└── README.md
```

## Available Scripts

- `npm start` - Start development server
- `npm build` - Build for production
- `npm test` - Run tests

## Requirements

- Node.js 16+ 
- Backend server running on port 3001 (or update .env)

## Troubleshooting

### CORS Errors
Make sure backend CORS is configured to allow `http://localhost:3000`

### WebSocket Connection Failed
- Check backend is running
- Verify WebSocket server is started
- Check browser console for errors

### API Errors
- Verify backend is running on correct port
- Check `.env` file has correct API URL
- Ensure backend routes are accessible

