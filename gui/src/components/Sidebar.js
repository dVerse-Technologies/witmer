import React from 'react';
import './Sidebar.css';

const Sidebar = ({ isOpen, onClose, conversationInfo }) => {
  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}
      <div className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h3>Conversation Insights</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <div className="sidebar-content">
          <div className="insight-card">
            <div className="insight-label">Current Zone</div>
            <div className={`insight-value zone-value ${conversationInfo.zone ? 'active' : ''}`}>
              {conversationInfo.zone || '-'}
            </div>
          </div>
          <div className="insight-card">
            <div className="insight-label">Detected Mood</div>
            <div className={`insight-value mood-value ${conversationInfo.mood ? 'active' : ''}`}>
              {conversationInfo.mood || '-'}
            </div>
          </div>
          <div className="insight-card">
            <div className="insight-label">Conversation Stage</div>
            <div className={`insight-value stage-value ${conversationInfo.stage ? 'active' : ''}`}>
              {conversationInfo.stage || '-'}
            </div>
          </div>
          {conversationInfo.linkUrl && (
            <div className="insight-card">
              <div className="insight-label">Resource Available</div>
              <a 
                href={conversationInfo.linkUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="resource-link"
              >
                <span>{conversationInfo.linkType === 'mind_gym' ? 'Open Mind Gym' : 'Open Mind-N App'}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                  <polyline points="15 3 21 3 21 9"></polyline>
                  <line x1="10" y1="14" x2="21" y2="3"></line>
                </svg>
              </a>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Sidebar;

