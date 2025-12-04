import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './Dashboard.css';

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { token } = useAuth();
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${apiUrl}/progress/dashboard`, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        params: {
          days: 30
        }
      });

      setDashboardData(response.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading">Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-container">
        <div className="error">{error}</div>
      </div>
    );
  }

  const stats = dashboardData?.statistics || {};
  const moodTrend = dashboardData?.mood_trend || [];
  const toolStats = dashboardData?.tool_stats || {};

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h2>Your Progress Dashboard</h2>
        <p className="dashboard-subtitle">Track your mental wellness journey</p>
      </div>

      <div className="dashboard-content">
        {/* Statistics Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">😊</div>
            <div className="stat-info">
              <div className="stat-value">
                {stats.average_mood ? stats.average_mood.toFixed(1) : 'N/A'}
              </div>
              <div className="stat-label">Average Mood</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-info">
              <div className="stat-value">{stats.total_tools_completed || 0}</div>
              <div className="stat-label">Tools Completed</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">💬</div>
            <div className="stat-info">
              <div className="stat-value">{stats.total_messages || 0}</div>
              <div className="stat-label">Messages</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">📊</div>
            <div className="stat-info">
              <div className="stat-value">
                {stats.average_engagement ? (stats.average_engagement * 100).toFixed(0) : '0'}%
              </div>
              <div className="stat-label">Engagement</div>
            </div>
          </div>
        </div>

        {/* Tool Completion Stats */}
        <div className="dashboard-section">
          <h3>Tool Completion</h3>
          <div className="tool-stats">
            <div className="tool-stat-item">
              <span className="tool-stat-label">Completed</span>
              <span className="tool-stat-value">{toolStats.completed || 0}</span>
            </div>
            <div className="tool-stat-item">
              <span className="tool-stat-label">Pending</span>
              <span className="tool-stat-value">{toolStats.pending || 0}</span>
            </div>
            <div className="tool-stat-item">
              <span className="tool-stat-label">Total</span>
              <span className="tool-stat-value">{toolStats.total || 0}</span>
            </div>
          </div>
        </div>

        {/* Mood Trend */}
        {moodTrend.length > 0 && (
          <div className="dashboard-section">
            <h3>Mood Trend (Last 30 Days)</h3>
            <div className="mood-trend">
              {moodTrend.map((day, index) => {
                const avgMood = parseFloat(day.avg_mood) || 0;
                return (
                  <div key={index} className="mood-day">
                    <div 
                      className="mood-bar" 
                      style={{ height: `${(avgMood / 10) * 100}%` }}
                      title={`${day.date}: ${avgMood.toFixed(1)}`}
                    ></div>
                    <span className="mood-date">
                      {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Insights */}
        {dashboardData?.insights && dashboardData.insights.length > 0 && (
          <div className="dashboard-section">
            <h3>Insights</h3>
            <div className="insights-list">
              {dashboardData.insights.map((insight, index) => (
                <div key={index} className={`insight insight-${insight.type}`}>
                  <strong>{insight.title}</strong>
                  <p>{insight.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

