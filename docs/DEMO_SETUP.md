# Demo Setup Guide

This guide will help you set up and run the MindN 2.0 web app demo for client presentation.

## Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Quick Setup

### 1. Database Setup

```bash
# Create database
createdb mindn_db

# Or using psql:
psql -U postgres
CREATE DATABASE mindn_db;
\q

# Run schema
psql -d mindn_db -f database/schema.sql
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env and add:
# PORT=3001
# DATABASE_URL=postgresql://username:password@localhost:5432/mindn_db
# JWT_SECRET=your-secret-key-here-change-in-production
# OPENAI_API_KEY=your-openai-api-key

# Start backend
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env file (if needed)
# REACT_APP_API_URL=http://localhost:3001/api

# Start frontend
npm start
```

### 4. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001/api
- Health Check: http://localhost:3001/api/health

## Demo User Accounts

### Individual User
- Email: `user@demo.com`
- Password: `demo123`
- Role: Individual

### Manager User
- Email: `manager@demo.com`
- Password: `demo123`
- Role: Manager

### Enterprise Admin
- Email: `admin@demo.com`
- Password: `demo123`
- Role: Enterprise Admin

**Note:** Create these accounts through the registration page or directly in the database.

## Demo Features Checklist

### Individual User Features
- ✅ Chat (text and audio modes)
- ✅ Tool suggestions based on mood
- ✅ Content recommendations
- ✅ Favorites management
- ✅ Calendar/scheduling
- ✅ Assessments (chat and audio)
- ✅ Micro-habits suggestions
- ✅ Progress dashboard

### Manager Features
- ✅ Team creation
- ✅ Team member upload (CSV)
- ✅ Module assignments
- ✅ Team insights (aggregated)
- ✅ Progress tracking

### Admin Features
- ✅ Platform metrics
- ✅ Usage analytics
- ✅ Assessment reports
- ✅ User management
- ✅ Audit logs

## Testing the Demo

### 1. Test Chat Functionality
1. Login as individual user
2. Send a message like "I'm feeling stressed"
3. Verify mood analysis and tool suggestions appear
4. Try audio mode (requires microphone)

### 2. Test Recommendations
1. Navigate to Recommendations page
2. View AI-powered content recommendations
3. Check micro-habits section

### 3. Test Manager Flow
1. Login as manager
2. Create a team
3. Upload team members (CSV format: email, name)
4. View team insights
5. Assign modules to team members

### 4. Test Admin Dashboard
1. Login as enterprise admin
2. View platform metrics
3. Check usage by role
4. Review assessment completion rates
5. View user list

### 5. Test Calendar/Scheduling
1. Navigate to Calendar page
2. Schedule an assessment or program
3. View upcoming scheduled items
4. Test reschedule/cancel functionality

### 6. Test Assessments
1. Navigate to Chat
2. Start an assessment (if available)
3. Answer questions (text or audio)
4. View results

## Sample CSV for Team Upload

Create a file `team_members.csv`:

```csv
email,name
member1@example.com,John Doe
member2@example.com,Jane Smith
member3@example.com,Bob Johnson
```

## Troubleshooting

### Backend won't start
- Check PostgreSQL is running
- Verify DATABASE_URL in .env is correct
- Check port 3001 is not in use

### Frontend won't connect
- Verify backend is running on port 3001
- Check REACT_APP_API_URL in frontend .env
- Check browser console for CORS errors

### Audio not working
- Ensure microphone permissions are granted
- Check browser supports MediaRecorder API
- Verify OpenAI API key is set (for transcription)

### Database errors
- Verify PostgreSQL is running
- Check database connection string
- Ensure schema.sql was run successfully

## Production Considerations

For production deployment:
1. Use environment-specific .env files
2. Set up proper CORS configuration
3. Use cloud storage for audio files
4. Set up email service for notifications
5. Configure Redis for caching
6. Set up monitoring and logging
7. Use HTTPS
8. Configure proper JWT secret

## Support

For issues or questions, refer to:
- `docs/API_ENDPOINTS.md` - API documentation
- `docs/IMPLEMENTATION_SUMMARY.md` - Implementation details
- `docs/troubleshooting/TROUBLESHOOTING.md` - Common issues

