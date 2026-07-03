import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { User, BookOpen, MapPin, Calendar, Award, Link2, Check, AlertCircle } from 'lucide-react';

const API_URL = 'http://localhost:5001/api/profile';

function Profile({ token, onProfileUpdate }) {
  const [name, setName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [branch, setBranch] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [skills, setSkills] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await axios.get(API_URL, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        const { profile } = response.data;
        if (profile) {
          setName(profile.name || '');
          setCollegeName(profile.college_name || '');
          setBranch(profile.branch || '');
          setGraduationYear(profile.graduation_year || '');
          setSkills(profile.skills || '');
          setResumeUrl(profile.resume_url || '');
        }
      } catch (err) {
        console.error('Error fetching profile:', err);
        setError('Failed to load profile details.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await axios.put(
        API_URL,
        {
          name,
          collegeName,
          branch,
          graduationYear: graduationYear ? Number(graduationYear) : null,
          skills,
          resumeUrl
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess('Profile updated successfully!');
      
      // Update global context name if changed
      if (onProfileUpdate) {
        onProfileUpdate(name);
      }

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err.response?.data?.error || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div className="spinner" style={{ width: '48px', height: '48px', borderTopColor: 'var(--primary)' }}></div>
      </div>
    );
  }

  return (
    <div className="app-container fade-in" style={{ maxWidth: '800px', padding: '0 1rem' }}>
      <div style={{ marginBottom: '2.5rem' }}>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 800 }}>Profile Management</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '0.4rem' }}>
          Update your academic, technical, and professional details to help personalize interview sessions.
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

      {success && (
        <div
          className="badge badge-success"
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
          <Check size={18} />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="glass-card" style={{ padding: '2.5rem' }}>
        <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
          {/* Full Name */}
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <div style={{ position: 'relative' }}>
              <User
                size={18}
                style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-dim)'
                }}
              />
              <input
                type="text"
                placeholder="John Doe"
                className="form-input"
                style={{ paddingLeft: '2.8rem' }}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={saving}
              />
            </div>
          </div>

          {/* College Name */}
          <div className="form-group">
            <label className="form-label">College/University</label>
            <div style={{ position: 'relative' }}>
              <BookOpen
                size={18}
                style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-dim)'
                }}
              />
              <input
                type="text"
                placeholder="MIT, Stanford, etc."
                className="form-input"
                style={{ paddingLeft: '2.8rem' }}
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                disabled={saving}
              />
            </div>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
          {/* Branch / Major */}
          <div className="form-group">
            <label className="form-label">Branch/Field of Study</label>
            <div style={{ position: 'relative' }}>
              <MapPin
                size={18}
                style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-dim)'
                }}
              />
              <input
                type="text"
                placeholder="Computer Science, ECE, etc."
                className="form-input"
                style={{ paddingLeft: '2.8rem' }}
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                disabled={saving}
              />
            </div>
          </div>

          {/* Graduation Year */}
          <div className="form-group">
            <label className="form-label">Graduation Year</label>
            <div style={{ position: 'relative' }}>
              <Calendar
                size={18}
                style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-dim)'
                }}
              />
              <input
                type="number"
                placeholder="2026"
                className="form-input"
                style={{ paddingLeft: '2.8rem' }}
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                disabled={saving}
              />
            </div>
          </div>
        </div>

        {/* Skills Tag-like block */}
        <div className="form-group" style={{ marginBottom: '1.5rem' }}>
          <label className="form-label">Key Skills (Comma separated)</label>
          <div style={{ position: 'relative' }}>
            <Award
              size={18}
              style={{
                position: 'absolute',
                left: '1rem',
                top: '24px',
                color: 'var(--text-dim)'
              }}
            />
            <textarea
              placeholder="React, Node.js, Python, System Design, SQL"
              className="form-input"
              style={{ paddingLeft: '2.8rem', minHeight: '80px', paddingTop: '0.9rem', resize: 'vertical' }}
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              disabled={saving}
            />
          </div>
          {skills && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.8rem' }}>
              {skills.split(',').map((skill, index) => {
                const s = skill.trim();
                if (!s) return null;
                return (
                  <span key={index} className="badge badge-primary" style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}>
                    {s}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Resume URL */}
        <div className="form-group" style={{ marginBottom: '2.5rem' }}>
          <label className="form-label">Resume Link (PDF URL or Drive Link)</label>
          <div style={{ position: 'relative' }}>
            <Link2
              size={18}
              style={{
                position: 'absolute',
                left: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-dim)'
              }}
            />
            <input
              type="url"
              placeholder="https://drive.google.com/..."
              className="form-input"
              style={{ paddingLeft: '2.8rem' }}
              value={resumeUrl}
              onChange={(e) => setResumeUrl(e.target.value)}
              disabled={saving}
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.9rem' }} disabled={saving}>
          {saving ? <span className="spinner"></span> : 'Save Profile Details'}
        </button>
      </form>
    </div>
  );
}

export default Profile;
