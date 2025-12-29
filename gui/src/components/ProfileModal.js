import React, { useState, useEffect } from 'react';
import './ProfileModal.css';

const ProfileModal = ({ isOpen, onClose, currentUserId, onUpdateUserId }) => {
  const [userId, setUserId] = useState(currentUserId);
  const [zonePreferences, setZonePreferences] = useState(null);

  useEffect(() => {
    setUserId(currentUserId);
    loadUserProfile();
  }, [currentUserId, isOpen]);

  const loadUserProfile = async () => {
    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:7005';
      const response = await fetch(`${apiUrl}/profile/${currentUserId}`);
      if (response.ok) {
        const data = await response.json();
        setZonePreferences(data.zone_preferences);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const handleUpdate = () => {
    if (userId.trim()) {
      onUpdateUserId(userId.trim());
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="modal-overlay" onClick={onClose} />
      <div className="modal-content">
        <div className="modal-header">
          <h2>User Profile</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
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
        </div>
      </div>
    </>
  );
};

export default ProfileModal;

