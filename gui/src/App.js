import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';
import Sidebar from './components/Sidebar';
import ProfileModal from './components/ProfileModal';

// Use relative URL in development (proxied), or full URL if needed
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:7005';

function App() {
  const [messages, setMessages] = useState([]);
  const [currentUserId, setCurrentUserId] = useState('default');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [conversationInfo, setConversationInfo] = useState({
    zone: null,
    mood: null,
    stage: null,
    linkUrl: null,
    linkType: null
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
    loadConversationHistory();
  }, [currentUserId]);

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

      // Update conversation info
      setConversationInfo({
        zone: data.zone,
        mood: data.mood,
        stage: data.conversation_stage,
        linkUrl: data.link_url,
        linkType: data.link_type
      });

      // Auto-open sidebar if zone detected
      if (data.zone && !sidebarOpen) {
        setSidebarOpen(true);
      }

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
        method: 'DELETE'
      });

      if (response.ok) {
        setMessages([]);
        setConversationInfo({
          zone: null,
          mood: null,
          stage: null,
          linkUrl: null,
          linkType: null
        });
      }
    } catch (error) {
      console.error('Error clearing chat:', error);
      alert('Failed to clear chat history');
    }
  };

  const updateUserId = (newUserId) => {
    setCurrentUserId(newUserId);
    setMessages([]);
    setConversationInfo({
      zone: null,
      mood: null,
      stage: null,
      linkUrl: null,
      linkType: null
    });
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
            <button 
              className="icon-btn" 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              title="Conversation Info"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
              </svg>
            </button>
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

        {/* Sidebar */}
        <Sidebar 
          isOpen={sidebarOpen} 
          onClose={() => setSidebarOpen(false)}
          conversationInfo={conversationInfo}
        />
      </div>

      {/* Profile Modal */}
      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        currentUserId={currentUserId}
        onUpdateUserId={updateUserId}
      />
    </div>
  );
}

export default App;

