import React, { useState, useEffect } from 'react';
import './TrackingPanel.css';

const TrackingPanel = ({ isOpen, onClose, apiUrl, userId, token }) => {
  const [activeTab, setActiveTab] = useState('activities');
  const [activities, setActivities] = useState([]);
  const [behaviors, setBehaviors] = useState([]);
  const [habits, setHabits] = useState([]);
  const [newHabit, setNewHabit] = useState({ name: '', frequency: 'daily' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && userId) {
      loadData();
    }
  }, [isOpen, activeTab, userId]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'activities') {
        const response = await fetch(`${apiUrl}/tracking/activities/${userId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setActivities(data.activities || []);
        }
      } else if (activeTab === 'behaviors') {
        const response = await fetch(`${apiUrl}/tracking/behaviors/${userId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setBehaviors(data.behaviors || []);
        }
      } else if (activeTab === 'habits') {
        const response = await fetch(`${apiUrl}/tracking/habits/${userId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setHabits(data.habits || []);
        }
      }
    } catch (error) {
      console.error('Error loading tracking data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddHabit = async (e) => {
    e.preventDefault();
    if (!newHabit.name.trim()) return;

    try {
      const response = await fetch(`${apiUrl}/tracking/habits/${userId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newHabit)
      });

      if (response.ok) {
        setNewHabit({ name: '', frequency: 'daily' });
        loadData();
      }
    } catch (error) {
      console.error('Error adding habit:', error);
    }
  };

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
        loadData();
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
          <h2>Tracking & Analytics</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <div className="tracking-tabs">
          <button
            className={activeTab === 'activities' ? 'active' : ''}
            onClick={() => setActiveTab('activities')}
          >
            Activities
          </button>
          <button
            className={activeTab === 'behaviors' ? 'active' : ''}
            onClick={() => setActiveTab('behaviors')}
          >
            Behaviors
          </button>
          <button
            className={activeTab === 'habits' ? 'active' : ''}
            onClick={() => setActiveTab('habits')}
          >
            Micro Habits
          </button>
        </div>
        <div className="tracking-content">
          {loading ? (
            <div className="loading">Loading...</div>
          ) : (
            <>
              {activeTab === 'activities' && (
                <div className="tracking-section">
                  <h3>Activity History</h3>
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
                          {activity.metadata && Object.keys(activity.metadata).length > 0 && (
                            <div className="activity-metadata">
                              {JSON.stringify(activity.metadata, null, 2)}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
              {activeTab === 'behaviors' && (
                <div className="tracking-section">
                  <h3>Behavior Patterns</h3>
                  <div className="behavior-list">
                    {behaviors.length === 0 ? (
                      <div className="empty-state">No behavior patterns detected yet</div>
                    ) : (
                      behaviors.map((behavior, idx) => (
                        <div key={idx} className="behavior-item">
                          <div className="behavior-pattern">{behavior.pattern}</div>
                          <div className="behavior-frequency">Frequency: {behavior.frequency}</div>
                          <div className="behavior-description">{behavior.description}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
              {activeTab === 'habits' && (
                <div className="tracking-section">
                  <h3>Micro Habits</h3>
                  <form onSubmit={handleAddHabit} className="habit-form">
                    <input
                      type="text"
                      value={newHabit.name}
                      onChange={(e) => setNewHabit({ ...newHabit, name: e.target.value })}
                      placeholder="Enter habit name"
                      required
                    />
                    <select
                      value={newHabit.frequency}
                      onChange={(e) => setNewHabit({ ...newHabit, frequency: e.target.value })}
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                    </select>
                    <button type="submit" className="btn-primary">Add Habit</button>
                  </form>
                  <div className="habits-list">
                    {habits.length === 0 ? (
                      <div className="empty-state">No habits tracked yet. Add one above!</div>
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
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default TrackingPanel;

