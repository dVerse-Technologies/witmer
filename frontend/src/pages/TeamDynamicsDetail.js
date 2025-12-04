import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './TeamDynamicsDetail.css';

const TeamDynamicsDetail = () => {
  const { teamId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  const [teamInfo, setTeamInfo] = useState(null);
  const [dynamicsAnalysis, setDynamicsAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadTeamData();
  }, [teamId]);

  const loadTeamData = async () => {
    try {
      setLoading(true);
      setError('');

      const [insightsRes, dynamicsRes] = await Promise.all([
        axios.get(`${apiUrl}/admin/teams/${teamId}/insights`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${apiUrl}/admin/teams/${teamId}/dynamics`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      setTeamInfo(insightsRes.data.team);
      setDynamicsAnalysis(dynamicsRes.data.analysis);
    } catch (error) {
      console.error('Error loading team data:', error);
      setError('Failed to load team data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="team-dynamics-detail">
        <div className="loading">Loading team dynamics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="team-dynamics-detail">
        <div className="error-message">{error}</div>
        <button onClick={() => navigate('/admin')} className="back-button">
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (!teamInfo) {
    return (
      <div className="team-dynamics-detail">
        <div className="error-message">Team not found</div>
        <button onClick={() => navigate('/admin')} className="back-button">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const insights = teamInfo.insights || {};

  return (
    <div className="team-dynamics-detail">
      <div className="detail-header">
        <button onClick={() => navigate('/admin')} className="back-button">
          ← Back to Dashboard
        </button>
        <h2>Team Dynamics: {teamInfo.team_name}</h2>
        {teamInfo.organization_name && (
          <p className="org-name">{teamInfo.organization_name}</p>
        )}
      </div>

      <div className="team-overview-card">
        <h3>Team Overview</h3>
        <div className="overview-grid">
          <div className="overview-item">
            <span className="overview-label">Team Name:</span>
            <span className="overview-value">{teamInfo.team_name}</span>
          </div>
          {teamInfo.organization_name && (
            <div className="overview-item">
              <span className="overview-label">Organization:</span>
              <span className="overview-value">{teamInfo.organization_name}</span>
            </div>
          )}
          <div className="overview-item">
            <span className="overview-label">Total Members:</span>
            <span className="overview-value">{teamInfo.member_count}</span>
          </div>
        </div>
      </div>

      {insights.engagement && (
        <div className="insights-section">
          <h3>Aggregated Insights</h3>
          
          <div className="insights-grid">
            <div className="insight-card">
              <h4>Engagement</h4>
              <div className="insight-metrics">
                <div className="insight-metric">
                  <span className="metric-label">Active Members:</span>
                  <span className="metric-value">
                    {insights.engagement.active_members || 0}
                  </span>
                </div>
                <div className="insight-metric">
                  <span className="metric-label">Total Messages:</span>
                  <span className="metric-value">
                    {insights.engagement.total_messages || 0}
                  </span>
                </div>
                <div className="insight-metric">
                  <span className="metric-label">Average Mood Score:</span>
                  <span className="metric-value">
                    {insights.engagement.avg_mood_score
                      ? insights.engagement.avg_mood_score.toFixed(1)
                      : 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            {insights.assessments && (
              <div className="insight-card">
                <h4>Assessments</h4>
                <div className="insight-metrics">
                  <div className="insight-metric">
                    <span className="metric-label">Total:</span>
                    <span className="metric-value">
                      {insights.assessments.total || 0}
                    </span>
                  </div>
                  <div className="insight-metric">
                    <span className="metric-label">Completed:</span>
                    <span className="metric-value">
                      {insights.assessments.completed || 0}
                    </span>
                  </div>
                  <div className="insight-metric">
                    <span className="metric-label">Completion Rate:</span>
                    <span className="metric-value">
                      {insights.assessments.completion_rate?.toFixed(1) || 0}%
                    </span>
                  </div>
                </div>
              </div>
            )}

            {insights.assignments && (
              <div className="insight-card">
                <h4>Assignments</h4>
                <div className="insight-metrics">
                  <div className="insight-metric">
                    <span className="metric-label">Total:</span>
                    <span className="metric-value">
                      {insights.assignments.total || 0}
                    </span>
                  </div>
                  <div className="insight-metric">
                    <span className="metric-label">Completed:</span>
                    <span className="metric-value">
                      {insights.assignments.completed || 0}
                    </span>
                  </div>
                  <div className="insight-metric">
                    <span className="metric-label">Completion Rate:</span>
                    <span className="metric-value">
                      {insights.assignments.completion_rate?.toFixed(1) || 0}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {insights.mood_trend && insights.mood_trend.length > 0 && (
            <div className="mood-trend-card">
              <h4>Mood Trend (Last 30 Days)</h4>
              <div className="mood-trend-chart">
                {insights.mood_trend.map((point, index) => (
                  <div key={index} className="mood-point">
                    <div
                      className="mood-bar"
                      style={{
                        height: `${(point.avg_mood / 5) * 100}%`,
                        minHeight: '4px'
                      }}
                      title={`${new Date(point.date).toLocaleDateString()}: ${point.avg_mood.toFixed(1)}`}
                    />
                    <span className="mood-date">
                      {new Date(point.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="dynamics-analysis-section">
        <h3>LLM-Generated Team Dynamics Analysis</h3>
        {dynamicsAnalysis ? (
          <div className="analysis-card">
            <div className="analysis-header">
              <span className="analysis-date">
                Generated: {new Date(dynamicsAnalysis.generated_at).toLocaleDateString()}
              </span>
            </div>
            <div className="analysis-content">
              {dynamicsAnalysis.analysis_data && (
                <>
                  {typeof dynamicsAnalysis.analysis_data.analysis === 'string' ? (
                    <div className="analysis-text">
                      <pre>{dynamicsAnalysis.analysis_data.analysis}</pre>
                    </div>
                  ) : (
                    <div className="analysis-structured">
                      {dynamicsAnalysis.analysis_data.analysis && (
                        <div className="analysis-item">
                          <h5>Analysis</h5>
                          <p>{JSON.stringify(dynamicsAnalysis.analysis_data.analysis, null, 2)}</p>
                        </div>
                      )}
                      {dynamicsAnalysis.analysis_data.team_size && (
                        <div className="analysis-item">
                          <h5>Team Size</h5>
                          <p>{dynamicsAnalysis.analysis_data.team_size}</p>
                        </div>
                      )}
                      {dynamicsAnalysis.analysis_data.roles && (
                        <div className="analysis-item">
                          <h5>Roles</h5>
                          <p>{dynamicsAnalysis.analysis_data.roles.join(', ')}</p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="no-analysis">
            <p>No team dynamics analysis available for this team.</p>
            <p className="hint">Managers can generate analysis from their dashboard.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeamDynamicsDetail;

