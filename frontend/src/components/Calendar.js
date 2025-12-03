import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './Calendar.css';

const Calendar = () => {
  const [scheduledItems, setScheduledItems] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const { token } = useAuth();
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  useEffect(() => {
    loadScheduledItems();
    loadEvents();
  }, []);

  const loadScheduledItems = async () => {
    try {
      const response = await axios.get(`${apiUrl}/calendar/scheduled`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setScheduledItems(response.data.scheduled_items || []);
    } catch (error) {
      console.error('Error loading scheduled items:', error);
      setError('Failed to load scheduled items');
    } finally {
      setLoading(false);
    }
  };

  const loadEvents = async () => {
    try {
      const response = await axios.get(`${apiUrl}/calendar/events`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setEvents(response.data.events || []);
    } catch (error) {
      console.error('Error loading events:', error);
    }
  };

  const scheduleItem = async (contentType, contentId, scheduledAt) => {
    try {
      await axios.post(`${apiUrl}/calendar/schedule`, {
        content_type: contentType,
        content_id: contentId,
        scheduled_at: scheduledAt,
        reminder_minutes: 15
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      await loadScheduledItems();
      await loadEvents();
      setShowScheduleModal(false);
    } catch (error) {
      console.error('Error scheduling item:', error);
      setError('Failed to schedule item');
    }
  };

  const cancelScheduledItem = async (itemId) => {
    try {
      await axios.delete(`${apiUrl}/calendar/cancel/${itemId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      await loadScheduledItems();
      await loadEvents();
    } catch (error) {
      console.error('Error cancelling scheduled item:', error);
      setError('Failed to cancel scheduled item');
    }
  };

  const completeScheduledItem = async (itemId) => {
    try {
      await axios.post(`${apiUrl}/calendar/complete/${itemId}`, {}, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      await loadScheduledItems();
    } catch (error) {
      console.error('Error completing scheduled item:', error);
      setError('Failed to complete scheduled item');
    }
  };

  const getUpcomingItems = () => {
    const now = new Date();
    return scheduledItems
      .filter(item => new Date(item.scheduled_at) >= now && item.status === 'scheduled')
      .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))
      .slice(0, 10);
  };

  if (loading) {
    return (
      <div className="calendar-container">
        <div className="loading">Loading calendar...</div>
      </div>
    );
  }

  const upcomingItems = getUpcomingItems();

  return (
    <div className="calendar-container">
      <div className="calendar-header">
        <h2>My Calendar</h2>
        <button 
          className="schedule-btn"
          onClick={() => setShowScheduleModal(true)}
        >
          + Schedule Item
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="calendar-content">
        <div className="upcoming-section">
          <h3>Upcoming Scheduled Items</h3>
          {upcomingItems.length === 0 ? (
            <div className="empty-state">
              <p>No upcoming scheduled items.</p>
            </div>
          ) : (
            <div className="scheduled-items-list">
              {upcomingItems.map((item) => (
                <div key={item.id} className="scheduled-item">
                  <div className="item-info">
                    <h4>{item.title || `${item.content_type} #${item.content_id}`}</h4>
                    <p className="item-time">
                      {new Date(item.scheduled_at).toLocaleString()}
                    </p>
                    <span className="item-type-badge">{item.content_type}</span>
                  </div>
                  <div className="item-actions">
                    <button
                      className="complete-btn"
                      onClick={() => completeScheduledItem(item.id)}
                    >
                      Complete
                    </button>
                    <button
                      className="cancel-btn"
                      onClick={() => cancelScheduledItem(item.id)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="calendar-view">
          <h3>Calendar View</h3>
          <div className="calendar-placeholder">
            <p>Calendar visualization would go here</p>
            <p className="calendar-note">
              {events.length} event(s) scheduled
            </p>
          </div>
        </div>
      </div>

      {showScheduleModal && (
        <div className="modal-overlay" onClick={() => setShowScheduleModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Schedule New Item</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              scheduleItem(
                formData.get('content_type'),
                parseInt(formData.get('content_id')),
                `${formData.get('scheduled_date')}T${formData.get('scheduled_time')}:00`
              );
            }}>
              <div className="form-group">
                <label>Content Type:</label>
                <select name="content_type" required>
                  <option value="assessment">Assessment</option>
                  <option value="program">Program</option>
                  <option value="masterclass">Masterclass</option>
                  <option value="tool">Tool</option>
                </select>
              </div>
              <div className="form-group">
                <label>Content ID:</label>
                <input type="number" name="content_id" required />
              </div>
              <div className="form-group">
                <label>Date:</label>
                <input 
                  type="date" 
                  name="scheduled_date" 
                  defaultValue={selectedDate}
                  required 
                />
              </div>
              <div className="form-group">
                <label>Time:</label>
                <input type="time" name="scheduled_time" required />
              </div>
              <div className="form-actions">
                <button type="submit">Schedule</button>
                <button type="button" onClick={() => setShowScheduleModal(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Calendar;

