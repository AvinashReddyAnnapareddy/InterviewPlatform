import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import confetti from 'canvas-confetti';
import { ArrowLeft, CheckCircle, XCircle, Award, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';

const API_URL = 'http://localhost:5001/api/interviews/details';

function EvaluationReport({ token }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  
  // Collapse/Expand state for questions
  const [expandedQuestions, setExpandedQuestions] = useState({ 0: true });

  useEffect(() => {
    const fetchReportDetails = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await axios.get(`${API_URL}/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        const data = response.data;
        setReport(data);

        // Celebrate if score is good!
        if (data.interview?.overallScore >= 80) {
          triggerCelebration();
        }

      } catch (err) {
        console.error('Error fetching report details:', err);
        setError('Failed to load evaluation report details.');
      } finally {
        setLoading(false);
      }
    };

    fetchReportDetails();
  }, [id, token]);

  const triggerCelebration = () => {
    // Blast confetti!
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 }
    });
  };

  const toggleExpand = (index) => {
    setExpandedQuestions(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'var(--success)';
    if (score >= 60) return 'var(--warning)';
    return 'var(--danger)';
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
        <button onClick={() => navigate('/')} className="btn btn-secondary">
          Return to Dashboard
        </button>
      </div>
    );
  }

  const { interview, qaDetails } = report;
  const circumference = 38 * 2 * Math.PI;

  return (
    <div className="app-container fade-in" style={{ maxWidth: '950px', padding: '0 1rem' }}>
      {/* Back to Dashboard */}
      <button
        onClick={() => navigate('/')}
        className="btn btn-secondary"
        style={{ marginBottom: '2rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
      >
        <ArrowLeft size={16} />
        <span>Back to Dashboard</span>
      </button>

      {/* Summary Score Card */}
      <div
        className="glass-card"
        style={{
          padding: '2.5rem',
          marginBottom: '2.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '2rem',
          background: 'linear-gradient(135deg, rgba(13, 10, 29, 0.75) 0%, rgba(22, 17, 48, 0.9) 100%)'
        }}
      >
        <div style={{ flex: 1, minWidth: '280px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.8rem' }}>
            <span className="badge badge-primary">{interview.category}</span>
            <span className={`badge ${interview.difficulty === 'Easy' ? 'badge-success' : interview.difficulty === 'Medium' ? 'badge-warning' : 'badge-danger'}`}>
              {interview.difficulty}
            </span>
          </div>
          
          <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.8rem' }}>
            {interview.overallScore >= 80 ? '🎉 Exceptional Performance!' : '👍 Evaluation Complete'}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.5' }}>
            {interview.overallScore >= 80 
              ? 'Your answers showed exceptional domain knowledge and clear expression. Check details below for minor optimizations.'
              : 'Good practice session! Review the strengths, weaknesses, and suggested answers below to boost your scores in real interviews.'}
          </p>
          <div style={{ marginTop: '1.5rem', color: 'var(--text-dim)', fontSize: '0.85rem' }}>
            Taken on {new Date(interview.date).toLocaleString()}
          </div>
        </div>

        {/* Circular Radial Chart */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.8rem' }}>
          <div className="score-circle-wrapper" style={{ width: '130px', height: '130px' }}>
            <svg className="score-svg">
              <circle className="score-circle-bg" cx="50" cy="50" r="38" strokeWidth="7" />
              <circle
                className="score-circle-value"
                cx="50"
                cy="50"
                r="38"
                strokeWidth="7"
                stroke={getScoreColor(interview.overallScore)}
                strokeDasharray={`${circumference} ${circumference}`}
                style={{ strokeDashoffset: circumference - (interview.overallScore / 100) * circumference }}
              />
            </svg>
            <div className="score-text">
              <span className="score-number" style={{ fontSize: '2.2rem', color: getScoreColor(interview.overallScore) }}>
                {interview.overallScore}%
              </span>
              <span className="score-label" style={{ fontSize: '0.65rem' }}>Score</span>
            </div>
          </div>
          {interview.overallScore >= 80 && (
            <button
              onClick={triggerCelebration}
              className="btn btn-secondary"
              style={{ padding: '0.3rem 0.8rem', fontSize: '0.75rem', gap: '0.3rem', borderStyle: 'dashed' }}
            >
              <Sparkles size={12} style={{ color: 'var(--warning)' }} />
              <span>Celebrate</span>
            </button>
          )}
        </div>
      </div>

      {/* Detailed Questions evaluations */}
      <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '1.5rem' }}>Detailed Breakdown</h2>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {qaDetails.map((qa, idx) => {
          const isExpanded = expandedQuestions[idx] || false;
          
          return (
            <div
              key={qa.question_id}
              className="glass-card"
              style={{
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                borderLeft: `4px solid ${getScoreColor(qa.score)}`
              }}
            >
              {/* Question Header - Toggle Accordion */}
              <div
                onClick={() => toggleExpand(idx)}
                style={{
                  padding: '1.5rem 2rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  background: 'rgba(255,255,255,0.01)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1, paddingRight: '1rem' }}>
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minWidth: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: 'rgba(255,255,255,0.04)',
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      color: 'var(--text-muted)'
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span style={{ fontWeight: 700, fontSize: '1.1rem', lineHeight: '1.4' }}>
                    {qa.question_text}
                  </span>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '1.1rem', color: getScoreColor(qa.score) }}>
                    {qa.score}%
                  </span>
                  {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </div>
              </div>

              {/* Accordion Content */}
              {isExpanded && (
                <div style={{ padding: '0 2rem 2rem 2rem', borderTop: '1px solid rgba(255,255,255,0.03)' }}>
                  
                  {/* Candidate Answer */}
                  <div style={{ marginTop: '1.5rem', marginBottom: '1.5rem' }}>
                    <h4 style={{ fontSize: '0.85rem', color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: '0.5rem', fontWeight: 600 }}>
                      Your Response
                    </h4>
                    <div
                      style={{
                        padding: '1rem 1.2rem',
                        background: 'rgba(13, 10, 29, 0.4)',
                        border: '1px solid var(--glass-border)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.95rem',
                        lineHeight: '1.5',
                        color: qa.answer_text ? 'var(--text-main)' : 'var(--text-dim)',
                        fontStyle: qa.answer_text ? 'normal' : 'italic',
                        whiteSpace: 'pre-wrap'
                      }}
                    >
                      {qa.answer_text || '(No response was provided for this question)'}
                    </div>
                  </div>

                  {/* Strengths & Weaknesses Grids */}
                  {qa.score !== null && (
                    <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
                      {/* Strengths */}
                      <div
                        style={{
                          padding: '1.2rem',
                          background: 'rgba(16, 185, 129, 0.03)',
                          border: '1px solid rgba(16, 185, 129, 0.1)',
                          borderRadius: 'var(--radius-sm)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--success)', marginBottom: '0.6rem', fontWeight: 700, fontSize: '0.9rem' }}>
                          <CheckCircle size={16} />
                          <span>Strengths</span>
                        </div>
                        <p style={{ fontSize: '0.9rem', lineHeight: '1.5', color: 'var(--text-main)' }}>
                          {qa.strengths}
                        </p>
                      </div>

                      {/* Weaknesses */}
                      <div
                        style={{
                          padding: '1.2rem',
                          background: 'rgba(239, 68, 68, 0.03)',
                          border: '1px solid rgba(239, 68, 68, 0.1)',
                          borderRadius: 'var(--radius-sm)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--danger)', marginBottom: '0.6rem', fontWeight: 700, fontSize: '0.9rem' }}>
                          <XCircle size={16} />
                          <span>Areas to Improve</span>
                        </div>
                        <p style={{ fontSize: '0.9rem', lineHeight: '1.5', color: 'var(--text-main)' }}>
                          {qa.weaknesses}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Suggested Answer */}
                  {qa.suggested_answer && (
                    <div
                      style={{
                        padding: '1.2rem',
                        background: 'rgba(6, 182, 212, 0.03)',
                        border: '1px solid rgba(6, 182, 212, 0.1)',
                        borderRadius: 'var(--radius-sm)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--secondary)', marginBottom: '0.6rem', fontWeight: 700, fontSize: '0.9rem' }}>
                        <Award size={16} />
                        <span>Suggested Ideal Response</span>
                      </div>
                      <p style={{ fontSize: '0.9rem', lineHeight: '1.5', color: 'var(--text-main)', whiteSpace: 'pre-wrap' }}>
                        {qa.suggested_answer}
                      </p>
                    </div>
                  )}

                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default EvaluationReport;
