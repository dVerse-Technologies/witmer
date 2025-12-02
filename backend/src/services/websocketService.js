const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const { query } = require('../utils/database');

class WebSocketService {
  constructor(server) {
    this.wss = new WebSocket.Server({ 
      server,
      path: '/ws',
      verifyClient: (info) => {
        // Extract token from query string
        try {
          // Handle WebSocket upgrade request URL (e.g., "/ws?token=...")
          const urlString = info.req.url || '';
          const url = new URL(urlString, 'http://localhost');
          const token = url.searchParams.get('token');
          
          if (!token) {
            console.warn('WebSocket connection rejected: No token provided');
            return false;
          }
          
          // Check if JWT_SECRET is configured
          if (!process.env.JWT_SECRET) {
            console.error('WebSocket connection rejected: JWT_SECRET not configured');
            return false;
          }
          
          try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            info.req.userId = decoded.userId || decoded.id; // Support both userId and id
            
            if (!info.req.userId) {
              console.warn('WebSocket connection rejected: Token missing userId');
              return false;
            }
            
            return true;
          } catch (error) {
            if (error.name === 'TokenExpiredError') {
              console.warn('WebSocket connection rejected: Token expired');
            } else if (error.name === 'JsonWebTokenError') {
              console.warn('WebSocket connection rejected: Invalid token format');
            } else {
              console.warn('WebSocket connection rejected: Token verification failed', error.message);
            }
            return false;
          }
        } catch (error) {
          console.error('WebSocket verifyClient error:', error.message);
          console.error('Request URL:', info.req.url);
          return false;
        }
      }
    });

    this.clients = new Map(); // userId -> WebSocket

    this.wss.on('connection', (ws, req) => {
      const userId = req.userId;
      this.clients.set(userId, ws);

      console.log(`WebSocket connected: User ${userId}`);

      // Send current unread count on connection
      this.sendUnreadCount(userId);

      ws.on('close', () => {
        this.clients.delete(userId);
        console.log(`WebSocket disconnected: User ${userId}`);
      });

      ws.on('error', (error) => {
        console.error(`WebSocket error for user ${userId}:`, error);
      });

      // Handle ping/pong for keepalive
      ws.isAlive = true;
      ws.on('pong', () => {
        ws.isAlive = true;
      });
    });

    // Keepalive ping every 30 seconds
    setInterval(() => {
      this.wss.clients.forEach((ws) => {
        if (ws.isAlive === false) {
          return ws.terminate();
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);
  }

  // Send notification to specific user
  sendNotification(userId, notification) {
    const ws = this.clients.get(userId);
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify({
          type: 'notification',
          data: notification
        }));
        return true;
      } catch (error) {
        console.error(`Error sending notification to user ${userId}:`, error);
        return false;
      }
    }
    return false;
  }

  // Send unread count update
  async sendUnreadCount(userId) {
    try {
      const result = await query(
        `SELECT COUNT(*) as count
         FROM chat_messages
         WHERE user_id = $1 
         AND message = '[PROACTIVE]'
         AND timestamp > NOW() - INTERVAL '24 hours'`,
        [userId]
      );

      const count = parseInt(result.rows[0]?.count) || 0;
      this.sendNotification(userId, {
        type: 'unread_count',
        count
      });
    } catch (error) {
      console.error('Error sending unread count:', error);
    }
  }

  // Broadcast to all connected clients
  broadcast(data) {
    this.wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(JSON.stringify(data));
        } catch (error) {
          console.error('Error broadcasting:', error);
        }
      }
    });
  }
}

module.exports = WebSocketService;

