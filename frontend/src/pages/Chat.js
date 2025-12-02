import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import ToolSuggestions from '../components/ToolSuggestions';
import './Chat.css';

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const { token } = useAuth();
  const location = useLocation();
  const highlightMessageId = location.state?.highlightMessage;
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  useEffect(() => {
    loadChatHistory();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (highlightMessageId) {
      setTimeout(() => {
        const element = document.getElementById(`message-${highlightMessageId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          element.classList.add('highlight-message');
          setTimeout(() => {
            element.classList.remove('highlight-message');
          }, 2000);
        }
      }, 500);
    }
  }, [highlightMessageId, messages]);

  const loadChatHistory = async () => {
    try {
      setLoadingHistory(true);
      const response = await axios.get(`${apiUrl}/chat/history`, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        params: {
          limit: 50
        }
      });

      if (response.data.messages) {
        // Ensure mood_score is a number
        const processedMessages = response.data.messages.map(msg => ({
          ...msg,
          mood_score: msg.mood_score ? parseFloat(msg.mood_score) : null,
          sentiment: msg.sentiment || 'neutral'
        }));
        setMessages(processedMessages);
      }
    } catch (error) {
      console.error('Error loading chat history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || loading) return;

    // Check if token is available
    if (!token) {
      setError('You are not logged in. Please log in again.');
      return;
    }

    const userMessage = inputMessage.trim();
    setInputMessage('');
    setLoading(true);
    setError(''); // Clear any previous errors

    // Add user message to UI immediately
    const tempUserMessage = {
      id: Date.now(),
      message: userMessage,
      response: '',
      timestamp: new Date().toISOString(),
      isSending: true
    };
    setMessages(prev => [...prev, tempUserMessage]);

    try {
      const response = await axios.post(
        `${apiUrl}/chat/message`,
        { message: userMessage },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      // Replace temp message with actual response
      setMessages(prev => {
        const updated = [...prev];
        const tempIndex = updated.findIndex(m => m.id === tempUserMessage.id);
        if (tempIndex !== -1) {
          updated[tempIndex] = {
            id: response.data.message.id,
            message: userMessage,
            response: response.data.response,
            mood_score: parseFloat(response.data.mood?.mood_score) || null,
            sentiment: response.data.mood?.sentiment || 'neutral',
            timestamp: response.data.message.timestamp,
            toolSuggestions: response.data.toolSuggestions || null
          };
        }
        return updated;
      });

      // Don't reload history - it resets the conversation
      // The message is already added to the UI above
    } catch (error) {
      console.error('Error sending message:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText
      });
      
      // Remove temp message on error
      setMessages(prev => prev.filter(m => m.id !== tempUserMessage.id));
      
      // Show more detailed error message
      let errorMessage = 'Failed to send message. Please try again.';
      
      if (error.response) {
        // Server responded with error
        if (error.response.data?.error) {
          errorMessage = error.response.data.error;
        } else if (error.response.data?.message) {
          errorMessage = error.response.data.message;
        } else {
          errorMessage = `Server error (${error.response.status}): ${error.response.statusText || 'Unknown error'}`;
        }
      } else if (error.request) {
        // Request was made but no response received
        errorMessage = 'Cannot connect to server. Please check if the backend is running on http://localhost:3001';
      } else {
        // Something else happened
        errorMessage = error.message || 'An unexpected error occurred';
      }
      
      // Set error state to display in UI
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <h2>Chat with Mindn</h2>
        <p className="chat-subtitle">Your AI Mental Health & Productivity Mentor</p>
      </div>

      <div className="chat-messages" ref={chatContainerRef}>
        {loadingHistory ? (
          <div className="loading-messages">Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="empty-chat">
            <p>Start a conversation with your mentor!</p>
            <p className="empty-hint">Share how you're feeling or ask for help.</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              id={`message-${msg.id}`}
              className={`message-wrapper ${msg.message === '[PROACTIVE]' ? 'proactive-message' : ''}`}
            >
              {msg.message === '[PROACTIVE]' && (
                <div className="proactive-badge">Proactive Message</div>
              )}
              {msg.message && msg.message !== '[PROACTIVE]' && (
                <div className="message user-message">
                  <div className="message-content">{msg.message}</div>
                  <div className="message-time">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              )}
              {msg.response && (
                <div className="message ai-message">
                  <div className="message-avatar">M</div>
                  <div className="message-content-wrapper">
                    <div className="message-content">{msg.response}</div>
                    {msg.mood_score && (
                      <div className="mood-indicator">
                        Mood: {parseFloat(msg.mood_score || 0).toFixed(1)}/10 ({msg.sentiment || 'neutral'})
                      </div>
                    )}
                    {msg.toolSuggestions && msg.toolSuggestions.length > 0 && (
                      <ToolSuggestions 
                        tools={msg.toolSuggestions}
                        onToolComplete={(toolId) => {
                          // Remove tool suggestions after completion
                          setMessages(prev => prev.map(m => 
                            m.id === msg.id 
                              ? { ...m, toolSuggestions: m.toolSuggestions?.filter(t => t.id !== toolId) }
                              : m
                          ));
                        }}
                      />
                    )}
                    <div className="message-time">
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              )}
              {msg.isSending && (
                <div className="message ai-message">
                  <div className="message-avatar">M</div>
                  <div className="message-content-wrapper">
                    <div className="typing-indicator">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {error && (
        <div className="chat-error-message">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
          <button 
            className="error-dismiss" 
            onClick={() => setError('')}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      <form className="chat-input-form" onSubmit={sendMessage}>
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Type your message..."
          className="chat-input"
          disabled={loading}
        />
        <button
          type="submit"
          className="send-button"
          disabled={loading || !inputMessage.trim()}
        >
          {loading ? 'Sending...' : 'Send'}
        </button>
      </form>
    </div>
  );
};

export default Chat;

