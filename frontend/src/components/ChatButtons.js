import React from 'react';
import './ChatButtons.css';

const ChatButtons = ({ buttons, onButtonClick, disabled = false }) => {
  if (!buttons || buttons.length === 0) {
    return null;
  }

  const handleClick = (button) => {
    if (disabled) return;
    
    // Send action message to backend
    const actionMessage = button.tool 
      ? `[ACTION:${button.action}:${button.tool.id}]`
      : `[ACTION:${button.action}]`;
    
    onButtonClick(actionMessage, button);
  };

  return (
    <div className="chat-buttons-container">
      {buttons.map((button, index) => (
        <button
          key={index}
          className={`chat-button chat-button-${button.type || 'default'}`}
          onClick={() => handleClick(button)}
          disabled={disabled}
        >
          {button.label}
        </button>
      ))}
    </div>
  );
};

export default ChatButtons;

