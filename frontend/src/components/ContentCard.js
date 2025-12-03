import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './ContentCard.css';

const ContentCard = ({ content, onFavoriteToggle, onSchedule, onView }) => {
  const { token } = useAuth();
  const [isFavoriting, setIsFavoriting] = useState(false);
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  const handleFavoriteToggle = async (e) => {
    e.stopPropagation();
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
      if (onFavoriteToggle) {
        onFavoriteToggle(content.id, !content.is_favorite);
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
    } finally {
      setIsFavoriting(false);
    }
  };

  const handleSchedule = (e) => {
    e.stopPropagation();
    if (onSchedule) {
      onSchedule(content);
    }
  };

  const handleView = () => {
    if (onView) {
      onView(content);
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
    <div className="content-card" onClick={handleView}>
      <div className="content-card-header">
        <div className="content-type-badge">
          <span className="content-type-icon">{getContentTypeIcon(content.content_type)}</span>
          <span className="content-type-text">{content.content_type}</span>
        </div>
        {content.is_scheduled && (
          <span className="scheduled-badge" title="Scheduled">
            📅
          </span>
        )}
      </div>

      <h3 className="content-card-title">{content.title}</h3>
      
      {content.description && (
        <p className="content-card-description">
          {content.description.length > 150
            ? `${content.description.substring(0, 150)}...`
            : content.description}
        </p>
      )}

      <div className="content-card-meta">
        {content.category && (
          <span className="category-badge">{content.category}</span>
        )}
        {content.difficulty_level && (
          <span
            className="difficulty-badge"
            style={{ color: getDifficultyColor(content.difficulty_level) }}
          >
            {content.difficulty_level}
          </span>
        )}
        {content.duration_minutes && (
          <span className="duration-badge">
            ⏱️ {content.duration_minutes} min
          </span>
        )}
      </div>

      {content.tags && content.tags.length > 0 && (
        <div className="content-card-tags">
          {content.tags.slice(0, 3).map((tag, index) => (
            <span key={index} className="tag">
              #{tag}
            </span>
          ))}
          {content.tags.length > 3 && (
            <span className="tag-more">+{content.tags.length - 3}</span>
          )}
        </div>
      )}

      {content.relevance_score && content.relevance_score > 0.5 && (
        <div className="relevance-indicator">
          {Math.round(content.relevance_score * 100)}% match
        </div>
      )}

      <div className="content-card-actions">
        <button
          className={`favorite-btn ${content.is_favorite ? 'active' : ''}`}
          onClick={handleFavoriteToggle}
          disabled={isFavoriting}
          title={content.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          {content.is_favorite ? '⭐' : '☆'}
        </button>
        <button
          className="schedule-btn"
          onClick={handleSchedule}
          title="Schedule"
        >
          📅 Schedule
        </button>
        <button
          className="view-btn"
          onClick={handleView}
        >
          View
        </button>
      </div>
    </div>
  );
};

export default ContentCard;

