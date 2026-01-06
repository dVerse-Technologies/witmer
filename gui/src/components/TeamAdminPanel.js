import React, { useState, useEffect } from 'react';
import './TeamAdminPanel.css';

const TeamAdminPanel = ({ isOpen, onClose, apiUrl, userId, token, userRole }) => {
  const [teamSummary, setTeamSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && userId && (userRole === 'ceo' || userRole === 'manager' || userRole === 'team_lead' || userRole === 'admin')) {
      loadTeamSummary();
    }
  }, [isOpen, userId, userRole]);

  const loadTeamSummary = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${apiUrl}/admin/team-summary`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setTeamSummary(data.team_summary);
      }
    } catch (error) {
      console.error('Error loading team summary:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="team-admin-overlay" onClick={onClose}>
      <div className="team-admin-panel" onClick={(e) => e.stopPropagation()}>
        <div className="team-admin-header">
          <h2>👥 Team Admin Panel</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="team-admin-content">
          {loading ? (
            <div className="loading">Loading team summary...</div>
          ) : teamSummary ? (
            <div className="team-summary">
              <div className="summary-card">
                <div className="summary-icon">👥</div>
                <div className="summary-info">
                  <h3>Total Team Members</h3>
                  <div className="summary-value">{teamSummary.total_members}</div>
                </div>
              </div>

              <div className="summary-card">
                <div className="summary-icon">✅</div>
                <div className="summary-info">
                  <h3>Active Members</h3>
                  <div className="summary-value">{teamSummary.active_members}</div>
                </div>
              </div>

              <div className="summary-card">
                <div className="summary-icon">📊</div>
                <div className="summary-info">
                  <h3>Engagement Rate</h3>
                  <div className="summary-value">{teamSummary.engagement_rate.toFixed(1)}%</div>
                </div>
              </div>

              <div className="summary-card">
                <div className="summary-icon">🎯</div>
                <div className="summary-info">
                  <h3>Total Micro Habits</h3>
                  <div className="summary-value">{teamSummary.total_micro_habits}</div>
                </div>
              </div>

              <div className="summary-card">
                <div className="summary-icon">📅</div>
                <div className="summary-info">
                  <h3>Calendar Events</h3>
                  <div className="summary-value">{teamSummary.total_calendar_events}</div>
                </div>
              </div>

              <div className="summary-card">
                <div className="summary-icon">🏃</div>
                <div className="summary-info">
                  <h3>Total Activities</h3>
                  <div className="summary-value">{teamSummary.total_activities}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="empty-state">No team data available</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamAdminPanel;







