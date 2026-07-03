import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, ArrowRight, CheckCircle, Clock, AlertTriangle } from 'lucide-react';

const API_URL = 'http://localhost:5001/api/interviews';

function InterviewSession({ token }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [questions, setQuestions] = useState([]);
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { [questionId]: "answer" }

  // Timer state
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    const fetchInterviewDetails = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await axios.get(`${API_URL}/details/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        const { interview, qaDetails } = response.data;
        
        if (interview.status === 'completed') {
          // If already completed, redirect to the report page
          navigate(`/report/${id}`);
          return;
        }

        setCategory(interview.category);
        setDifficulty(interview.difficulty);
        setQuestions(qaDetails);

        // Populate initial answers if any exist
        const initialAnswers = {};
        qaDetails.forEach(qa => {
          initialAnswers[qa.question_id] = qa.answer_text || '';
        });
        setAnswers(initialAnswers);

        // Start timer
        timerRef.current = setInterval(() => {
          setSecondsElapsed(prev => prev + 1);
        }, 1000);

      } catch (err) {
        console.error('Error fetching interview details:', err);
        setError('Failed to load interview session details.');
      } finally {
        setLoading(false);
      }
    };

    fetchInterviewDetails();

    // Clean up timer on unmount
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [id, token, navigate]);

  const handleAnswerChange = (questionId, text) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: text
    }));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    // Validate that some answers were attempted
    const attemptedCount = Object.values(answers).filter(ans => ans.trim().length > 0).length;
    if (attemptedCount === 0) {
      if (!window.confirm('You have not answered any questions. Are you sure you want to submit a blank interview?')) {
        return;
      }
    } else if (attemptedCount < questions.length) {
      if (!window.confirm(`You left ${questions.length - attemptedCount} questions unanswered. Submit anyway?`)) {
        return;
      }
    }

    setSubmitting(true);
    setError('');
    if (timerRef.current) clearInterval(timerRef.current);

    // Format answers array
    const formattedAnswers = Object.entries(answers).map(([qId, ansText]) => ({
      questionId: Number(qId),
      answerText: ansText
    }));

    try {
      await axios.post(
        `${API_URL}/submit`,
        { interviewId: Number(id), answers: formattedAnswers },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      navigate(`/report/${id}`);
    } catch (err) {
      console.error('Error submitting interview:', err);
      setError('An error occurred while evaluating your answers. Please try again.');
      setSubmitting(false);
      
      // Resume timer
      timerRef.current = setInterval(() => {
        setSecondsElapsed(prev => prev + 1);
      }, 1000);
    }
  };

  // Format time (MM:SS)
  const formatTime = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div className="spinner" style={{ width: '48px', height: '48px', borderTopColor: 'var(--primary)' }}></div>
      </div>
    );
  }

  if (error && !submitting) {
    return (
      <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', maxWidth: '500px', margin: '4rem auto' }}>
        <AlertTriangle size={48} style={{ color: 'var(--warning)', marginBottom: '1rem' }} />
        <p style={{ color: 'var(--danger)', marginBottom: '1.5rem' }}>{error}</p>
        <button onClick={() => navigate('/')} className="btn btn-secondary">
          Return to Dashboard
        </button>
      </div>
    );
  }

  if (submitting) {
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
        <div className="glowing-loader" style={{ padding: '3.5rem', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)', border: '1px solid var(--glass-border)' }}>
          <div className="spinner" style={{ width: '64px', height: '64px', borderTopColor: 'var(--secondary)', borderWidth: '4px', marginBottom: '2rem', margin: '0 auto' }}></div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.8rem' }}>AI evaluation in progress</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: '420px', fontSize: '0.95rem' }}>
            Gemini is grading your answers, detecting your strengths, naming your weaknesses, and writing ideal templates for your study...
          </p>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  if (!currentQuestion) return null;

  const currentAnswer = answers[currentQuestion.question_id] || '';
  const wordCount = currentAnswer.trim() === '' ? 0 : currentAnswer.trim().split(/\s+/).length;

  return (
    <div className="app-container fade-in" style={{ maxWidth: '850px', padding: '0 1rem' }}>
      {/* Session Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div>
          <span className="badge badge-primary" style={{ marginRight: '0.5rem' }}>{category}</span>
          <span className={`badge ${difficulty === 'Easy' ? 'badge-success' : difficulty === 'Medium' ? 'badge-warning' : 'badge-danger'}`}>
            {difficulty}
          </span>
        </div>
        
        {/* Timer UI */}
        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)' }}>
          <Clock size={16} style={{ color: 'var(--secondary)' }} />
          <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '1.05rem', color: 'var(--secondary)' }}>
            {formatTime(secondsElapsed)}
          </span>
        </div>
      </div>

      {/* Main wizard interface */}
      <div className="glass-card" style={{ padding: '2.5rem', marginBottom: '2rem', minHeight: '380px', display: 'flex', flexDirection: 'column' }}>
        {/* Step Indicator */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase' }}>
            Question {currentIndex + 1} of {questions.length}
          </span>
          <div style={{ display: 'flex', gap: '3px' }}>
            {questions.map((_, idx) => (
              <div
                key={idx}
                style={{
                  width: '16px',
                  height: '6px',
                  borderRadius: '10px',
                  background: idx === currentIndex ? 'var(--primary)' : idx < currentIndex ? 'var(--secondary)' : 'rgba(255,255,255,0.06)'
                }}
              />
            ))}
          </div>
        </div>

        {/* Question Text */}
        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '2rem', lineHeight: '1.4' }}>
          {currentQuestion.question_text}
        </h2>

        {/* Answer Box */}
        <div className="form-group" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <label className="form-label">Your Response</label>
          <textarea
            placeholder="Type your detailed answer here... Try to explain core concepts, outline workflows, and reference relevant technical details."
            className="form-input"
            style={{
              flex: 1,
              minHeight: '180px',
              resize: 'vertical',
              padding: '1rem',
              lineHeight: '1.5',
              fontSize: '0.95rem'
            }}
            value={currentAnswer}
            onChange={(e) => handleAnswerChange(currentQuestion.question_id, e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.6rem', fontSize: '0.8rem', color: 'var(--text-dim)' }}>
            <span>Include code blocks or details if applicable.</span>
            <span>{wordCount} word{wordCount !== 1 ? 's' : ''} ({currentAnswer.length} char{currentAnswer.length !== 1 ? 's' : ''})</span>
          </div>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          onClick={handlePrev}
          className="btn btn-secondary"
          disabled={currentIndex === 0}
          style={{ padding: '0.7rem 1.4rem' }}
        >
          <ArrowLeft size={16} />
          <span>Previous</span>
        </button>

        {currentIndex === questions.length - 1 ? (
          <button
            onClick={handleSubmit}
            className="btn btn-accent pulse-glow-button"
            style={{ padding: '0.7rem 2rem', gap: '0.5rem' }}
          >
            <span>Submit Interview</span>
            <CheckCircle size={16} />
          </button>
        ) : (
          <button
            onClick={handleNext}
            className="btn btn-primary"
            style={{ padding: '0.7rem 1.4rem' }}
          >
            <span>Next Question</span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

export default InterviewSession;
