import React, { useState, useEffect } from 'react';
import './ProfileModal.css';

const ProfileModal = ({ isOpen, onClose, currentUserId, onUpdateUserId, apiUrl, token, userRole, userData }) => {
  const [userId, setUserId] = useState(currentUserId);
  const [teamSummary, setTeamSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  // Use zone preferences from userData prop (from chat endpoint)
  const zonePreferences = userData?.zonePreferences || {};

  useEffect(() => {
    setUserId(currentUserId);
    if (userRole === 'ceo' || userRole === 'manager' || userRole === 'team_lead' || userRole === 'admin') {
      loadTeamSummary();
    }
  }, [currentUserId, isOpen, apiUrl, userRole]);

  const loadTeamSummary = async () => {
    setLoading(true);
    try {
      const apiBaseUrl = apiUrl || process.env.REACT_APP_API_URL || 'http://localhost:7005';
      const response = await fetch(`${apiBaseUrl}/admin/team-summary`, {
        headers: { 'Authorization': `Bearer ${token}` }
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

  const handleUpdate = () => {
    if (userId.trim()) {
      onUpdateUserId(userId.trim());
    }
  };

  if (!isOpen) return null;

  const isAdminRole = userRole === 'ceo' || userRole === 'manager' || userRole === 'team_lead' || userRole === 'admin';

  return (
    <>
      <div className="modal-overlay" onClick={onClose} />
      <div className="modal-content">
        <div className="modal-header">
          <h2>{isAdminRole ? 'Team Summary' : 'User Profile'}</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          {isAdminRole ? (
            <div className="profile-section">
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
          ) : (
            <>
              <div className="profile-section">
                <label htmlFor="profileUserId">User ID</label>
                <div className="input-group">
                  <input
                    type="text"
                    id="profileUserId"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    placeholder="Enter user ID"
                  />
                  <button onClick={handleUpdate} className="btn-primary">
                    Update
                  </button>
                </div>
              </div>
              <div className="profile-section">
                <h3>Zone Preferences</h3>
                <div className="zone-preferences">
                  {zonePreferences && Object.keys(zonePreferences).length > 0 ? (
                    Object.entries(zonePreferences).map(([zone, count]) => (
                      <div key={zone} className="preference-item">
                        <span className="preference-zone">{zone.charAt(0).toUpperCase() + zone.slice(1)}</span>
                        <span className="preference-count">{count} interaction{count !== 1 ? 's' : ''}</span>
                      </div>
                    ))
                  ) : (
                    <p className="empty-state">No zone preferences yet. Start chatting to see your preferences!</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default ProfileModal;

