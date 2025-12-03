import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [usageByRole, setUsageByRole] = useState([]);
  const [assessmentRates, setAssessmentRates] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { token } = useAuth();
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      const [metricsRes, roleRes, assessmentRes, usersRes] = await Promise.all([
        axios.get(`${apiUrl}/admin/metrics`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${apiUrl}/admin/usage/role`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${apiUrl}/admin/assessments/completion-rates`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${apiUrl}/admin/users?limit=50`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      setMetrics(metricsRes.data.metrics);
      setUsageByRole(roleRes.data.usage_by_role || []);
      setAssessmentRates(assessmentRes.data.completion_rates || []);
      setUsers(usersRes.data.users || []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-dashboard">
        <div className="loading">Loading admin dashboard...</div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header">
        <h2>Enterprise Admin Dashboard</h2>
      </div>

      {error && <div className="error-message">{error}</div>}

      {metrics && (
        <div className="metrics-section">
          <h3>Platform Metrics</h3>
          <div className="metrics-grid">
            <div className="metric-card">
              <h4>Total Users</h4>
              <p className="metric-value">{metrics.total_users || 0}</p>
            </div>
            <div className="metric-card">
              <h4>Active Users</h4>
              <p className="metric-value">{metrics.active_users || 0}</p>
            </div>
            <div className="metric-card">
              <h4>Avg Session Duration</h4>
              <p className="metric-value">
                {metrics.avg_session_duration_minutes || 0} min
              </p>
            </div>
            <div className="metric-card">
              <h4>Total Sessions</h4>
              <p className="metric-value">{metrics.total_sessions || 0}</p>
            </div>
          </div>
        </div>
      )}

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <h3>Usage by Role</h3>
          {usageByRole.length === 0 ? (
            <div className="empty-state">No data available</div>
          ) : (
            <div className="usage-table">
              <table>
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Users</th>
                    <th>Active</th>
                    <th>Avg Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {usageByRole.map((usage) => (
                    <tr key={usage.role}>
                      <td>{usage.role}</td>
                      <td>{usage.user_count}</td>
                      <td>{usage.active_users}</td>
                      <td>
                        {usage.avg_session_duration
                          ? `${Math.round(usage.avg_session_duration / 60)} min`
                          : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="dashboard-card">
          <h3>Assessment Completion Rates</h3>
          {assessmentRates.length === 0 ? (
            <div className="empty-state">No assessment data</div>
          ) : (
            <div className="assessment-list">
              {assessmentRates.slice(0, 5).map((assessment) => (
                <div key={assessment.name} className="assessment-item">
                  <div className="assessment-info">
                    <h4>{assessment.name}</h4>
                    <p className="assessment-type">{assessment.type}</p>
                  </div>
                  <div className="assessment-stats">
                    <p className="completion-rate">
                      {assessment.completion_rate?.toFixed(1) || 0}%
                    </p>
                    <p className="attempts">
                      {assessment.completed} / {assessment.total_attempts}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="dashboard-card">
        <h3>Recent Users</h3>
        {users.length === 0 ? (
          <div className="empty-state">No users found</div>
        ) : (
          <div className="users-table">
            <table>
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Messages</th>
                  <th>Assessments</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.slice(0, 20).map((user) => (
                  <tr key={user.id}>
                    <td>{user.email}</td>
                    <td>
                      <span className="role-badge">{user.role}</span>
                    </td>
                    <td>{user.message_count || 0}</td>
                    <td>{user.assessment_count || 0}</td>
                    <td>
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;

