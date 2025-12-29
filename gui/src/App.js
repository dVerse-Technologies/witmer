import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';
import ProfileModal from './components/ProfileModal';
import AuthModal from './components/AuthModal';
import AdminPanel from './components/AdminPanel';
import TrackingPanel from './components/TrackingPanel';

// Use relative URL in development (proxied), or full URL if needed
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:7005';

function App() {
  const [messages, setMessages] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(true);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [trackingPanelOpen, setTrackingPanelOpen] = useState(false);
  const [userRole, setUserRole] = useState('user');
  const [userToken, setUserToken] = useState(null);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Check for stored authentication
    const storedToken = localStorage.getItem('authToken');
    const storedUserId = localStorage.getItem('userId');
    const storedRole = localStorage.getItem('userRole');
    
    if (storedToken && storedUserId) {
      setUserToken(storedToken);
      setCurrentUserId(storedUserId);
      setUserRole(storedRole || 'user');
      setIsAuthenticated(true);
      setAuthModalOpen(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && currentUserId) {
      loadConversationHistory();
    }
  }, [currentUserId, isAuthenticated]);

  const loadConversationHistory = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/history/${currentUserId}`);
      if (response.ok) {
        const data = await response.json();
        if (data.messages && data.messages.length > 0) {
          const formattedMessages = data.messages.map(msg => ({
            role: msg.role || 'bot',
            content: msg.content || '',
            timestamp: msg.timestamp || new Date().toISOString()
          }));
          setMessages(formattedMessages);
        }
      }
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  const sendMessage = async (messageText) => {
    if (!messageText.trim() || isLoading) return;

    // Add user message immediately
    const userMessage = {
      role: 'user',
      content: messageText,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userToken}`
        },
        body: JSON.stringify({
          message: messageText,
          user_id: currentUserId
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      // Add bot response
      const botMessage = {
        role: 'bot',
        content: data.response,
        timestamp: new Date().toISOString(),
        metadata: {
          zone: data.zone,
          mood: data.mood,
          stage: data.conversation_stage,
          linkUrl: data.link_url,
          linkType: data.link_type
        }
      };
      setMessages(prev => [...prev, botMessage]);

      // Track activity
      trackActivity('message_sent', {
        zone: data.zone,
        mood: data.mood,
        message_length: messageText.length
      });

    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = {
        role: 'bot',
        content: `Sorry, I encountered an error: ${error.message}`,
        timestamp: new Date().toISOString(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = async () => {
    if (!window.confirm('Are you sure you want to clear the chat history?')) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/history/${currentUserId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${userToken}`
        }
      });

      if (response.ok) {
        setMessages([]);
        trackActivity('chat_cleared', {});
      }
    } catch (error) {
      console.error('Error clearing chat:', error);
      alert('Failed to clear chat history');
    }
  };

  const trackActivity = async (activityType, metadata) => {
    if (!currentUserId || !isAuthenticated) return;
    
    try {
      await fetch(`${API_BASE_URL}/tracking/activity`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userToken}`
        },
        body: JSON.stringify({
          user_id: currentUserId,
          activity_type: activityType,
          metadata: metadata,
          timestamp: new Date().toISOString()
        })
      });
    } catch (error) {
      console.error('Error tracking activity:', error);
    }
  };

  const handleAuthSuccess = (token, userId, role) => {
    setUserToken(token);
    setCurrentUserId(userId);
    setUserRole(role);
    setIsAuthenticated(true);
    setAuthModalOpen(false);
    localStorage.setItem('authToken', token);
    localStorage.setItem('userId', userId);
    localStorage.setItem('userRole', role);
  };

  const handleLogout = () => {
    setUserToken(null);
    setCurrentUserId(null);
    setUserRole('user');
    setIsAuthenticated(false);
    setMessages([]);
    setAuthModalOpen(true);
    localStorage.removeItem('authToken');
    localStorage.removeItem('userId');
    localStorage.removeItem('userRole');
  };

  const updateUserId = (newUserId) => {
    setCurrentUserId(newUserId);
    setMessages([]);
    setProfileModalOpen(false);
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">🧠</span>
            <div className="logo-text">
              <h1>Mind Zone</h1>
              <span className="tagline">AI Wellness Assistant</span>
            </div>
          </div>
          <div className="header-actions">
            {isAuthenticated && (
              <>
                <button 
                  className="icon-btn" 
                  onClick={() => setTrackingPanelOpen(!trackingPanelOpen)}
                  title="Tracking & Analytics"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="20" x2="18" y2="10"></line>
                    <line x1="12" y1="20" x2="12" y2="4"></line>
                    <line x1="6" y1="20" x2="6" y2="14"></line>
                  </svg>
                </button>
                {userRole === 'admin' && (
                  <button 
                    className="icon-btn" 
                    onClick={() => setAdminPanelOpen(!adminPanelOpen)}
                    title="Admin Panel"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="7" height="7"></rect>
                      <rect x="14" y="3" width="7" height="7"></rect>
                      <rect x="14" y="14" width="7" height="7"></rect>
                      <rect x="3" y="14" width="7" height="7"></rect>
                    </svg>
                  </button>
                )}
                <button 
                  className="icon-btn" 
                  onClick={() => setProfileModalOpen(true)}
                  title="User Profile"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                  </svg>
                </button>
                <button className="btn-clear" onClick={clearChat}>
                  Clear Chat
                </button>
                <button className="btn-secondary" onClick={handleLogout}>
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="app-body">
        {/* Chat Area */}
        <div className="chat-area">
          <div ref={chatContainerRef} className="chat-messages">
            {messages.length === 0 ? (
              <div className="welcome-screen">
                <div className="welcome-icon">✨</div>
                <h2>Welcome to Mind Zone</h2>
                <p>Your AI-powered mental wellness assistant</p>
                <div className="welcome-features">
                  <div className="feature">💪 Resilience</div>
                  <div className="feature">🎨 Creativity</div>
                  <div className="feature">🎯 Focus</div>
                  <div className="feature">🤝 Synergy</div>
                </div>
                <p className="welcome-cta">How can I assist you today?</p>
              </div>
            ) : (
              messages.map((message, index) => (
                <ChatMessage key={index} message={message} />
              ))
            )}
            {isLoading && (
              <div className="message bot">
                <div className="message-content">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <ChatInput onSendMessage={sendMessage} disabled={isLoading} />
        </div>

        {/* Admin Panel */}
        {userRole === 'admin' && (
          <AdminPanel
            isOpen={adminPanelOpen}
            onClose={() => setAdminPanelOpen(false)}
            apiUrl={API_BASE_URL}
            token={userToken}
          />
        )}

        {/* Tracking Panel */}
        <TrackingPanel
          isOpen={trackingPanelOpen}
          onClose={() => setTrackingPanelOpen(false)}
          apiUrl={API_BASE_URL}
          userId={currentUserId}
          token={userToken}
        />
      </div>

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {}}
        onAuthSuccess={handleAuthSuccess}
        apiUrl={API_BASE_URL}
      />

      {/* Profile Modal */}
      {isAuthenticated && (
        <ProfileModal
          isOpen={profileModalOpen}
          onClose={() => setProfileModalOpen(false)}
          currentUserId={currentUserId}
          onUpdateUserId={updateUserId}
          apiUrl={API_BASE_URL}
          token={userToken}
        />
      )}
    </div>
  );
}

export default App;

