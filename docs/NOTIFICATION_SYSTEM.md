# Notification System Documentation

## Overview

Mindn 2.0 includes a comprehensive notification system with real-time updates, sound notifications, click-to-chat functionality, and user preferences.

## Features

### 1. WebSocket Real-Time Updates
- **No Polling**: Real-time notifications via WebSocket connection
- **Automatic Reconnection**: Handles disconnections gracefully
- **Connection Indicator**: Visual indicator when WebSocket is connected
- **Fallback Polling**: Falls back to polling if WebSocket unavailable

### 2. Sound Notifications
- **Pleasant Chime**: Plays a pleasant sound when new notifications arrive
- **User Control**: Can be disabled via preferences
- **Browser Compatible**: Works in all modern browsers

### 3. Click to Open Chat
- **Direct Navigation**: Click notification to open chat
- **Message Highlighting**: Automatically scrolls to and highlights the proactive message
- **Smooth Animation**: Visual feedback when highlighting

### 4. Notification Preferences
- **Sound Toggle**: Enable/disable sound notifications
- **Proactive Messages**: Enable/disable proactive nudges
- **Email Notifications**: Future enhancement
- **Push Notifications**: Future enhancement

## Architecture

### Backend Components

#### WebSocket Service (`backend/src/services/websocketService.js`)
- Manages WebSocket connections
- Sends real-time notifications to users
- Handles authentication via JWT tokens
- Keeps connections alive with ping/pong

#### Notifications API (`backend/src/routes/notifications.js`)
- `GET /api/notifications/unread` - Get unread notifications
- `POST /api/notifications/read/:messageId` - Mark as read
- `GET /api/notifications/preferences` - Get preferences
- `PUT /api/notifications/preferences` - Update preferences

#### Proactive Service Integration
- Automatically sends WebSocket notifications when proactive messages are generated
- Updates unread count in real-time

### Frontend Components

#### NotificationBell Component (`frontend/src/components/NotificationBell.js`)
- Main notification UI component
- Displays bell icon with red badge
- Shows notification dropdown
- Handles click-to-chat navigation

#### NotificationPreferences Component (`frontend/src/components/NotificationPreferences.js`)
- User preference settings
- Toggle switches for each preference
- Saves preferences to backend and localStorage

#### useWebSocket Hook (`frontend/src/hooks/useWebSocket.js`)
- Manages WebSocket connection
- Handles reconnection logic
- Processes incoming messages

#### NotificationSound Utility (`frontend/src/utils/notificationSound.js`)
- Plays notification sounds
- Uses Web Audio API
- Fallback to audio files

## Setup Instructions

### Backend Setup

1. **Install WebSocket Package**:
   ```bash
   cd backend
   npm install ws
   ```

2. **WebSocket is automatically initialized** in `server.js`

3. **Start Server**:
   ```bash
   npm run dev
   ```

   You should see:
   ```
   🚀 Mindn 2.0 Backend running on port 3001
   📡 WebSocket server ready at ws://localhost:3001/ws
   ```

### Frontend Setup

1. **Install Dependencies** (if using React Router):
   ```bash
   cd frontend
   npm install react-router-dom
   ```

2. **Add NotificationBell to Your App**:
   ```javascript
   import NotificationBell from './components/NotificationBell';

   function App() {
     const token = localStorage.getItem('token');
     const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

     return (
       <header>
         <NotificationBell apiUrl={apiUrl} token={token} />
       </header>
     );
   }
   ```

## Usage

### Basic Usage

```javascript
import NotificationBell from './components/NotificationBell';

<NotificationBell 
  apiUrl="http://localhost:3001/api" 
  token={userToken} 
/>
```

### With React Router

```javascript
import { BrowserRouter } from 'react-router-dom';
import NotificationBell from './components/NotificationBell';

function App() {
  return (
    <BrowserRouter>
      <NotificationBell apiUrl={apiUrl} token={token} />
    </BrowserRouter>
  );
}
```

## WebSocket Connection

### Connection URL
- Development: `ws://localhost:3001/ws?token=YOUR_JWT_TOKEN`
- Production: `wss://yourdomain.com/ws?token=YOUR_JWT_TOKEN`

### Message Format

**From Server to Client**:
```json
{
  "type": "notification",
  "data": {
    "type": "new_proactive_message",
    "message": "How are you feeling today?",
    "messageId": 123,
    "timestamp": "2024-01-01T12:00:00Z"
  }
}
```

**Unread Count Update**:
```json
{
  "type": "notification",
  "data": {
    "type": "unread_count",
    "count": 3
  }
}
```

## API Endpoints

### Get Unread Notifications
```http
GET /api/notifications/unread
Authorization: Bearer <token>
```

**Response**:
```json
{
  "unreadCount": 3,
  "notifications": [
    {
      "id": 123,
      "message": "How are you feeling today?",
      "timestamp": "2024-01-01T12:00:00Z",
      "type": "proactive"
    }
  ]
}
```

### Get Preferences
```http
GET /api/notifications/preferences
Authorization: Bearer <token>
```

**Response**:
```json
{
  "preferences": {
    "soundEnabled": true,
    "proactiveEnabled": true,
    "emailEnabled": false,
    "pushEnabled": false
  }
}
```

### Update Preferences
```http
PUT /api/notifications/preferences
Authorization: Bearer <token>
Content-Type: application/json

{
  "soundEnabled": false,
  "proactiveEnabled": true
}
```

## Styling

All CSS is included in:
- `frontend/src/components/NotificationBell.css`
- `frontend/src/components/NotificationPreferences.css`

Customize colors, sizes, and animations as needed.

## Troubleshooting

### WebSocket Not Connecting
1. Check that server is running
2. Verify JWT token is valid
3. Check browser console for errors
4. Ensure WebSocket is supported (all modern browsers)

### Sound Not Playing
1. Check browser permissions for audio
2. Verify `soundEnabled` preference is true
3. Check browser console for audio errors
4. Some browsers require user interaction before playing sounds

### Notifications Not Showing
1. Check WebSocket connection indicator (green dot)
2. Verify proactive messages are being generated
3. Check browser console for API errors
4. Verify user has `proactive_enabled = true` in database

## Future Enhancements

- [ ] Email notifications
- [ ] Browser push notifications
- [ ] Notification grouping
- [ ] Notification history
- [ ] Custom notification sounds
- [ ] Do-not-disturb mode
- [ ] Notification scheduling

## Security Considerations

1. **JWT Authentication**: WebSocket connections require valid JWT tokens
2. **User Isolation**: Users only receive their own notifications
3. **Rate Limiting**: Consider adding rate limits for notification generation
4. **Input Validation**: All preferences are validated before saving

## Performance

- **WebSocket**: Minimal overhead, only sends when needed
- **Polling Fallback**: 30-second interval (only if WebSocket fails)
- **Sound**: Lightweight Web Audio API implementation
- **Storage**: Preferences cached in localStorage for quick access

