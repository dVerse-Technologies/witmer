import React from 'react';
import './ChatMessage.css';

const ChatMessage = ({ message, onButtonClick }) => {
  const isUser = message.role === 'user';
  const isError = message.isError;

  const handleButtonClick = async (button) => {
    if (onButtonClick) {
      await onButtonClick(button, message);
    }
  };

  return (
    <div className={`message ${isUser ? 'user' : 'bot'}`}>
      <div className={`message-content ${isError ? 'error' : ''}`}>
        <div className="message-text">{message.content}</div>

        {/* Action Buttons */}
        {message.metadata?.actionButtons && message.metadata.actionButtons.length > 0 && (
          <div className="action-buttons">
            {message.metadata.actionButtons.map((button, index) => (
              <button
                key={index}
                className={`action-button ${button.action === 'accept_intervention' || button.action === 'redirect_to_activity' ? 'primary' : 'secondary'}`}
                onClick={() => handleButtonClick(button)}
              >
                {button.label}
              </button>
            ))}
          </div>
        )}

        {message.metadata?.linkUrl && !message.metadata?.actionButtons && (
          <a 
            href={message.metadata.linkUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="resource-link"
          >
            <span>{message.metadata.linkType === 'mind_gym' ? 'Open Mind Gym' : message.metadata.linkType === 'activity' ? 'Open Activity' : 'Open Mind-N App'}</span>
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



