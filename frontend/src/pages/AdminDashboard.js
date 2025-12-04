import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [usageByRole, setUsageByRole] = useState([]);
  const [assessmentRates, setAssessmentRates] = useState([]);
  const [users, setUsers] = useState([]);
  const [teamsInsights, setTeamsInsights] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [selectedTab, setSelectedTab] = useState('all');
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [error, setError] = useState('');
  const { token } = useAuth();
  const navigate = useNavigate();
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  useEffect(() => {
    loadDashboardData();
    loadOrganizations();
  }, []);

  useEffect(() => {
    loadTeamsData();
  }, [selectedTab, selectedOrg]);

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
      const errorMessage = error.response?.data?.error || error.message || 'Failed to load dashboard data';
      setError(`Failed to load dashboard data: ${errorMessage}`);
      // Log full error details for debugging
      console.error('Full error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        url: error.config?.url
      });
    } finally {
      setLoading(false);
    }
  };

  const loadOrganizations = async () => {
    try {
      const response = await axios.get(`${apiUrl}/admin/organizations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrganizations(response.data.organizations || []);
    } catch (error) {
      console.error('Error loading organizations:', error);
    }
  };

  const loadTeamsData = async () => {
    try {
      setLoadingTeams(true);
      let response;

      if (selectedTab === 'by-org' && selectedOrg) {
        response = await axios.get(`${apiUrl}/admin/organizations/${selectedOrg}/teams/insights`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        const params = selectedOrg ? { organization_id: selectedOrg } : {};
        response = await axios.get(`${apiUrl}/admin/teams/insights`, {
          headers: { Authorization: `Bearer ${token}` },
          params
        });
      }

      setTeamsInsights(response.data.teams || []);
    } catch (error) {
      console.error('Error loading teams data:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Failed to load teams data';
      // Don't override main error, just log teams error separately
      console.error('Teams data error:', errorMessage);
      setTeamsInsights([]); // Set empty array on error
    } finally {
      setLoadingTeams(false);
    }
  };

  const handleTeamClick = (teamId) => {
    navigate(`/admin/teams/${teamId}/dynamics`);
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

      <div className="dashboard-card team-dynamics-section">
        <h3>Team Dynamics</h3>
        
        <div className="tabs-container">
          <div className="tabs">
            <button
              className={`tab ${selectedTab === 'all' ? 'active' : ''}`}
              onClick={() => {
                setSelectedTab('all');
                setSelectedOrg(null);
              }}
            >
              All Teams
            </button>
            <button
              className={`tab ${selectedTab === 'by-org' ? 'active' : ''}`}
              onClick={() => setSelectedTab('by-org')}
            >
              By Organization
            </button>
          </div>

          {selectedTab === 'by-org' && (
            <div className="org-filter">
              <select
                value={selectedOrg || ''}
                onChange={(e) => setSelectedOrg(e.target.value ? parseInt(e.target.value) : null)}
                className="org-select"
              >
                <option value="">All Organizations</option>
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name} ({org.team_count} teams)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {loadingTeams ? (
          <div className="loading">Loading teams...</div>
        ) : teamsInsights.length === 0 ? (
          <div className="empty-state">No teams found</div>
        ) : (
          <div className="teams-grid">
            {teamsInsights.map((team) => (
              <div
                key={team.team_id}
                className="team-card"
                onClick={() => handleTeamClick(team.team_id)}
              >
                <div className="team-card-header">
                  <h4>{team.team_name}</h4>
                  {team.organization_name && (
                    <span className="org-badge">{team.organization_name}</span>
                  )}
                </div>
                <div className="team-card-body">
                  <div className="team-metric">
                    <span className="metric-label">Members:</span>
                    <span className="metric-value">{team.member_count}</span>
                  </div>
                  {team.insights && team.insights.engagement && (
                    <>
                      <div className="team-metric">
                        <span className="metric-label">Active:</span>
                        <span className="metric-value">
                          {team.insights.engagement.active_members || 0}
                        </span>
                      </div>
                      <div className="team-metric">
                        <span className="metric-label">Avg Mood:</span>
                        <span className="metric-value">
                          {team.insights.engagement.avg_mood_score
                            ? team.insights.engagement.avg_mood_score.toFixed(1)
                            : 'N/A'}
                        </span>
                      </div>
                      {team.insights.assessments && (
                        <div className="team-metric">
                          <span className="metric-label">Assessments:</span>
                          <span className="metric-value">
                            {team.insights.assessments.completion_rate?.toFixed(1) || 0}%
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
                <div className="team-card-footer">
                  <span className="view-details">View Details →</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;

