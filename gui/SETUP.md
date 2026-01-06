# React Chatbot Interface Setup

## Quick Start

1. **Install Node.js** (if not already installed)
   - Download from: https://nodejs.org/
   - Version 16 or higher recommended

2. **Install dependencies:**
   ```bash
   cd gui
   npm install
   ```

3. **Start the React development server:**
   ```bash
   npm start
   ```
   
   The React app will start on `http://localhost:3000` and automatically open in your browser.

4. **Make sure the FastAPI backend is running:**
   ```bash
   # From project root (not in gui folder)
   python run.py
   ```
   
   The backend should be running on `http://localhost:7005`

## Development Mode

- React dev server runs on port 3000
- API requests are proxied to `http://localhost:7005` (configured in package.json)
- Hot reload is enabled - changes will automatically refresh

## Production Build

To create a production build:

```bash
cd gui
npm run build
```

This creates an optimized build in the `build/` folder. The FastAPI server will automatically serve this build when available.

## Features

- ✅ Modern React-based chat interface
- ✅ Dark theme with gradient backgrounds
- ✅ WhatsApp/Messenger-style message bubbles
- ✅ Real-time conversation
- ✅ Sidebar with conversation insights
- ✅ User profile management
- ✅ Responsive design









