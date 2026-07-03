import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Code, Database, Monitor, Brain, Users, Play, ChevronRight, AlertCircle } from 'lucide-react';

const API_URL = 'http://localhost:5001/api/interviews';

const iconMap = {
  'Frontend': Monitor,
  'Backend': Database,
  'Full Stack': Code,
  'DSA': Brain,
  'HR': Users
};

function SelectInterview({ token }) {
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [difficulty, setDifficulty] = useState('Medium');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await axios.get(`${API_URL}/categories`);
        setCategories(response.data.categories);
        if (response.data.categories.length > 0) {
          setSelectedCategory(response.data.categories[0].id);
        }
      } catch (err) {
        console.error('Error fetching categories:', err);
        setError('Failed to load interview categories.');
      }
    };
    fetchCategories();
  }, []);

  const handleStartSession = async () => {
    if (!selectedCategory) {
      setError('Please select an interview category first.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.post(
        `${API_URL}/start`,
        { categoryId: selectedCategory, difficulty },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const { interviewId } = response.data;
      navigate(`/session/${interviewId}`);
    } catch (err) {
      console.error('Error starting interview session:', err);
      setError(err.response?.data?.error || 'Failed to start interview session. Please try again.');
      setLoading(false);
    }
  };

  const getCategoryIcon = (name) => {
    const IconComponent = iconMap[name] || Code;
    return <IconComponent size={24} />;
  };

  if (loading) {
    return (
      <div
        className="fade-in"
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '70vh',
          textAlign: 'center',
          padding: '2rem'
        }}
      >
        <div className="glowing-loader" style={{ padding: '3rem', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)', border: '1px solid var(--glass-border)' }}>
          <div className="spinner" style={{ width: '64px', height: '64px', borderTopColor: 'var(--primary)', borderWidth: '4px', marginBottom: '2rem', margin: '0 auto' }}></div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.8rem' }}>AI Interviewer is Crafting Questions</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: '400px', fontSize: '0.95rem' }}>
            We are analyzing your selected category and difficulty level to generate 5 highly custom technical and scenario questions using Gemini AI...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container fade-in" style={{ maxWidth: '900px', padding: '0 1rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '2.4rem', fontWeight: 800 }}>Start AI Mock Interview</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
          Select your category and difficulty. Get evaluated by Gemini AI in real-time.
        </p>
      </div>

      {error && (
        <div
          className="badge badge-danger"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            width: '100%',
            padding: '1rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '2rem',
            fontSize: '0.9rem'
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Categories Grid */}
      <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem' }}>1. Select Interview Category</h3>
      <div className="grid-3" style={{ marginBottom: '2.5rem' }}>
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <div
              key={cat.id}
              className={`glass-card interactive ${isSelected ? 'selected' : ''}`}
              style={{
                padding: '2rem 1.5rem',
                textAlign: 'center',
                cursor: 'pointer',
                borderColor: isSelected ? 'var(--primary)' : 'var(--glass-border)',
                background: isSelected ? 'rgba(139, 92, 246, 0.15)' : 'var(--bg-card)',
                boxShadow: isSelected ? '0 0 20px var(--primary-glow)' : 'var(--glass-shadow)'
              }}
              onClick={() => setSelectedCategory(cat.id)}
            >
              <div
                style={{
                  display: 'inline-flex',
                  padding: '0.8rem',
                  borderRadius: 'var(--radius-md)',
                  background: isSelected ? 'var(--primary)' : 'rgba(255, 255, 255, 0.04)',
                  color: isSelected ? '#fff' : 'var(--text-muted)',
                  marginBottom: '1rem'
                }}
              >
                {getCategoryIcon(cat.category_name)}
              </div>
              <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: isSelected ? '#fff' : 'var(--text-main)' }}>
                {cat.category_name}
              </h4>
            </div>
          );
        })}
      </div>

      {/* Difficulty Level Tabs */}
      <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem' }}>2. Choose Difficulty Level</h3>
      <div
        className="glass-card"
        style={{
          display: 'flex',
          padding: '0.5rem',
          gap: '0.5rem',
          borderRadius: 'var(--radius-md)',
          marginBottom: '3rem'
        }}
      >
        {['Easy', 'Medium', 'Hard'].map((lvl) => {
          const isActive = difficulty === lvl;
          return (
            <button
              key={lvl}
              type="button"
              className="btn"
              style={{
                flex: 1,
                padding: '0.8rem',
                background: isActive ? 'var(--primary)' : 'transparent',
                borderColor: 'transparent',
                boxShadow: isActive ? '0 4px 12px var(--primary-glow)' : 'none',
                color: isActive ? '#fff' : 'var(--text-muted)'
              }}
              onClick={() => setDifficulty(lvl)}
            >
              <span>{lvl}</span>
            </button>
          );
        })}
      </div>

      {/* Launch Action */}
      <div style={{ textAlign: 'center' }}>
        <button
          onClick={handleStartSession}
          className="btn btn-primary pulse-glow-button"
          style={{ padding: '1rem 3rem', fontSize: '1.1rem' }}
        >
          <Play size={18} fill="white" />
          <span>Launch AI Interview</span>
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}

export default SelectInterview;
