import React, { useState, useEffect } from 'react';
import './Calendar.css';

const Calendar = ({ isOpen, onClose, apiUrl, userId, token, userData, onRefresh }) => {
  // Use data from userData prop (from chat endpoint)
  const events = userData?.calendarEvents || [];
  const habits = userData?.habits || [];
  const googleCalendarConnected = userData?.google_calendar_connected || false;

  const handleGoogleCalendarConnect = async () => {
    try {
      // Get authorization URL from backend
      const response = await fetch(`${apiUrl}/auth/google`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        // Redirect to Google OAuth page
        window.location.href = data.authorization_url;
      } else {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.detail || 'Failed to connect Google Calendar. Please check your configuration.';
        alert(errorMessage);
      }
    } catch (error) {
      console.error('Error connecting Google Calendar:', error);
      alert('Error connecting Google Calendar. Please try again.');
    }
  };

  const handleSyncEvent = async (eventId) => {
    if (!googleCalendarConnected) {
      alert('Please connect your Google Calendar first.');
      return;
    }

    try {
      const response = await fetch(`${apiUrl}/calendar/google/sync-event/${userId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          event_id: eventId
        })
      });

      if (response.ok) {
        const data = await response.json();
        alert(`Event synced with Google Calendar! ${data.html_link ? 'View it here: ' + data.html_link : ''}`);
        // Refresh data from chat endpoint
        if (onRefresh) {
          onRefresh();
        }
      } else {
        const errorData = await response.json();
        alert(`Failed to sync event: ${errorData.detail || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error syncing event:', error);
      alert('Failed to sync event with Google Calendar.');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isOpen) return null;

  return (
    <div className="calendar-overlay" onClick={onClose}>
      <div className="calendar-panel" onClick={(e) => e.stopPropagation()}>
        <div className="calendar-header">
          <h2>📅 Calendar & Habits</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="calendar-content">
          {/* Google Calendar Connection - OPTIONAL */}
          <div className="calendar-section">
            <div className="section-header">
              <h3>Google Calendar (Optional)</h3>
              {!googleCalendarConnected ? (
                <div>
                  <button className="connect-btn" onClick={handleGoogleCalendarConnect}>
                    Connect Google Calendar
                  </button>
                  <p style={{fontSize: '0.75rem', color: 'rgba(255,255,255,0.6)', marginTop: '0.5rem'}}>
                    Optional: Sync events to your Google Calendar
                  </p>
                </div>
              ) : (
                <span className="connected-badge">✓ Connected</span>
              )}
            </div>
          </div>

          {/* Calendar Events */}
          <div className="calendar-section">
            <h3>Upcoming Events</h3>
            {events.length === 0 ? (
              <div className="empty-state">No events scheduled yet.</div>
            ) : (
              <div className="events-list">
                {events.map((event) => (
                  <div key={event.event_id} className="event-item">
                    <div className="event-info">
                      <h4>{event.title}</h4>
                      <p>{event.description}</p>
                      <div className="event-time">
                        <span>📅 {formatDate(event.start_time)}</span>
                        {event.frequency && event.frequency !== 'once' && (
                          <span className="frequency-badge">{event.frequency}</span>
                        )}
                      </div>
                    </div>
                    {googleCalendarConnected && !event.google_calendar_id && (
                      <button
                        className="sync-btn"
                        onClick={() => handleSyncEvent(event.event_id)}
                        title="Sync this event to Google Calendar"
                      >
                        Sync to Google
                      </button>
                    )}
                    {!googleCalendarConnected && !event.google_calendar_id && (
                      <span style={{fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', fontStyle: 'italic'}}>
                        (Local only)
                      </span>
                    )}
                    {event.google_calendar_id && (
                      <span className="synced-badge">✓ Synced to Google</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Micro Habits */}
          <div className="calendar-section">
            <h3>Micro Habits</h3>
            {habits.length === 0 ? (
              <div className="empty-state">No habits tracked yet.</div>
            ) : (
              <div className="habits-list">
                {habits.map((habit) => (
                  <div key={habit.habit_id} className="habit-item">
                    <div className="habit-info">
                      <h4>{habit.name}</h4>
                      <div className="habit-stats">
                        <span>Frequency: {habit.frequency}</span>
                        <span>Streak: {habit.current_streak} days</span>
                        <span>Total: {habit.total_completions} times</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Calendar;

