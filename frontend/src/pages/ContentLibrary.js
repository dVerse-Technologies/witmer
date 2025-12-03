import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import ContentCard from '../components/ContentCard';
import ContentDetailModal from '../components/ContentDetailModal';
import './ContentLibrary.css';

const ContentLibrary = () => {
  const { token } = useAuth();
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedContent, setSelectedContent] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Filters
  const [contentType, setContentType] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  
  // Pagination
  const [pagination, setPagination] = useState({
    total: 0,
    limit: 20,
    offset: 0,
    has_more: false
  });

  // Available options
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);

  useEffect(() => {
    loadContent();
  }, [contentType, category, difficulty, searchQuery, pagination.offset]);

  useEffect(() => {
    loadCategories();
    loadTags();
  }, [contentType, category]);

  const loadContent = async () => {
    try {
      setLoading(true);
      setError('');

      const params = {
        limit: pagination.limit,
        offset: pagination.offset
      };

      if (contentType) params.content_type = contentType;
      if (category) params.category = category;
      if (difficulty) params.difficulty_level = difficulty;
      if (searchQuery) params.search = searchQuery;

      const response = await axios.get(`${apiUrl}/content`, {
        params,
        headers: { Authorization: `Bearer ${token}` }
      });

      if (pagination.offset === 0) {
        setContent(response.data.content || []);
      } else {
        setContent(prev => [...prev, ...(response.data.content || [])]);
      }

      setPagination(response.data.pagination || pagination);
    } catch (error) {
      console.error('Error loading content:', error);
      setError('Failed to load content');
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const params = contentType ? { content_type: contentType } : {};
      const response = await axios.get(`${apiUrl}/content/categories`, {
        params,
        headers: { Authorization: `Bearer ${token}` }
      });
      setCategories(response.data.categories || []);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const loadTags = async () => {
    try {
      const params = {};
      if (contentType) params.content_type = contentType;
      if (category) params.category = category;
      const response = await axios.get(`${apiUrl}/content/tags`, {
        params,
        headers: { Authorization: `Bearer ${token}` }
      });
      setTags(response.data.tags || []);
    } catch (error) {
      console.error('Error loading tags:', error);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, offset: 0 }));
    loadContent();
  };

  const handleFilterChange = () => {
    setPagination(prev => ({ ...prev, offset: 0 }));
  };

  const handleViewContent = async (contentItem) => {
    try {
      const response = await axios.get(`${apiUrl}/content/${contentItem.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedContent(response.data);
      setIsModalOpen(true);
    } catch (error) {
      console.error('Error loading content details:', error);
      // Fallback to basic content
      setSelectedContent(contentItem);
      setIsModalOpen(true);
    }
  };

  const handleSchedule = (contentItem) => {
    // Navigate to calendar with pre-filled content
    window.location.href = `/calendar?schedule=${contentItem.id}&type=${contentItem.content_type}`;
  };

  const handleFavoriteToggle = (contentId, isFavorite) => {
    setContent(prev =>
      prev.map(item =>
        item.id === contentId ? { ...item, is_favorite: isFavorite } : item
      )
    );
    if (selectedContent && selectedContent.id === contentId) {
      setSelectedContent(prev => ({ ...prev, is_favorite: isFavorite }));
    }
  };

  const loadMore = () => {
    if (pagination.has_more && !loading) {
      setPagination(prev => ({
        ...prev,
        offset: prev.offset + prev.limit
      }));
    }
  };

  return (
    <div className="content-library">
      <div className="content-library-header">
        <h1>Content Library</h1>
        <p>Browse programs, masterclasses, tools, and micro-habits</p>
      </div>

      <div className="content-library-filters">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search content..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          <button type="submit" className="search-button">
            🔍 Search
          </button>
        </form>

        <div className="filter-group">
          <label>Content Type:</label>
          <select
            value={contentType}
            onChange={(e) => {
              setContentType(e.target.value);
              handleFilterChange();
            }}
            className="filter-select"
          >
            <option value="">All Types</option>
            <option value="program">Programs</option>
            <option value="masterclass">Masterclasses</option>
            <option value="tool">Tools</option>
            <option value="micro_habit">Micro-Habits</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Category:</label>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              handleFilterChange();
            }}
            className="filter-select"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.name} value={cat.name}>
                {cat.name} ({cat.count})
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Difficulty:</label>
          <select
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              handleFilterChange();
            }}
            className="filter-select"
          >
            <option value="">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>

        <div className="view-mode-toggle">
          <button
            className={viewMode === 'grid' ? 'active' : ''}
            onClick={() => setViewMode('grid')}
            title="Grid View"
          >
            ⊞
          </button>
          <button
            className={viewMode === 'list' ? 'active' : ''}
            onClick={() => setViewMode('list')}
            title="List View"
          >
            ☰
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading && content.length === 0 ? (
        <div className="loading">Loading content...</div>
      ) : content.length === 0 ? (
        <div className="empty-state">
          <p>No content found matching your filters.</p>
          <button onClick={() => {
            setContentType('');
            setCategory('');
            setDifficulty('');
            setSearchQuery('');
            handleFilterChange();
          }}>
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <div className={`content-grid ${viewMode === 'list' ? 'list-view' : ''}`}>
            {content.map((item) => (
              <ContentCard
                key={item.id}
                content={item}
                onFavoriteToggle={handleFavoriteToggle}
                onSchedule={handleSchedule}
                onView={handleViewContent}
              />
            ))}
          </div>

          {pagination.has_more && (
            <div className="load-more-container">
              <button
                onClick={loadMore}
                disabled={loading}
                className="load-more-button"
              >
                {loading ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}

          <div className="content-library-footer">
            Showing {content.length} of {pagination.total} items
          </div>
        </>
      )}

      <ContentDetailModal
        content={selectedContent}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedContent(null);
        }}
        onSchedule={handleSchedule}
      />
    </div>
  );
};

export default ContentLibrary;

