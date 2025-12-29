# Mind Zone Chatbot - React GUI

A modern React-based chatbot interface with a messaging-style UI.

## Setup

1. **Install dependencies:**
   ```bash
   cd gui
   npm install
   ```

2. **Start the React development server:**
   ```bash
   npm start
   ```
   
   This will start the React app on `http://localhost:3000` (default React port)

3. **Make sure the FastAPI backend is running:**
   ```bash
   # From project root
   python run.py
   ```
   
   The backend should be running on `http://localhost:7005`

## Development

The React app is configured to proxy API requests to `http://localhost:7005` (see `package.json`).

## Build for Production

To build the React app for production:

```bash
cd gui
npm run build
```

This creates an optimized production build in the `build/` folder.

## Features

- **Modern Chat Interface**: WhatsApp/Messenger-style messaging UI
- **Dark Theme**: Professional dark background with gradient accents
- **Real-time Chat**: Instant message sending and receiving
- **Conversation Insights**: Sidebar showing zone, mood, and stage
- **User Profile Management**: Switch between different user IDs
- **Responsive Design**: Works on desktop and mobile devices
- **Smooth Animations**: Professional transitions and animations

## Project Structure

```
gui/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── ChatMessage.js
│   │   ├── ChatMessage.css
│   │   ├── ChatInput.js
│   │   ├── ChatInput.css
│   │   ├── Sidebar.js
│   │   ├── Sidebar.css
│   │   ├── ProfileModal.js
│   │   └── ProfileModal.css
│   ├── App.js
│   ├── App.css
│   ├── index.js
│   └── index.css
├── package.json
└── README.md
```
