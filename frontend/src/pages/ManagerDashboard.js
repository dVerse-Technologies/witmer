import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './ManagerDashboard.css';

const ManagerDashboard = () => {
  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);
  const [teamInsights, setTeamInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const { token, user } = useAuth();
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  useEffect(() => {
    if (user?.role === 'manager' || user?.role === 'enterprise_admin') {
      loadTeams();
    }
  }, [user]);

  useEffect(() => {
    if (selectedTeam) {
      loadTeamMembers();
      loadTeamInsights();
    }
  }, [selectedTeam]);

  const loadTeams = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${apiUrl}/manager/teams`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setTeams(response.data.teams || []);
      if (response.data.teams && response.data.teams.length > 0) {
        setSelectedTeam(response.data.teams[0].id);
      }
    } catch (error) {
      console.error('Error loading teams:', error);
      setError('Failed to load teams');
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async () => {
    try {
      const response = await axios.get(`${apiUrl}/manager/teams/${selectedTeam}/members`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setTeamMembers(response.data.members || []);
    } catch (error) {
      console.error('Error loading team members:', error);
    }
  };

  const loadTeamInsights = async () => {
    try {
      const response = await axios.get(`${apiUrl}/manager/teams/${selectedTeam}/insights`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setTeamInsights(response.data.insights);
    } catch (error) {
      console.error('Error loading team insights:', error);
    }
  };

  const createTeam = async (teamName) => {
    try {
      await axios.post(`${apiUrl}/manager/teams`, {
        team_name: teamName
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      await loadTeams();
    } catch (error) {
      console.error('Error creating team:', error);
      setError('Failed to create team');
    }
  };

  const uploadTeamMembers = async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      await axios.post(
        `${apiUrl}/manager/teams/${selectedTeam}/members/upload`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      await loadTeamMembers();
      setShowUploadModal(false);
    } catch (error) {
      console.error('Error uploading team members:', error);
      setError('Failed to upload team members');
    }
  };

  if (loading) {
    return (
      <div className="manager-dashboard">
        <div className="loading">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="manager-dashboard">
      <div className="dashboard-header">
        <h2>Manager Dashboard</h2>
        <button 
          className="create-team-btn"
          onClick={() => {
            const teamName = prompt('Enter team name:');
            if (teamName) createTeam(teamName);
          }}
        >
          + Create Team
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="dashboard-content">
        <div className="teams-sidebar">
          <h3>My Teams</h3>
          {teams.length === 0 ? (
            <div className="empty-state">
              <p>No teams yet. Create your first team!</p>
            </div>
          ) : (
            <div className="teams-list">
              {teams.map((team) => (
                <div
                  key={team.id}
                  className={`team-item ${selectedTeam === team.id ? 'active' : ''}`}
                  onClick={() => setSelectedTeam(team.id)}
                >
                  <h4>{team.team_name}</h4>
                  <p>{team.member_count || 0} members</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {selectedTeam && (
          <div className="team-details">
            <div className="team-header">
              <h3>
                {teams.find(t => t.id === selectedTeam)?.team_name}
              </h3>
              <button
                className="upload-members-btn"
                onClick={() => setShowUploadModal(true)}
              >
                Upload Members (CSV)
              </button>
            </div>

            {teamInsights && (
              <div className="insights-section">
                <h4>Team Insights</h4>
                <div className="insights-grid">
                  <div className="insight-card">
                    <h5>Active Members</h5>
                    <p className="insight-value">
                      {teamInsights.engagement?.active_members || 0}
                    </p>
                  </div>
                  <div className="insight-card">
                    <h5>Total Messages</h5>
                    <p className="insight-value">
                      {teamInsights.engagement?.total_messages || 0}
                    </p>
                  </div>
                  <div className="insight-card">
                    <h5>Avg Mood Score</h5>
                    <p className="insight-value">
                      {teamInsights.engagement?.avg_mood_score?.toFixed(1) || 'N/A'}
                    </p>
                  </div>
                  <div className="insight-card">
                    <h5>Assessment Completion</h5>
                    <p className="insight-value">
                      {teamInsights.assessments?.completion_rate?.toFixed(1) || 0}%
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="members-section">
              <h4>Team Members</h4>
              {teamMembers.length === 0 ? (
                <div className="empty-state">
                  <p>No members yet. Upload a CSV file to add members.</p>
                </div>
              ) : (
                <div className="members-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {teamMembers.map((member) => (
                        <tr key={member.id}>
                          <td>{member.email}</td>
                          <td>{member.role || 'member'}</td>
                          <td>
                            {new Date(member.joined_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {showUploadModal && (
        <div className="modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Upload Team Members</h3>
            <p>Upload a CSV file with columns: email, name</p>
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={(e) => {
                if (e.target.files[0]) {
                  uploadTeamMembers(e.target.files[0]);
                }
              }}
            />
            <button onClick={() => setShowUploadModal(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerDashboard;

