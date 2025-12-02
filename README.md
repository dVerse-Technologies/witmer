# Mindn 2.0 - AI Companion Chat Web App

A productivity and mental health AI companion application with persistent context memory, mood-based tool suggestions, and progress tracking.

## Features

- 🤖 **AI Companion Chat** - Personalized AI conversations with persistent memory
- 🧠 **Context Memory** - Stores user preferences, chat history, and time awareness
- 😊 **Mood Analysis** - Detects mood and behavior from chat interactions
- 🛠️ **Tool Suggestions** - Suggests from 400+ mental health tools based on user needs
- 📊 **Progress Dashboard** - Tracks and visualizes user progress over time
- 🔔 **Smart Nudges** - Reminds users to complete suggested activities

## Project Structure

```
witmer_v1/
├── backend/              # Node.js/Express backend
│   ├── src/
│   │   ├── routes/      # API routes
│   │   ├── models/      # Database models
│   │   ├── middleware/  # Auth, validation, etc.
│   │   ├── services/    # Business logic
│   │   └── utils/       # Helper functions
│   ├── server.js        # Entry point
│   └── package.json
│
├── frontend/             # React frontend
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   ├── services/    # API services
│   │   ├── context/     # React context
│   │   └── App.js       # Main app
│   └── package.json
│
├── database/             # Database scripts
│   └── schema.sql       # Database schema
│
└── docs/                # Documentation
    ├── PROJECT_PLAN.md
    ├── SETUP_GUIDE.md
    └── API.md
```

## Quick Start

1. **Follow the Setup Guide**: See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for detailed instructions

2. **Install Dependencies**:
   ```bash
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd ../frontend
   npm install
   ```

3. **Set Up Environment Variables**:
   - Copy `.env.example` to `.env` in both backend and frontend folders
   - Fill in your API keys and database credentials

4. **Set Up Database**:
   - Create PostgreSQL database: `CREATE DATABASE mindn_db;`
   - Run schema: `psql -d mindn_db -f database/schema.sql`

5. **Start Development Servers**:
   ```bash
   # Terminal 1 - Backend
   cd backend
   npm run dev
   
   # Terminal 2 - Frontend
   cd frontend
   npm start
   ```

6. **Open Browser**: Navigate to http://localhost:3000

## Technology Stack

- **Frontend**: React, React Router, Axios, Chart.js, Tailwind CSS
- **Backend**: Node.js, Express, PostgreSQL, JWT
- **AI**: OpenAI API (or Anthropic Claude)
- **Caching**: Redis (optional)

## Key Integrations

### 1. OpenAI API
- Used for AI chat functionality
- Requires API key in backend/.env

### 2. Tool Backend API
- Connects to client's existing 400+ mental health tools
- Requires API endpoint URL and authentication

### 3. Database
- PostgreSQL for persistent storage
- Stores users, context memory, chat history, progress

## Development Workflow

1. **Backend Development**:
   - API endpoints in `backend/src/routes/`
   - Business logic in `backend/src/services/`
   - Database models in `backend/src/models/`

2. **Frontend Development**:
   - Components in `frontend/src/components/`
   - Pages in `frontend/src/pages/`
   - API calls in `frontend/src/services/`

3. **Testing**:
   - Test API endpoints with Postman or similar
   - Test frontend in browser with React DevTools

## API Documentation

See [docs/API.md](./docs/API.md) for detailed API documentation.

## Contributing

This is a private project for Witmer Health. Follow the coding standards and review process established by the team.

## License

Proprietary - Witmer Health Technologies

## Support

For questions or issues, contact the development team.

