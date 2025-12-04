# Mindn 2.0 - Step-by-Step Setup Guide

## Prerequisites

Before starting, ensure you have installed:
1. **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
2. **PostgreSQL** (v14 or higher) - [Download](https://www.postgresql.org/download/)
3. **Redis** (optional, for caching) - [Download](https://redis.io/download)
4. **Git** - [Download](https://git-scm.com/)
5. **Code Editor** (VS Code recommended)

## Step 1: Install Prerequisites

### Windows:
1. Download and install Node.js from nodejs.org
2. Download PostgreSQL installer from postgresql.org
3. During PostgreSQL installation, remember the password you set for the 'postgres' user
4. Download Redis for Windows or use WSL

### Verify Installations:
```bash
node --version
npm --version
psql --version
```

## Step 2: Create Project Structure

The project structure is already created. Here's what we have:

```
witmer_v1/
├── backend/          # Node.js backend
├── frontend/         # React frontend
├── database/         # SQL scripts
└── docs/            # Documentation
```

## Step 3: Set Up Database

1. Open PostgreSQL command line or pgAdmin
2. Create a new database:
```sql
CREATE DATABASE mindn_db;
```

3. Run the database schema script (database/schema.sql)

## Step 4: Set Up Backend

1. Navigate to backend folder:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file in backend folder:
```env
PORT=3001
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/mindn_db
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
OPENAI_API_KEY=your-openai-api-key-here
TOOL_BACKEND_URL=https://api.mindn.ai/tools
NODE_ENV=development
```

4. Start the backend server:
```bash
npm run dev
```

The backend should now be running on http://localhost:3001

## Step 5: Set Up Frontend

1. Open a new terminal
2. Navigate to frontend folder:
```bash
cd frontend
```

3. Install dependencies:
```bash
npm install
```

4. Create `.env` file in frontend folder:
```env
REACT_APP_API_URL=http://localhost:3001/api
```

5. Start the frontend:
```bash
npm start
```

The frontend should open in your browser at http://localhost:3000

## Step 6: Get API Keys

### OpenAI API Key:
1. Go to https://platform.openai.com/
2. Sign up or log in
3. Navigate to API Keys section
4. Create a new API key
5. Copy and paste into backend/.env file

### Tool Backend API:
- Contact your client to get access to their tool backend API
- Get the API endpoint URL and any required authentication

## Step 7: Test the Setup

1. Open http://localhost:3000 in your browser
2. Try registering a new account
3. Test the chat interface
4. Check if backend is receiving requests (check terminal)

## Common Issues & Solutions

### Database Connection Error:
- Check PostgreSQL is running
- Verify DATABASE_URL in .env matches your PostgreSQL credentials
- Ensure database 'mindn_db' exists

### Port Already in Use:
- Change PORT in backend/.env to a different number (e.g., 3002)
- Update REACT_APP_API_URL in frontend/.env accordingly

### Module Not Found:
- Delete node_modules folder
- Delete package-lock.json
- Run `npm install` again

### CORS Errors:
- Ensure backend CORS is configured correctly
- Check that frontend .env has correct API URL

## Next Steps

Once setup is complete:
1. Review the code structure
2. Test authentication flow
3. Test chat functionality
4. Integrate with tool backend
5. Customize UI/UX

## Getting Help

- Check backend/server.js for server configuration
- Check frontend/src/App.js for main app structure
- Review API documentation in docs/API.md
- Check error logs in terminal

