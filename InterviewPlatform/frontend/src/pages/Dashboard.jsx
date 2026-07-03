import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Play, Calendar, Trophy, Trash2, ChevronRight, BarChart2, Star, RefreshCw } from 'lucide-react';

const API_URL = 'http://localhost:5001/api/dashboard/stats';
const INT_API_URL = 'http://localhost:5001/api/interviews';

function Dashboard({ token }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const navigate = useNavigate();

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await axios.get(API_URL, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
      setError('Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [token]);

  const handleDelete = async (id, e) => {
    e.preventDefault();
    if (!window.confirm('Are you sure you want to delete this interview record?')) return;

    try {
      setDeletingId(id);
      await axios.delete(`${INT_API_URL}/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Refresh stats
      fetchStats();
    } catch (err) {
      console.error('Error deleting interview:', err);
      alert('Failed to delete interview record.');
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div className="spinner" style={{ width: '48px', height: '48px', borderTopColor: 'var(--primary)' }}></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', maxWidth: '500px', margin: '4rem auto' }}>
        <p style={{ color: 'var(--danger)', marginBottom: '1.5rem' }}>{error}</p>
        <button onClick={fetchStats} className="btn btn-secondary" style={{ gap: '0.5rem' }}>
          <RefreshCw size={16} />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const { totalInterviews, averageScore, categoryPerformance, progress, activeSession } = stats || {
    totalInterviews: 0,
    averageScore: 0,
    categoryPerformance: [],
    progress: [],
    activeSession: null
  };

  // Render dynamic SVG Line Chart for progress tracking
  const renderProgressChart = () => {
    if (!progress || progress.length < 2) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '200px', color: 'var(--text-dim)' }}>
          <BarChart2 size={40} style={{ marginBottom: '0.5rem' }} />
          <p style={{ fontSize: '0.9rem' }}>Take at least 2 mock interviews to view progress trends!</p>
        </div>
      );
    }

    const width = 500;
    const height = 180;
    const padding = 25;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    const maxScore = 100;
    const pointsCount = progress.length;
    
    // Map scores to chart points
    const points = progress.map((p, idx) => {
      const x = padding + (idx / (pointsCount - 1)) * chartWidth;
      const y = padding + chartHeight - (p.score / maxScore) * chartHeight;
      return { x, y, score: p.score, date: new Date(p.date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}) };
    });

    // Create line path string
    const linePath = points.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
    // Create area path string (filled down to zero)
    const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

    return (
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.4" />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="rgba(255,255,255,0.05)" strokeDasharray="3" />
          <line x1={padding} y1={padding + chartHeight/2} x2={width - padding} y2={padding + chartHeight/2} stroke="rgba(255,255,255,0.05)" strokeDasharray="3" />
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="rgba(255,255,255,0.1)" />

          {/* Area under the line */}
          <path d={areaPath} fill="url(#chartGradient)" />

          {/* Line itself */}
          <path d={linePath} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" />

          {/* Points */}
          {points.map((pt, idx) => (
            <g key={idx}>
              <circle cx={pt.x} cy={pt.y} r="5" fill="var(--bg-dark)" stroke="var(--primary)" strokeWidth="2.5" />
              <text x={pt.x} y={pt.y - 10} fill="var(--text-main)" fontSize="9" fontWeight="bold" textAnchor="middle">
                {pt.score}%
              </text>
              <text x={pt.x} y={height - 8} fill="var(--text-dim)" fontSize="8" textAnchor="middle">
                {pt.date}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'var(--success)';
    if (score >= 60) return 'var(--warning)';
    return 'var(--danger)';
  };

  // Radial score stroke setup
  const radius = 65;
  const strokeWidth = 10;
  const normalizedRadius = radius - strokeWidth * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (averageScore / 100) * circumference;

  return (
    <div className="fade-in">
      {/* Active Session Notification */}
      {activeSession && (
        <div
          className="glass-card"
          style={{
            padding: '1.2rem 2rem',
            borderLeft: '4px solid var(--primary)',
            background: 'rgba(139, 92, 246, 0.1)',
            marginBottom: '2rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem'
          }}
        >
          <div>
            <span className="badge badge-primary" style={{ marginBottom: '0.4rem' }}>Ongoing Session</span>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
              You have an active {activeSession.category} ({activeSession.difficulty}) interview!
            </h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Started on {new Date(activeSession.interview_date).toLocaleString()}
            </p>
          </div>
          <Link to={`/session/${activeSession.id}`} className="btn btn-primary">
            <span>Resume Session</span>
            <ChevronRight size={18} />
          </Link>
        </div>
      )}

      {/* Main Grid: Stats Overview */}
      <div className="grid-3" style={{ marginBottom: '2rem' }}>
        {/* Total Interviews */}
        <div className="glass-card" style={{ padding: '2rem', display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(6, 182, 212, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--secondary)'
            }}
          >
            <Trophy size={28} />
          </div>
          <div>
            <h3 style={{ fontSize: '2.2rem', fontWeight: 800 }}>{totalInterviews}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 500 }}>Total Interviews Taken</p>
          </div>
        </div>

        {/* Average Score */}
        <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div className="score-circle-wrapper" style={{ width: '100px', height: '100px' }}>
            <svg className="score-svg">
              <circle className="score-circle-bg" cx="50" cy="50" r="38" strokeWidth="6" />
              <circle
                className="score-circle-value"
                cx="50"
                cy="50"
                r="38"
                strokeWidth="6"
                stroke={getScoreColor(averageScore)}
                strokeDasharray={`${circumference} ${circumference}`}
                style={{ strokeDashoffset: circumference - (averageScore / 100) * (38 * 2 * Math.PI) }}
              />
            </svg>
            <div className="score-text">
              <span className="score-number" style={{ fontSize: '1.6rem', color: getScoreColor(averageScore) }}>
                {averageScore}%
              </span>
            </div>
          </div>
          <div>
            <h4 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Overall Accuracy</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.2rem' }}>
              Your average score evaluated by AI across all responses.
            </p>
          </div>
        </div>

        {/* Start New Session Prompt */}
        <div
          className="glass-card interactive"
          style={{
            padding: '2rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            textAlign: 'center',
            background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.15) 0%, rgba(6, 182, 212, 0.15) 100%)',
            borderColor: 'rgba(139, 92, 246, 0.2)'
          }}
          onClick={() => navigate('/start')}
        >
          <h4 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.4rem' }}>Ready for a Practice?</h4>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.2rem' }}>
            Launch a mock interview session and get AI feedback.
          </p>
          <button className="btn btn-primary" style={{ padding: '0.6rem 1.2rem', fontSize: '0.85rem' }}>
            <Play size={14} fill="white" />
            <span>Launch Mock Session</span>
          </button>
        </div>
      </div>

      {/* Second Grid: Performance Charts & Category Breakdown */}
      <div className="grid-2" style={{ marginBottom: '2.5rem' }}>
        {/* Progress Track Chart */}
        <div className="glass-card" style={{ padding: '2rem' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1.5rem' }}>Progress Tracking</h3>
          {renderProgressChart()}
        </div>

        {/* Category Breakdown list */}
        <div className="glass-card" style={{ padding: '2rem' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1.5rem' }}>Category Performance</h3>
          {categoryPerformance.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-dim)' }}>
              <p>No category scores recorded yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              {categoryPerformance.map((item, idx) => (
                <div key={idx}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.4rem', fontWeight: 600 }}>
                    <span>{item.category}</span>
                    <span style={{ color: getScoreColor(item.avgScore) }}>{item.avgScore}% ({item.count} session{item.count > 1 ? 's' : ''})</span>
                  </div>
                  <div style={{ height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '50px', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${item.avgScore}%`,
                        background: `linear-gradient(90deg, var(--primary) 0%, ${getScoreColor(item.avgScore)} 100%)`,
                        borderRadius: '50px'
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Past Interviews History list */}
      <div className="glass-card" style={{ padding: '2rem' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1.5rem' }}>Interview History</h3>
        
        {progress.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 2rem', color: 'var(--text-muted)' }}>
            <p style={{ fontSize: '1rem', marginBottom: '1.5rem' }}>You have not completed any AI Mock Interviews yet.</p>
            <Link to="/start" className="btn btn-primary">
              <Play size={16} fill="white" />
              <span>Start Your First Interview</span>
            </Link>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
                  <th style={{ padding: '1rem', color: 'var(--text-dim)', fontWeight: 600, fontSize: '0.85rem', textTransform: 'uppercase' }}>Category</th>
                  <th style={{ padding: '1rem', color: 'var(--text-dim)', fontWeight: 600, fontSize: '0.85rem', textTransform: 'uppercase' }}>Difficulty</th>
                  <th style={{ padding: '1rem', color: 'var(--text-dim)', fontWeight: 600, fontSize: '0.85rem', textTransform: 'uppercase' }}>Date</th>
                  <th style={{ padding: '1rem', color: 'var(--text-dim)', fontWeight: 600, fontSize: '0.85rem', textTransform: 'uppercase' }}>Score</th>
                  <th style={{ padding: '1rem', textAlign: 'right', color: 'var(--text-dim)', fontWeight: 600, fontSize: '0.85rem', textTransform: 'uppercase' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {progress.map((row) => (
                  <tr key={row.interview_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'background var(--transition-fast)' }} className="table-row">
                    <td style={{ padding: '1rem', fontWeight: 600 }}>{row.category}</td>
                    <td style={{ padding: '1rem' }}>
                      <span className={`badge ${row.difficulty === 'Easy' ? 'badge-success' : row.difficulty === 'Medium' ? 'badge-warning' : 'badge-danger'}`}>
                        {row.difficulty}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Calendar size={14} />
                        {new Date(row.date).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ fontWeight: 700, color: getScoreColor(row.score) }}>{row.score}%</span>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                        <Link to={`/report/${row.interview_id}`} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                          <span>View Report</span>
                        </Link>
                        <button
                          onClick={(e) => handleDelete(row.interview_id, e)}
                          className="btn btn-danger"
                          style={{ padding: '0.4rem 0.6rem', background: 'transparent', boxShadow: 'none', border: '1px solid rgba(239, 68, 68, 0.2)' }}
                          disabled={deletingId === row.interview_id}
                        >
                          {deletingId === row.interview_id ? (
                            <span className="spinner" style={{ width: '12px', height: '12px' }}></span>
                          ) : (
                            <Trash2 size={14} style={{ color: 'var(--danger)' }} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
