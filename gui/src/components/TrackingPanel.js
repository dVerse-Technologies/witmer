import React, { useState, useEffect } from 'react';
import './TrackingPanel.css';

const TrackingPanel = ({ isOpen, onClose, apiUrl, userId, token, userRole, userData, onRefresh }) => {
  const [activeTab, setActiveTab] = useState('history');

  // Use data from userData prop (from chat endpoint)
  const activities = userData?.activities || [];
  const calendarEvents = userData?.calendarEvents || [];
  const habits = userData?.habits || [];
  const insights = userData?.insights || null;

  const handleMarkHabit = async (habitId, date) => {
    try {
      const response = await fetch(`${apiUrl}/tracking/habits/${userId}/${habitId}/mark`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ date })
      });

      if (response.ok) {
        // Refresh data from chat endpoint
        if (onRefresh) {
          onRefresh();
        }
      }
    } catch (error) {
      console.error('Error marking habit:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="tracking-overlay" onClick={onClose} />
      <div className="tracking-panel">
        <div className="tracking-header">
          <h2>Your Zone</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <div className="tracking-tabs">
          <button
            className={activeTab === 'history' ? 'active' : ''}
            onClick={() => setActiveTab('history')}
          >
            History
          </button>
          <button
            className={activeTab === 'calendar' ? 'active' : ''}
            onClick={() => setActiveTab('calendar')}
          >
            Calendar
          </button>
          <button
            className={activeTab === 'habits' ? 'active' : ''}
            onClick={() => setActiveTab('habits')}
          >
            Micro Habits
          </button>
          <button
            className={activeTab === 'insights' ? 'active' : ''}
            onClick={() => setActiveTab('insights')}
          >
            Insights
          </button>
        </div>
        <div className="tracking-content">
          {(
            <>
              {activeTab === 'history' && (
                <div className="tracking-section">
                  <h3>History</h3>
                  <div className="activity-list">
                    {activities.length === 0 ? (
                      <div className="empty-state">No activities tracked yet</div>
                    ) : (
                      activities.map((activity, idx) => (
                        <div key={idx} className="activity-item">
                          <div className="activity-type">{activity.activity_type}</div>
                          <div className="activity-time">
                            {new Date(activity.timestamp).toLocaleString()}
                          </div>
                          {activity.metadata && activity.metadata.zone && (
                            <div className="activity-zone">Zone: {activity.metadata.zone}</div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
              {activeTab === 'calendar' && (
                <div className="tracking-section">
                  <h3>Calendar Events</h3>
                  <div className="calendar-events-list">
                    {calendarEvents.length === 0 ? (
                      <div className="empty-state">No calendar events scheduled yet</div>
                    ) : (
                      calendarEvents.map((event) => (
                        <div key={event.event_id} className="calendar-event-item">
                          <div className="event-title">{event.title}</div>
                          <div className="event-description">{event.description}</div>
                          <div className="event-time">
                            {new Date(event.start_time).toLocaleString()}
                            {event.frequency && event.frequency !== 'once' && (
                              <span className="frequency-badge">{event.frequency}</span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
              {activeTab === 'habits' && (
                <div className="tracking-section">
                  <h3>Micro Habits</h3>
                  <p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                    Micro habits are added automatically when you accept them during conversations.
                  </p>
                  <div className="habits-list">
                    {habits.length === 0 ? (
                      <div className="empty-state">No habits tracked yet. Habits are added automatically when you accept them during conversations.</div>
                    ) : (
                      habits.map((habit) => (
                        <div key={habit.habit_id} className="habit-item">
                          <div className="habit-header">
                            <h4>{habit.name}</h4>
                            <span className="habit-frequency">{habit.frequency}</span>
                          </div>
                          <div className="habit-stats">
                            <div>Streak: {habit.current_streak || 0} days</div>
                            <div>Total: {habit.total_completions || 0} times</div>
                          </div>
                          <button
                            className="btn-mark"
                            onClick={() => handleMarkHabit(habit.habit_id, new Date().toISOString().split('T')[0])}
                          >
                            Mark Complete Today
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
              {activeTab === 'insights' && (
                <div className="tracking-section">
                  <h3>Insights</h3>
                  {insights ? (
                    <div className="insights-content">
                      <div className="insight-text">{insights.insight}</div>
                      <div className="progress-section">
                        <div className="progress-label">Overall Progress</div>
                        <div className="progress-bar-container">
                          <div 
                            className="progress-bar" 
                            style={{ width: `${insights.progress_percentage || 0}%` }}
                          >
                            {insights.progress_percentage || 0}%
                          </div>
                        </div>
                      </div>
                      <div className="insight-stats">
                        <div className="stat-item">
                          <span className="stat-label">Habits Completed:</span>
                          <span className="stat-value">{insights.habits_completed || 0}</span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-label">Sessions Attended:</span>
                          <span className="stat-value">{insights.sessions_attended || 0}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="empty-state">Insights will appear here after you start tracking habits and activities.</div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default TrackingPanel;


