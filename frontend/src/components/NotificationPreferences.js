import React, { useState, useEffect } from 'react';
import './NotificationPreferences.css';

const NotificationPreferences = ({ apiUrl, token, onClose }) => {
  const [preferences, setPreferences] = useState({
    soundEnabled: true,
    proactiveEnabled: true,
    emailEnabled: false,
    pushEnabled: false
  });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async () => {
    try {
      const response = await fetch(`${apiUrl}/notifications/preferences`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPreferences(data.preferences);
      }
    } catch (error) {
      console.error('Error fetching preferences:', error);
    }
  };

  const updatePreference = async (key, value) => {
    const updated = { ...preferences, [key]: value };
    setPreferences(updated);

    try {
      setLoading(true);
      const response = await fetch(`${apiUrl}/notifications/preferences`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ [key]: value })
      });

      if (response.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
        // Store in localStorage for quick access
        localStorage.setItem('notificationPreferences', JSON.stringify(updated));
      }
    } catch (error) {
      console.error('Error updating preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="notification-preferences">
      <div className="preferences-header">
        <h3>Notification Settings</h3>
        <button className="close-button" onClick={onClose}>×</button>
      </div>

      <div className="preferences-content">
        <div className="preference-item">
          <div className="preference-info">
            <label>Sound Notifications</label>
            <span className="preference-description">Play sound when new notifications arrive</span>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={preferences.soundEnabled}
              onChange={(e) => updatePreference('soundEnabled', e.target.checked)}
              disabled={loading}
            />
            <span className="slider"></span>
          </label>
        </div>

        <div className="preference-item">
          <div className="preference-info">
            <label>Proactive Messages</label>
            <span className="preference-description">Receive proactive check-ins and nudges</span>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={preferences.proactiveEnabled}
              onChange={(e) => updatePreference('proactiveEnabled', e.target.checked)}
              disabled={loading}
            />
            <span className="slider"></span>
          </label>
        </div>

        <div className="preference-item">
          <div className="preference-info">
            <label>Email Notifications</label>
            <span className="preference-description">Receive notifications via email</span>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={preferences.emailEnabled}
              onChange={(e) => updatePreference('emailEnabled', e.target.checked)}
              disabled={loading}
            />
            <span className="slider"></span>
          </label>
        </div>

        <div className="preference-item">
          <div className="preference-info">
            <label>Push Notifications</label>
            <span className="preference-description">Receive browser push notifications</span>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={preferences.pushEnabled}
              onChange={(e) => updatePreference('pushEnabled', e.target.checked)}
              disabled={loading}
            />
            <span className="slider"></span>
          </label>
        </div>

        {saved && (
          <div className="save-indicator">✓ Preferences saved</div>
        )}
      </div>
    </div>
  );
};

export default NotificationPreferences;

