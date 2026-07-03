import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import SelectInterview from './pages/SelectInterview';
import InterviewSession from './pages/InterviewSession';
import EvaluationReport from './pages/EvaluationReport';
import Profile from './pages/Profile';
import './App.css';

function App() {
  const [token, setToken] = useState(localStorage.getItem('interview_token') || null);
  const [user, setUser] = useState(null);

  // Read user details from storage if token exists
  useEffect(() => {
    const storedUser = localStorage.getItem('interview_user');
    if (token && storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Failed to parse user details', e);
      }
    }
  }, [token]);

  const handleLoginSuccess = (newToken, newUser) => {
    localStorage.setItem('interview_token', newToken);
    localStorage.setItem('interview_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('interview_token');
    localStorage.removeItem('interview_user');
    setToken(null);
    setUser(null);
  };

  const handleProfileNameUpdate = (newName) => {
    if (user) {
      const updatedUser = { ...user, name: newName };
      localStorage.setItem('interview_user', JSON.stringify(updatedUser));
      setUser(updatedUser);
    }
  };

  const isAuth = !!token;

  return (
    <Router>
      <div className="app-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {/* Navigation Header */}
        <Navbar user={user} onLogout={handleLogout} />

        <main className="app-container" style={{ flex: 1 }}>
          <Routes>
            {/* Authenticated Routes */}
            <Route
              path="/"
              element={isAuth ? <Dashboard token={token} /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/start"
              element={isAuth ? <SelectInterview token={token} /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/session/:id"
              element={isAuth ? <InterviewSession token={token} /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/report/:id"
              element={isAuth ? <EvaluationReport token={token} /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/profile"
              element={
                isAuth ? (
                  <Profile token={token} onProfileUpdate={handleProfileNameUpdate} />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />

            {/* Guest Routes */}
            <Route
              path="/login"
              element={!isAuth ? <Auth onLoginSuccess={handleLoginSuccess} /> : <Navigate to="/" replace />}
            />

            {/* Catch-all Redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
