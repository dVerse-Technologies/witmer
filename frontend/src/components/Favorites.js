import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './Favorites.css';

const Favorites = () => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { token } = useAuth();
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${apiUrl}/favorites`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setFavorites(response.data.favorites || []);
    } catch (error) {
      console.error('Error loading favorites:', error);
      setError('Failed to load favorites');
    } finally {
      setLoading(false);
    }
  };

  const removeFavorite = async (contentType, contentId) => {
    try {
      await axios.delete(`${apiUrl}/favorites/${contentType}/${contentId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setFavorites(favorites.filter(fav => 
        !(fav.content_type === contentType && fav.content_id === contentId)
      ));
    } catch (error) {
      console.error('Error removing favorite:', error);
      setError('Failed to remove favorite');
    }
  };

  if (loading) {
    return (
      <div className="favorites-container">
        <div className="loading">Loading favorites...</div>
      </div>
    );
  }

  return (
    <div className="favorites-container">
      <h2>My Favorites</h2>
      
      {error && <div className="error-message">{error}</div>}

      {favorites.length === 0 ? (
        <div className="empty-state">
          <p>You haven't favorited any content yet.</p>
          <p>Start exploring and add items to your favorites!</p>
        </div>
      ) : (
        <div className="favorites-grid">
          {favorites.map((favorite) => (
            <div key={favorite.id} className="favorite-item">
              <div className="favorite-content">
                <h3>{favorite.title || `${favorite.content_type} #${favorite.content_id}`}</h3>
                {favorite.description && (
                  <p className="favorite-description">{favorite.description}</p>
                )}
                <div className="favorite-meta">
                  <span className="content-type-badge">{favorite.content_type}</span>
                  <span className="favorite-date">
                    Added {new Date(favorite.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <button
                className="remove-favorite-btn"
                onClick={() => removeFavorite(favorite.content_type, favorite.content_id)}
                title="Remove from favorites"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Favorites;

