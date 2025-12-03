import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import useWebSocket from '../hooks/useWebSocket';
import notificationSound from '../utils/notificationSound';
import NotificationPreferences from './NotificationPreferences';
import './NotificationBell.css';

const NotificationBell = ({ apiUrl, token }) => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const previousCountRef = useRef(0);
  const notificationPreferencesRef = useRef({
    soundEnabled: true,
    proactiveEnabled: true
  });

  // Helper function to get notification preferences
  const getNotificationPreferences = () => {
    const stored = localStorage.getItem('notificationPreferences');
    if (stored) {
      try {
        const prefs = JSON.parse(stored);
        notificationPreferencesRef.current = prefs;
        return prefs;
      } catch (error) {
        console.error('Error parsing preferences:', error);
      }
    }
    return notificationPreferencesRef.current;
  };

  // Fetch unread notifications
  // Use useCallback to keep function reference stable
  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`${apiUrl}/notifications/unread`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        const newCount = data.unreadCount || 0;
        
        // Check if count increased and play sound
        if (newCount > previousCountRef.current && previousCountRef.current > 0) {
          const prefs = getNotificationPreferences();
          if (prefs.soundEnabled) {
            notificationSound.play();
          }
        }
        
        setUnreadCount(newCount);
        setNotifications(data.notifications || []);
        previousCountRef.current = newCount;
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, token]); // Dependencies: apiUrl and token

  // WebSocket connection for real-time updates
  // Use useCallback to prevent recreation on every render, which causes WebSocket reconnection
  const handleWebSocketMessage = useCallback((data) => {
    if (data.type === 'notification' && data.data) {
      if (data.data.type === 'new_proactive_message') {
        // New proactive message received
        fetchNotifications();
        // Play sound if enabled
        const prefs = getNotificationPreferences();
        if (prefs.soundEnabled) {
          notificationSound.play();
        }
      } else if (data.data.type === 'unread_count') {
        // Update unread count
        const newCount = data.data.count || 0;
        if (newCount > previousCountRef.current) {
          // Count increased - play sound
          const prefs = getNotificationPreferences();
          if (prefs.soundEnabled) {
            notificationSound.play();
          }
        }
        setUnreadCount(newCount);
        previousCountRef.current = newCount;
      }
    }
  }, [fetchNotifications]); // Include fetchNotifications as dependency

  // Set up WebSocket connection
  // Convert API URL to WebSocket URL
  // Example: http://localhost:3001/api -> ws://localhost:3001/ws
  let wsBaseUrl = apiUrl;
  
  // Remove /api suffix if present
  if (wsBaseUrl.endsWith('/api')) {
    wsBaseUrl = wsBaseUrl.slice(0, -4); // Remove '/api'
  } else if (wsBaseUrl.endsWith('/api/')) {
    wsBaseUrl = wsBaseUrl.slice(0, -5); // Remove '/api/'
  }
  
  // Convert http/https to ws/wss
  if (wsBaseUrl.startsWith('http://')) {
    wsBaseUrl = wsBaseUrl.replace('http://', 'ws://');
  } else if (wsBaseUrl.startsWith('https://')) {
    wsBaseUrl = wsBaseUrl.replace('https://', 'wss://');
  } else if (!wsBaseUrl.startsWith('ws://') && !wsBaseUrl.startsWith('wss://')) {
    // If no protocol, assume ws://
    wsBaseUrl = `ws://${wsBaseUrl}`;
  }
  
  // Remove trailing slash
  wsBaseUrl = wsBaseUrl.replace(/\/$/, '');
  
  // Construct WebSocket URL
  const wsUrl = `${wsBaseUrl}/ws`;
  
  if (process.env.NODE_ENV === 'development') {
    console.log('WebSocket URL constructed:', wsUrl);
  }
  
  const { isConnected } = useWebSocket(wsUrl, token, handleWebSocketMessage);

  // Check for notifications on mount and periodically (fallback if WebSocket fails)
  useEffect(() => {
    if (token) {
      fetchNotifications();
      // Poll every 30 seconds as fallback
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [token]);

  // Mark notification as read
  const markAsRead = async (messageId) => {
    try {
      await fetch(`${apiUrl}/notifications/read/${messageId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      // Refresh notifications
      fetchNotifications();
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      for (const notification of notifications) {
        await markAsRead(notification.id);
      }
      fetchNotifications();
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  // Handle notification click - navigate to chat
  const handleNotificationClick = (notification) => {
    // Mark as read
    markAsRead(notification.id);
    
    // Close dropdown
    setIsOpen(false);
    
    // Navigate to chat page
    navigate('/chat', { 
      state: { 
        highlightMessage: notification.id,
        scrollToProactive: true 
      } 
    });
  };

  // Load preferences on mount
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const response = await fetch(`${apiUrl}/notifications/preferences`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const data = await response.json();
          notificationPreferencesRef.current = data.preferences;
          localStorage.setItem('notificationPreferences', JSON.stringify(data.preferences));
        }
      } catch (error) {
        console.error('Error loading preferences:', error);
      }
    };

    if (token) {
      loadPreferences();
    }
  }, [token, apiUrl]);

  return (
    <div className="notification-bell-container">
      <button 
        className="notification-bell-button"
        onClick={() => {
          setIsOpen(!isOpen);
          setShowPreferences(false);
        }}
        aria-label="Notifications"
        title={`${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}`}
      >
        <svg 
          width="24" 
          height="24" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        
        {/* Red dot badge */}
        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}

        {/* WebSocket connection indicator */}
        {isConnected && (
          <span className="ws-indicator" title="Real-time updates connected"></span>
        )}
      </button>

      {/* Dropdown notification panel */}
      {isOpen && !showPreferences && (
        <div className="notification-dropdown">
          <div className="notification-header">
            <h3>Notifications</h3>
            <div className="header-actions">
              <button 
                className="settings-button"
                onClick={() => setShowPreferences(true)}
                title="Settings"
                aria-label="Notification settings"
              >
                ⚙️
              </button>
              {unreadCount > 0 && (
                <button 
                  className="mark-all-read"
                  onClick={markAllAsRead}
                >
                  Mark all read
                </button>
              )}
            </div>
          </div>

          <div className="notification-list">
            {loading ? (
              <div className="notification-loading">Loading...</div>
            ) : notifications.length === 0 ? (
              <div className="notification-empty">
                No new notifications
              </div>
            ) : (
              notifications.map((notification) => (
                <div 
                  key={notification.id} 
                  className="notification-item"
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="notification-content">
                    <p className="notification-message">
                      {notification.message}
                    </p>
                    <span className="notification-time">
                      {new Date(notification.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div className="notification-dot"></div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Preferences modal */}
      {showPreferences && (
        <NotificationPreferences
          apiUrl={apiUrl}
          token={token}
          onClose={() => {
            setShowPreferences(false);
            fetchNotifications(); // Refresh to get updated preferences
          }}
        />
      )}
    </div>
  );
};

export default NotificationBell;

