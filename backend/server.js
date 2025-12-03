const express = require('express');
const http = require('http');
const cors = require('cors');
const dotenv = require('dotenv');
const WebSocketService = require('./src/services/websocketService');

// Load environment variables
dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

// Initialize WebSocket server
const wsService = new WebSocketService(server);

// Make wsService available to other modules via app.locals
app.locals.wsService = wsService;

// Set wsService in proactiveService
const proactiveService = require('./src/services/proactiveService');
proactiveService.setWebSocketService(wsService);

// Middleware
// CORS configuration - allow frontend origins
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['http://localhost:3000'];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/chat', require('./src/routes/chat'));
app.use('/api/context', require('./src/routes/context'));
app.use('/api/memory', require('./src/routes/memory')); // Cascaded Memory System
app.use('/api/tools', require('./src/routes/tools'));
app.use('/api/progress', require('./src/routes/progress'));
app.use('/api/notifications', require('./src/routes/notifications'));
app.use('/api/compliance', require('./src/routes/compliance')); // GDPR Compliance
app.use('/api/favorites', require('./src/routes/favorites')); // Favorites
app.use('/api/calendar', require('./src/routes/calendar')); // Calendar/Scheduling
app.use('/api/recommendations', require('./src/routes/recommendations')); // Recommendations
app.use('/api/content', require('./src/routes/content')); // Content Management
app.use('/api/audio-chat', require('./src/routes/audioChat')); // Audio Chat
app.use('/api/assessments', require('./src/routes/assessments')); // Assessments
app.use('/api/manager', require('./src/routes/manager')); // Manager Routes
app.use('/api/admin', require('./src/routes/admin')); // Admin Routes
app.use('/api/audit', require('./src/routes/audit')); // Audit Routes

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Mindn 2.0 API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 Mindn 2.0 Backend running on port ${PORT}`);
  console.log(`📡 WebSocket server ready at ws://localhost:${PORT}/ws`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = { app, server, wsService };

