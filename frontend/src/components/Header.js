import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import './Header.css';

const Header = () => {
  const { logout, token } = useAuth();
  const location = useLocation();
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  return (
    <header className="app-header">
      <div className="header-content">
        <h1>Mindn 2.0</h1>
        <div className="header-actions">
          <nav className="header-nav">
            <Link 
              to="/chat" 
              className={`nav-link ${location.pathname === '/chat' ? 'active' : ''}`}
            >
              Chat
            </Link>
            <Link 
              to="/dashboard" 
              className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
            >
              Dashboard
            </Link>
          </nav>
          <NotificationBell apiUrl={apiUrl} token={token} />
          <button className="logout-button" onClick={logout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;

