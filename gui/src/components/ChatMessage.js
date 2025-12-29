import React from 'react';
import './ChatMessage.css';

const ChatMessage = ({ message }) => {
  const isUser = message.role === 'user';
  const isError = message.isError;

  return (
    <div className={`message ${isUser ? 'user' : 'bot'}`}>
      <div className={`message-content ${isError ? 'error' : ''}`}>
        <div className="message-text">{message.content}</div>
        
        {message.metadata && (
          <div className="message-metadata">
            {message.metadata.zone && (
              <span className="meta-badge zone">{message.metadata.zone}</span>
            )}
            {message.metadata.mood && (
              <span className="meta-badge mood">{message.metadata.mood}</span>
            )}
            {message.metadata.stage && (
              <span className="meta-badge stage">{message.metadata.stage}</span>
            )}
          </div>
        )}

        {message.metadata?.linkUrl && (
          <a 
            href={message.metadata.linkUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="resource-link"
          >
            <span>{message.metadata.linkType === 'mind_gym' ? 'Open Mind Gym' : 'Open Mind-N App'}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
          </a>
        )}
      </div>
    </div>
  );
};

export default ChatMessage;


