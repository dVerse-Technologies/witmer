import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './Recommendations.css';

const Recommendations = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [microHabits, setMicroHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { token } = useAuth();
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  useEffect(() => {
    loadRecommendations();
    loadMicroHabits();
  }, []);

  const loadRecommendations = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${apiUrl}/recommendations?limit=10`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setRecommendations(response.data.recommendations || []);
    } catch (error) {
      console.error('Error loading recommendations:', error);
      setError('Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  };

  const loadMicroHabits = async () => {
    try {
      const response = await axios.get(`${apiUrl}/recommendations/micro-habits?count=3`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setMicroHabits(response.data.micro_habits || []);
    } catch (error) {
      console.error('Error loading micro-habits:', error);
    }
  };

  const markInteraction = async (contentId, status) => {
    try {
      await axios.post(`${apiUrl}/recommendations/${contentId}/interact`, {
        status
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
    } catch (error) {
      console.error('Error marking interaction:', error);
    }
  };

  if (loading) {
    return (
      <div className="recommendations-container">
        <div className="loading">Loading recommendations...</div>
      </div>
    );
  }

  return (
    <div className="recommendations-container">
      <h2>Recommended for You</h2>

      {error && <div className="error-message">{error}</div>}

      {microHabits.length > 0 && (
        <div className="micro-habits-section">
          <h3>Quick Micro-Habits</h3>
          <div className="micro-habits-grid">
            {microHabits.map((habit, index) => (
              <div key={index} className="micro-habit-card">
                <div className="habit-icon">⚡</div>
                <h4>{habit.habit_name}</h4>
                <p>{habit.habit_description}</p>
                <span className="habit-duration">{habit.duration_minutes} min</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="recommendations-section">
        <h3>Content Recommendations</h3>
        {recommendations.length === 0 ? (
          <div className="empty-state">
            <p>No recommendations available at the moment.</p>
            <p>Start chatting to get personalized recommendations!</p>
          </div>
        ) : (
          <div className="recommendations-grid">
            {recommendations.map((rec) => (
              <div key={rec.id} className="recommendation-card">
                <div className="recommendation-header">
                  <span className="content-type-badge">{rec.content_type}</span>
                  {rec.relevance_score && (
                    <span className="relevance-score">
                      {Math.round(rec.relevance_score * 100)}% match
                    </span>
                  )}
                </div>
                <h4>{rec.title || `${rec.content_type} #${rec.id}`}</h4>
                {rec.description && (
                  <p className="recommendation-description">{rec.description}</p>
                )}
                {rec.category && (
                  <span className="category-badge">{rec.category}</span>
                )}
                <div className="recommendation-actions">
                  <button
                    className="view-btn"
                    onClick={() => markInteraction(rec.id, 'viewed')}
                  >
                    View
                  </button>
                  <button
                    className="dismiss-btn"
                    onClick={() => markInteraction(rec.id, 'dismissed')}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Recommendations;

