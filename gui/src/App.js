import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';
import ProfileModal from './components/ProfileModal';
import AuthModal from './components/AuthModal';
import AdminPanel from './components/AdminPanel';
import TrackingPanel from './components/TrackingPanel';
import Calendar from './components/Calendar';
import TeamAdminPanel from './components/TeamAdminPanel';

// Use full URL - CORS is configured on backend to allow localhost:3000
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

function App() {
  const [messages, setMessages] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(true);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [trackingPanelOpen, setTrackingPanelOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [teamAdminPanelOpen, setTeamAdminPanelOpen] = useState(false);
  const [userRole, setUserRole] = useState('user');
  const [userToken, setUserToken] = useState(null);
  // User data from chat endpoint (single source of truth)
  const [userData, setUserData] = useState({
    activities: [],
    habits: [],
    calendarEvents: [],
    userProfile: {},
    zonePreferences: {},
    conversationHistory: [],
    insights: null,
    google_calendar_connected: false
  });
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
      // Load initial data by sending a greeting message
      loadInitialData();
    }
    
    // Check for Google OAuth callback
    const urlParams = new URLSearchParams(window.location.search);
    const googleAuth = urlParams.get('google_auth');
    if (googleAuth === 'success') {
      alert('Google Calendar connected successfully!');
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (googleAuth === 'error') {
      const message = urlParams.get('message') || 'Failed to connect Google Calendar';
      alert(`Error: ${message}`);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [currentUserId, isAuthenticated]);

  const loadInitialData = async () => {
    // Send a greeting to get all user data from chat endpoint
    try {
      const headers = {
        'Content-Type': 'application/json'
      };
      if (userToken) {
        headers['Authorization'] = `Bearer ${userToken}`;
      }

      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          message: "Hello",
          user_id: currentUserId
        })
      });

      if (response.ok) {
        const data = await response.json();
        // Update user data from chat response
        updateUserDataFromChatResponse(data);
        
        // Load conversation history from the response
        if (data.conversation_history && data.conversation_history.length > 0) {
          const formattedMessages = data.conversation_history.map(msg => ({
            role: msg.role || 'bot',
            content: msg.content || '',
            timestamp: msg.timestamp || new Date().toISOString(),
            metadata: typeof msg.metadata === 'string' ? JSON.parse(msg.metadata || '{}') : (msg.metadata || {})
          }));
          setMessages(formattedMessages);
        }
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
    }
  };

  const updateUserDataFromChatResponse = (data) => {
    // Update all user data from chat endpoint response
    setUserData({
      activities: data.activities || [],
      habits: data.habits || [],
      calendarEvents: data.calendar_events || [],
      userProfile: data.user_profile || {},
      zonePreferences: data.zone_preferences || {},
      conversationHistory: data.conversation_history || [],
      insights: data.insights || null,
      google_calendar_connected: data.google_calendar_connected || false
    });
  };

  const sendMessage = async (messageText) => {
    if (!messageText.trim() || isLoading) return;

    // Ensure we have a user_id
    if (!currentUserId) {
      const errorMessage = {
        role: 'bot',
        content: 'Please sign in first to use the chatbot.',
        timestamp: new Date().toISOString(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
      return;
    }

    // Add user message immediately
    const userMessage = {
      role: 'user',
      content: messageText,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      // Build headers
      const headers = {
        'Content-Type': 'application/json'
      };
      
      // Add authorization header only if token exists
      if (userToken) {
        headers['Authorization'] = `Bearer ${userToken}`;
      }

      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          message: messageText,
          user_id: currentUserId || 'default'
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
      }

      const data = await response.json();
      
      // Update user data from chat response (single source of truth)
      updateUserDataFromChatResponse(data);
      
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
          linkType: data.link_type,
          actionButtons: data.action_buttons,
          activityUrl: data.activity_url
        }
      };
      setMessages(prev => [...prev, botMessage]);

    } catch (error) {
      console.error('Error sending message:', error);
      
      // Provide more helpful error messages
      let errorContent = 'Sorry, I encountered an error. ';
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        errorContent += 'Unable to connect to the server. Please make sure the backend server is running on http://localhost:8000';
      } else if (error.message.includes('401') || error.message.includes('403')) {
        errorContent += 'Authentication error. Please sign in again.';
      } else {
        errorContent += error.message;
      }
      
      const errorMessage = {
        role: 'bot',
        content: errorContent,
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
        // Reload data from chat endpoint
        loadInitialData();
      }
    } catch (error) {
      console.error('Error clearing chat:', error);
      alert('Failed to clear chat history');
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

  const handleButtonClick = async (button, message) => {
    if (!currentUserId) return;

    try {
      setIsLoading(true);

      // Prepare headers
      const headers = {
        'Content-Type': 'application/json'
      };
      
      // Add authorization header only if token exists
      if (userToken) {
        headers['Authorization'] = `Bearer ${userToken}`;
      }

      // Send button action to backend
      const response = await fetch(`${API_BASE_URL}/chat/button-action`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          user_id: currentUserId,
          button_action: button.action,
          button_value: button.value,
          zone: message.metadata?.zone,
          activity_url: message.metadata?.activityUrl || button.value
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Update user data from chat response
      updateUserDataFromChatResponse(data);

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
          linkType: data.link_type,
          actionButtons: data.action_buttons,
          activityUrl: data.activity_url
        }
      };
      setMessages(prev => [...prev, botMessage]);

      // If redirecting to activity, open in new tab
      if (button.action === 'redirect_to_activity' && button.value) {
        window.open(button.value, '_blank');
      }

    } catch (error) {
      console.error('Error handling button click:', error);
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
                  onClick={() => setCalendarOpen(!calendarOpen)}
                  title="Calendar & Events"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                </button>
                <button 
                  className="icon-btn" 
                  onClick={() => setTrackingPanelOpen(!trackingPanelOpen)}
                  title="Your Zone"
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
                {(userRole === 'ceo' || userRole === 'manager' || userRole === 'team_lead') && (
                  <button 
                    className="icon-btn" 
                    onClick={() => setTeamAdminPanelOpen(!teamAdminPanelOpen)}
                    title="Team Admin Panel"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                      <circle cx="9" cy="7" r="4"></circle>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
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
                <ChatMessage 
                  key={index} 
                  message={message} 
                  onButtonClick={handleButtonClick}
                />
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
          userRole={userRole}
          userData={userData}
          onRefresh={loadInitialData}
        />

        {/* Calendar Panel */}
        <Calendar
          isOpen={calendarOpen}
          onClose={() => setCalendarOpen(false)}
          apiUrl={API_BASE_URL}
          userId={currentUserId}
          token={userToken}
          userData={userData}
          onRefresh={loadInitialData}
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
          userRole={userRole}
          userData={userData}
        />
      )}

      {/* Team Admin Panel */}
      {isAuthenticated && (
        <TeamAdminPanel
          isOpen={teamAdminPanelOpen}
          onClose={() => setTeamAdminPanelOpen(false)}
          apiUrl={API_BASE_URL}
          userId={currentUserId}
          token={userToken}
          userRole={userRole}
        />
      )}
    </div>
  );
}

export default App;

