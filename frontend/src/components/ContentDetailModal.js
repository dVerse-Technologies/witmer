import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './ContentDetailModal.css';

const ContentDetailModal = ({ content, isOpen, onClose, onSchedule }) => {
  const { token } = useAuth();
  const [isFavoriting, setIsFavoriting] = useState(false);
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  if (!isOpen || !content) return null;

  const handleFavoriteToggle = async () => {
    if (isFavoriting) return;

    try {
      setIsFavoriting(true);
      if (content.is_favorite) {
        await axios.delete(
          `${apiUrl}/favorites/${content.content_type}/${content.id}`,
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
      } else {
        await axios.post(
          `${apiUrl}/favorites`,
          {
            content_type: content.content_type,
            content_id: content.id
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
      }
      // Update local state
      content.is_favorite = !content.is_favorite;
    } catch (error) {
      console.error('Error toggling favorite:', error);
    } finally {
      setIsFavoriting(false);
    }
  };

  const handleSchedule = () => {
    if (onSchedule) {
      onSchedule(content);
    }
  };

  const getContentTypeIcon = (type) => {
    switch (type) {
      case 'program':
        return '📚';
      case 'masterclass':
        return '🎓';
      case 'tool':
        return '🛠️';
      case 'micro_habit':
        return '💫';
      default:
        return '📄';
    }
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'beginner':
        return '#4caf50';
      case 'intermediate':
        return '#ff9800';
      case 'advanced':
        return '#f44336';
      default:
        return '#757575';
    }
  };

  return (
    <div className="content-modal-overlay" onClick={onClose}>
      <div className="content-modal" onClick={(e) => e.stopPropagation()}>
        <button className="content-modal-close" onClick={onClose}>
          ✕
        </button>

        <div className="content-modal-header">
          <div className="content-modal-type">
            <span className="content-type-icon-large">
              {getContentTypeIcon(content.content_type)}
            </span>
            <div>
              <span className="content-type-text-large">
                {content.content_type}
              </span>
              {content.is_scheduled && (
                <span className="scheduled-badge-large" title="Scheduled">
                  📅 Scheduled
                </span>
              )}
            </div>
          </div>
        </div>

        <h2 className="content-modal-title">{content.title}</h2>

        <div className="content-modal-meta">
          {content.category && (
            <span className="category-badge-large">{content.category}</span>
          )}
          {content.difficulty_level && (
            <span
              className="difficulty-badge-large"
              style={{ color: getDifficultyColor(content.difficulty_level) }}
            >
              {content.difficulty_level}
            </span>
          )}
          {content.duration_minutes && (
            <span className="duration-badge-large">
              ⏱️ {content.duration_minutes} minutes
            </span>
          )}
        </div>

        {content.description && (
          <div className="content-modal-description">
            <h3>Description</h3>
            <p>{content.description}</p>
          </div>
        )}

        {content.tags && content.tags.length > 0 && (
          <div className="content-modal-tags">
            <h3>Tags</h3>
            <div className="tags-container">
              {content.tags.map((tag, index) => (
                <span key={index} className="tag-large">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {content.content_data && Object.keys(content.content_data).length > 0 && (
          <div className="content-modal-content">
            <h3>Content Details</h3>
            {content.content_data.sections && (
              <div className="sections-list">
                {content.content_data.sections.map((section, index) => (
                  <div key={index} className="section-item">
                    <h4>{section.title || `Section ${index + 1}`}</h4>
                    {section.description && <p>{section.description}</p>}
                    {section.duration && (
                      <span className="section-duration">
                        Duration: {section.duration} min
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {content.related_content && content.related_content.length > 0 && (
          <div className="content-modal-related">
            <h3>Related Content</h3>
            <div className="related-content-list">
              {content.related_content.map((item) => (
                <div key={item.id} className="related-item">
                  <span className="related-icon">
                    {getContentTypeIcon(item.content_type)}
                  </span>
                  <div>
                    <div className="related-title">{item.title}</div>
                    <div className="related-meta">
                      {item.category} • {item.duration_minutes} min
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="content-modal-actions">
          <button
            className={`favorite-btn-large ${content.is_favorite ? 'active' : ''}`}
            onClick={handleFavoriteToggle}
            disabled={isFavoriting}
          >
            {content.is_favorite ? '⭐ Remove from Favorites' : '☆ Add to Favorites'}
          </button>
          <button
            className="schedule-btn-large"
            onClick={handleSchedule}
          >
            📅 Schedule
          </button>
          <button className="start-btn-large">
            Start {content.content_type === 'program' ? 'Program' : content.content_type === 'masterclass' ? 'Masterclass' : 'Tool'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ContentDetailModal;

