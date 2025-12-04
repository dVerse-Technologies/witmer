import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import './Header.css';

const Header = () => {
  const { logout, token, user } = useAuth();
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
            <Link 
              to="/recommendations" 
              className={`nav-link ${location.pathname === '/recommendations' ? 'active' : ''}`}
            >
              Recommendations
            </Link>
            <Link 
              to="/favorites" 
              className={`nav-link ${location.pathname === '/favorites' ? 'active' : ''}`}
            >
              Favorites
            </Link>
            <Link 
              to="/calendar" 
              className={`nav-link ${location.pathname === '/calendar' ? 'active' : ''}`}
            >
              Calendar
            </Link>
            <Link 
              to="/library" 
              className={`nav-link ${location.pathname === '/library' ? 'active' : ''}`}
            >
              Library
            </Link>
            {(user?.role === 'manager' || user?.role === 'enterprise_admin') && (
              <Link 
                to="/manager" 
                className={`nav-link ${location.pathname === '/manager' ? 'active' : ''}`}
              >
                Manager
              </Link>
            )}
            {user?.role === 'enterprise_admin' && (
              <Link 
                to="/admin" 
                className={`nav-link ${location.pathname === '/admin' ? 'active' : ''}`}
              >
                Admin
              </Link>
            )}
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

