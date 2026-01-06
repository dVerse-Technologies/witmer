import React, { useState, useEffect } from 'react';
import './AdminPanel.css';

const AdminPanel = ({ isOpen, onClose, apiUrl, token }) => {
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'users') {
        const response = await fetch(`${apiUrl}/admin/users`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setUsers(data.users || []);
        }
      } else if (activeTab === 'teams') {
        const response = await fetch(`${apiUrl}/admin/teams`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setTeams(data.teams || []);
        }
      } else if (activeTab === 'stats') {
        const response = await fetch(`${apiUrl}/admin/stats`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setStats(data);
        }
      }
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="admin-overlay" onClick={onClose} />
      <div className="admin-panel">
        <div className="admin-header">
          <h2>Admin Panel</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <div className="admin-tabs">
          <button
            className={activeTab === 'users' ? 'active' : ''}
            onClick={() => setActiveTab('users')}
          >
            Users
          </button>
          <button
            className={activeTab === 'teams' ? 'active' : ''}
            onClick={() => setActiveTab('teams')}
          >
            Teams
          </button>
          <button
            className={activeTab === 'stats' ? 'active' : ''}
            onClick={() => setActiveTab('stats')}
          >
            Statistics
          </button>
        </div>
        <div className="admin-content">
          {loading ? (
            <div className="loading">Loading...</div>
          ) : (
            <>
              {activeTab === 'users' && (
                <div className="admin-section">
                  <h3>All Users ({users.length})</h3>
                  <div className="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Team</th>
                          <th>Joined</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((user) => (
                          <tr key={user.user_id}>
                            <td>{user.name}</td>
                            <td>{user.email}</td>
                            <td><span className={`role-badge ${user.role}`}>{user.role}</span></td>
                            <td>{user.team_name || '-'}</td>
                            <td>{new Date(user.created_at).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {activeTab === 'teams' && (
                <div className="admin-section">
                  <h3>All Teams ({teams.length})</h3>
                  <div className="teams-grid">
                    {teams.map((team) => (
                      <div key={team.team_id} className="team-card">
                        <h4>{team.team_name}</h4>
                        <p className="team-code">Code: {team.team_code}</p>
                        <p className="team-members">Members: {team.member_count || 0}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {activeTab === 'stats' && (
                <div className="admin-section">
                  <h3>Platform Statistics</h3>
                  <div className="stats-grid">
                    <div className="stat-card">
                      <div className="stat-value">{stats.total_users || 0}</div>
                      <div className="stat-label">Total Users</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-value">{stats.total_teams || 0}</div>
                      <div className="stat-label">Total Teams</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-value">{stats.total_messages || 0}</div>
                      <div className="stat-label">Total Messages</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-value">{stats.active_users || 0}</div>
                      <div className="stat-label">Active Users (30d)</div>
                    </div>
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

export default AdminPanel;








