import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Terminal, LogOut, BarChart2, User, Play } from 'lucide-react';

function Navbar({ user, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  const isActive = (path) => location.pathname === path;

  return (
    <header className="navbar glass-card" style={{ marginBottom: '2rem', padding: '1rem 2rem' }}>
      <div className="logo-container" style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>
        <Terminal className="logo-icon" style={{ color: 'var(--primary)', width: '28px', height: '28px' }} />
        <span className="logo-text">InterviewAI</span>
      </div>

      <nav className="nav-links">
        <Link
          to="/"
          className={`nav-btn ${isActive('/') ? 'active' : ''}`}
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <BarChart2 size={16} />
          <span>Dashboard</span>
        </Link>
        
        <Link
          to="/start"
          className={`nav-btn ${isActive('/start') ? 'active' : ''}`}
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <Play size={16} />
          <span>Start Interview</span>
        </Link>

        <Link
          to="/profile"
          className={`nav-btn ${isActive('/profile') ? 'active' : ''}`}
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <User size={16} />
          <span>Profile</span>
        </Link>

        <button
          onClick={onLogout}
          className="nav-btn"
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--danger)' }}
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </nav>
    </header>
  );
}

export default Navbar;
