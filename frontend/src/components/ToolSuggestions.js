import React, { useState } from 'react';
import ToolDetailModal from './ToolDetailModal';
import './ToolSuggestions.css';

const ToolSuggestions = ({ tools, onToolComplete }) => {
  const [selectedTool, setSelectedTool] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!tools || tools.length === 0) {
    return null;
  }

  const handleTryIt = (tool) => {
    setSelectedTool(tool);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedTool(null);
  };

  return (
    <>
      <div className="tool-suggestions-container">
        <div className="tool-suggestions-header">
          <span className="tool-icon">🛠️</span>
          <h4>Suggested Tools for You</h4>
        </div>
        <div className="tool-suggestions-list">
          {tools.map((tool) => (
            <div key={tool.id} className="tool-suggestion-item">
              <div className="tool-content">
                <div className="tool-name">{tool.name}</div>
                <div className="tool-description">{tool.description}</div>
                <div className="tool-meta">
                  <span className="tool-category">{tool.category}</span>
                  <span className="tool-time">⏱️ {tool.estimated_time} min</span>
                  {tool.priority === 'high' && (
                    <span className="tool-priority">High Priority</span>
                  )}
                </div>
              </div>
              <button
                className="complete-tool-button"
                onClick={() => handleTryIt(tool)}
              >
                Try It
              </button>
            </div>
          ))}
        </div>
      </div>

      <ToolDetailModal
        tool={selectedTool}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </>
  );
};

export default ToolSuggestions;

