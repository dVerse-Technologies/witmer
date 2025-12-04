import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('individual');
  const [onboardingData, setOnboardingData] = useState({
    age: '',
    gender: '',
    education: '',
    experience: '',
    role: '', // Professional role (SALES, DEV, HC, GZ, etc.)
    industry: ''
  });
  const [professionalRole, setProfessionalRole] = useState('');
  const [demographicData, setDemographicData] = useState({
    age: '',
    location: '',
    cultural_background: '',
    gender: ''
  });
  const [consentGiven, setConsentGiven] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (!consentGiven) {
      setError('You must consent to data collection to use this platform');
      return;
    }

    setLoading(true);

    // Merge demographic data with onboarding data
    // Include professional role in onboarding_data
    const registrationData = {
      ...onboardingData,
      ...demographicData,
      role: professionalRole || onboardingData.role, // Professional role (SALES, DEV, HC, GZ, etc.)
      professional_role: professionalRole || onboardingData.role // Also store as professional_role for compatibility
    };

    const result = await register(email, password, role, registrationData, consentGiven, demographicData);

    if (result.success) {
      navigate('/chat');
    } else {
      setError(result.error || 'Registration failed');
    }

    setLoading(false);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Create Account</h2>
        <p className="auth-subtitle">Start your mental wellness journey</p>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="error-message">{error}</div>}

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="your@email.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              minLength="6"
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              type="password"
              id="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="••••••••"
              minLength="6"
            />
          </div>

          <div className="form-group">
            <label htmlFor="role">Account Type</label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
            >
              <option value="individual">Individual User</option>
              <option value="manager">Manager</option>
              <option value="enterprise_admin">Enterprise Admin</option>
            </select>
            <small style={{ color: '#666', fontSize: '0.85rem' }}>
              Your account access level (individual, manager, or admin)
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="professionalRole">Professional Role (Optional but Recommended)</label>
            <select
              id="professionalRole"
              value={professionalRole}
              onChange={(e) => setProfessionalRole(e.target.value)}
            >
              <option value="">Select your professional role</option>
              <option value="SALES">Sales</option>
              <option value="DEV">Developer / Engineering</option>
              <option value="HC">Healthcare</option>
              <option value="GZ">Government / Public Sector</option>
              <option value="HR">Human Resources</option>
              <option value="ENGINEERING">Engineering</option>
              <option value="MANAGER">Manager / Leadership</option>
              <option value="MARKETING">Marketing</option>
              <option value="FINANCE">Finance</option>
              <option value="OPERATIONS">Operations</option>
              <option value="OTHER">Other</option>
            </select>
            <small style={{ color: '#666', fontSize: '0.85rem' }}>
              Helps personalize recommendations and activity templates based on your role-specific challenges
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="age">Age (Optional)</label>
            <input
              type="number"
              id="age"
              value={demographicData.age}
              onChange={(e) => setDemographicData({...demographicData, age: e.target.value})}
              placeholder="Your age"
              min="13"
              max="120"
            />
            <small style={{ color: '#666', fontSize: '0.85rem' }}>
              Required for accurate psychometric assessment calibration
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="gender">Gender (Optional)</label>
            <select
              id="gender"
              value={demographicData.gender}
              onChange={(e) => setDemographicData({...demographicData, gender: e.target.value})}
            >
              <option value="">Prefer not to say</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
              <option value="non-binary">Non-binary</option>
              <option value="prefer-not-to-say">Prefer not to say</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="location">Location (Optional)</label>
            <input
              type="text"
              id="location"
              value={demographicData.location}
              onChange={(e) => setDemographicData({...demographicData, location: e.target.value})}
              placeholder="City, Country"
            />
            <small style={{ color: '#666', fontSize: '0.85rem' }}>
              Used for personalized recommendations based on cultural context
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="cultural_background">Cultural Background (Optional)</label>
            <input
              type="text"
              id="cultural_background"
              value={demographicData.cultural_background}
              onChange={(e) => setDemographicData({...demographicData, cultural_background: e.target.value})}
              placeholder="e.g., Asian, European, African, etc."
            />
            <small style={{ color: '#666', fontSize: '0.85rem' }}>
              Helps calibrate psychometric assessments accurately
            </small>
          </div>

          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                required
              />
              <span style={{ marginLeft: '0.5rem' }}>
                I consent to data collection for personalized recommendations and wellness support
              </span>
            </label>
          </div>

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;

