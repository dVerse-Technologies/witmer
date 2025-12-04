import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import ToolSuggestions from '../components/ToolSuggestions';
import ChatButtons from '../components/ChatButtons';
import './Chat.css';

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState('');
  const [audioMode, setAudioMode] = useState(false);
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSentiment, setFilterSentiment] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const followupTimersRef = useRef({}); // Track follow-up timers by message ID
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
      const params = {
        limit: 50
      };

      if (searchQuery) params.q = searchQuery;
      if (filterSentiment) params.sentiment = filterSentiment;
      if (filterStartDate) params.start_date = filterStartDate;
      if (filterEndDate) params.end_date = filterEndDate;

      const response = await axios.get(`${apiUrl}/chat/history`, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        params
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

  const handleSearch = (e) => {
    e.preventDefault();
    loadChatHistory();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setFilterSentiment('');
    setFilterStartDate('');
    setFilterEndDate('');
    // Reload history after clearing filters
    setTimeout(() => loadChatHistory(), 100);
  };

  useEffect(() => {
    loadChatHistory();
  }, [filterSentiment, filterStartDate, filterEndDate]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const audioChunks = [];

      recorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        await sendAudioMessage(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      setError('Microphone access denied. Please enable microphone permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && recording) {
      mediaRecorder.stop();
      setRecording(false);
      setMediaRecorder(null);
    }
  };

  const sendAudioMessage = async (audioBlob) => {
    try {
      setLoading(true);
      setError('');

      const formData = new FormData();
      formData.append('audio', audioBlob, 'audio.webm');

      const response = await axios.post(
        `${apiUrl}/audio-chat/message`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      // Add message to UI
      setMessages(prev => [...prev, {
        id: response.data.message.id,
        message: response.data.transcript,
        response: response.data.response,
        mood_score: parseFloat(response.data.mood?.mood_score) || null,
        sentiment: response.data.mood?.sentiment || 'neutral',
        timestamp: response.data.message.timestamp,
        interaction_mode: 'audio',
        audio_url: response.data.response_audio_url
      }]);
    } catch (error) {
      console.error('Error sending audio message:', error);
      setError('Failed to send audio message');
    } finally {
      setLoading(false);
    }
  };

  const toggleAudioMode = async () => {
    const newMode = !audioMode;
    setAudioMode(newMode);
    
    try {
      await axios.post(
        `${apiUrl}/audio-chat/switch-mode`,
        { mode: newMode ? 'audio' : 'text' },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
    } catch (error) {
      console.error('Error switching mode:', error);
    }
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

    // Check if this is a button action (don't show as user message if it is)
    const isActionMessage = userMessage.startsWith('[ACTION:');

    // Add user message to UI immediately (unless it's an action message)
    let tempUserMessage = null;
    if (!isActionMessage) {
      tempUserMessage = {
        id: Date.now(),
        message: userMessage,
        response: '',
        timestamp: new Date().toISOString(),
        isSending: true
      };
      setMessages(prev => [...prev, tempUserMessage]);
    }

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

      // Handle response - either update temp message or add new AI message
      if (!isActionMessage && tempUserMessage) {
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
              toolSuggestions: response.data.toolSuggestions || null,
              intent: response.data.intent || null,
              safety: response.data.safety || null,
              buttons: response.data.buttons || null,
              needs_followup: response.data.needs_followup || false,
              followup_delay: response.data.followup_delay || 20000,
              activity_tool_id: response.data.activity_tool_id || null
            };
            
            // Set up follow-up timer if needed
            if (response.data.needs_followup && response.data.followup_delay) {
              const messageId = response.data.message.id;
              const timer = setTimeout(() => {
                sendFollowUpMessage(messageId);
              }, response.data.followup_delay);
              followupTimersRef.current[messageId] = timer;
            }
          }
          return updated;
        });
      } else {
        // For action messages, just add the AI response
        setMessages(prev => [
          ...prev,
          {
            id: response.data.message.id,
            message: isActionMessage ? '' : userMessage,
            response: response.data.response,
            mood_score: parseFloat(response.data.mood?.mood_score) || null,
            sentiment: response.data.mood?.sentiment || 'neutral',
            timestamp: response.data.message.timestamp,
            toolSuggestions: response.data.toolSuggestions || null,
            intent: response.data.intent || null,
            safety: response.data.safety || null,
            buttons: response.data.buttons || null,
            needs_followup: response.data.needs_followup || false,
            followup_delay: response.data.followup_delay || 20000,
            activity_tool_id: response.data.activity_tool_id || null
          }
        ]);
        
        // Set up follow-up timer if needed
        if (response.data.needs_followup && response.data.followup_delay) {
          const messageId = response.data.message.id;
          const timer = setTimeout(() => {
            sendFollowUpMessage(messageId);
          }, response.data.followup_delay);
          followupTimersRef.current[messageId] = timer;
        }
      }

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
      if (tempUserMessage) {
        setMessages(prev => prev.filter(m => m.id !== tempUserMessage.id));
      }
      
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

  const handleButtonClick = async (actionMessage, button) => {
    // Disable buttons for this message
    setMessages(prev => prev.map(msg => {
      if (msg.buttons) {
        return { ...msg, buttonsDisabled: true };
      }
      return msg;
    }));

    // Send action message
    setInputMessage(actionMessage);
    // Trigger send
    const fakeEvent = { preventDefault: () => {} };
    await sendMessage(fakeEvent);
  };

  const sendFollowUpMessage = async (messageId) => {
    // Send follow-up message after activity delay
    const followUpText = "How do you feel now?";
    setLoading(true);
    
    try {
      const response = await axios.post(
        `${apiUrl}/chat/message`,
        { message: followUpText },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      // Add follow-up message to chat
      setMessages(prev => [
        ...prev,
        {
          id: response.data.message.id,
          message: followUpText,
          response: response.data.response,
          mood_score: parseFloat(response.data.mood?.mood_score) || null,
          sentiment: response.data.mood?.sentiment || 'neutral',
          timestamp: response.data.message.timestamp,
          toolSuggestions: response.data.toolSuggestions || null,
          intent: response.data.intent || null,
          safety: response.data.safety || null,
          buttons: response.data.buttons || null,
          isFollowUp: true
        }
      ]);

      // Clean up timer
      if (followupTimersRef.current[messageId]) {
        delete followupTimersRef.current[messageId];
      }
    } catch (error) {
      console.error('Error sending follow-up message:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-history-filters">
        <form onSubmit={handleSearch} className="search-form-inline">
          <input
            type="text"
            placeholder="Search chat history..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input-inline"
          />
          <button type="submit" className="search-button-inline">
            🔍
          </button>
        </form>
        <button
          className="filter-toggle-btn"
          onClick={() => setShowFilters(!showFilters)}
        >
          {showFilters ? '▼' : '▶'} Filters
        </button>
        {(searchQuery || filterSentiment || filterStartDate || filterEndDate) && (
          <button
            className="clear-filters-btn"
            onClick={handleClearFilters}
          >
            Clear
          </button>
        )}
      </div>

      {showFilters && (
        <div className="chat-filters-panel">
          <div className="filter-row">
            <label>Sentiment:</label>
            <select
              value={filterSentiment}
              onChange={(e) => setFilterSentiment(e.target.value)}
              className="filter-select"
            >
              <option value="">All</option>
              <option value="positive">Positive</option>
              <option value="neutral">Neutral</option>
              <option value="negative">Negative</option>
            </select>
          </div>
          <div className="filter-row">
            <label>Start Date:</label>
            <input
              type="date"
              value={filterStartDate}
              onChange={(e) => setFilterStartDate(e.target.value)}
              className="filter-date-input"
            />
          </div>
          <div className="filter-row">
            <label>End Date:</label>
            <input
              type="date"
              value={filterEndDate}
              onChange={(e) => setFilterEndDate(e.target.value)}
              className="filter-date-input"
            />
          </div>
        </div>
      )}
      <div className="chat-header">
        <h2>Chat with Mindn</h2>
        <p className="chat-subtitle">Your AI Productivity Mentor</p>
        <div className="mode-toggle">
          <button
            className={`mode-btn ${!audioMode ? 'active' : ''}`}
            onClick={() => !audioMode || toggleAudioMode()}
          >
            💬 Text
          </button>
          <button
            className={`mode-btn ${audioMode ? 'active' : ''}`}
            onClick={() => audioMode || toggleAudioMode()}
          >
            🎤 Audio
          </button>
        </div>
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
                    {msg.safety && msg.safety.riskLevel !== 'low' && (
                      <div className="safety-warning" style={{
                        marginTop: '8px',
                        padding: '8px',
                        background: msg.safety.riskLevel === 'critical' ? '#ffe6e6' : '#fff3cd',
                        borderRadius: '4px',
                        fontSize: '0.85em',
                        border: `1px solid ${msg.safety.riskLevel === 'critical' ? '#ff9999' : '#ffcc00'}`
                      }}>
                        <strong>⚠️ Safety Notice:</strong>
                        {msg.safety.resources && msg.safety.resources.message && (
                          <div style={{ marginTop: '4px' }}>{msg.safety.resources.message}</div>
                        )}
                        {msg.safety.resources && msg.safety.resources.resources && msg.safety.resources.resources.length > 0 && (
                          <div style={{ marginTop: '4px' }}>
                            <strong>Resources:</strong>
                            <ul style={{ margin: '4px 0', paddingLeft: '20px' }}>
                              {msg.safety.resources.resources.map((resource, idx) => (
                                <li key={idx}>{resource}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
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
                    {msg.buttons && msg.buttons.length > 0 && (
                      <ChatButtons
                        buttons={msg.buttons}
                        onButtonClick={handleButtonClick}
                        disabled={msg.buttonsDisabled || false}
                      />
                    )}
                    {msg.isFollowUp && (
                      <div className="followup-indicator" style={{
                        fontSize: '0.75em',
                        color: '#666',
                        marginTop: '4px',
                        fontStyle: 'italic'
                      }}>
                        Follow-up check-in
                      </div>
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

      {audioMode ? (
        <div className="audio-input-container">
          {!recording ? (
            <button
              className="record-button"
              onClick={startRecording}
              disabled={loading}
            >
              🎤 Start Recording
            </button>
          ) : (
            <div className="recording-controls">
              <button
                className="stop-button"
                onClick={stopRecording}
              >
                ⏹ Stop & Send
              </button>
              <span className="recording-indicator">● Recording...</span>
            </div>
          )}
        </div>
      ) : (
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
      )}
    </div>
  );
};

export default Chat;

