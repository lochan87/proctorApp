// Main React Application Entry Point
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import axios from 'axios';

// Import Components
import Navbar from './components/Navbar';
import Login from './components/Login';
import StudentDashboard from './components/StudentDashboard';
import ProctorDashboard from './components/ProctorDashboard';
import StudyMaterials from './components/StudyMaterials';
import Marks from './components/Marks';
import ProctorDiary from './components/ProctorDiary';
import Meetings from './components/Meetings';
import RegisterStudent from './components/RegisterStudent';

const App = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Fetch current user data
    const fetchUserData = async () => {
      try {
        const response = await axios.get('/api/user');
        setCurrentUser(response.data);
      } catch (err) {
        setError('Failed to fetch user data. Please log in again.');
        console.error('Error fetching user data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserData();
  }, []);

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '100vh' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="app">
        <Navbar user={currentUser} />
        
        {error && (
          <div className="container mt-3">
            <div className="alert alert-danger">{error}</div>
          </div>
        )}
        
        <Routes>
          <Route path="/login" element={<Login setCurrentUser={setCurrentUser} />} />
          
          {/* Protected routes */}
          <Route 
            path="/student-dashboard" 
            element={
              currentUser && currentUser.role === 'student' ? 
              <StudentDashboard user={currentUser} /> : 
              <Navigate to="/login" />
            } 
          />
          
          <Route 
            path="/proctor-dashboard" 
            element={
              currentUser && currentUser.role === 'proctor' ? 
              <ProctorDashboard user={currentUser} /> : 
              <Navigate to="/login" />
            } 
          />
          
          <Route 
            path="/study-materials" 
            element={
              currentUser ? <StudyMaterials user={currentUser} /> : <Navigate to="/login" />
            } 
          />
          
          <Route 
            path="/marks" 
            element={
              currentUser ? <Marks user={currentUser} /> : <Navigate to="/login" />
            } 
          />
          
          <Route 
            path="/proctor-diary" 
            element={
              currentUser ? <ProctorDiary user={currentUser} /> : <Navigate to="/login" />
            } 
          />
          
          <Route 
            path="/meetings" 
            element={
              currentUser ? <Meetings user={currentUser} /> : <Navigate to="/login" />
            } 
          />
          
          <Route 
            path="/register-student" 
            element={
              currentUser && currentUser.role === 'proctor' ? 
              <RegisterStudent user={currentUser} /> : 
              <Navigate to="/login" />
            } 
          />
          
          {/* Default route */}
          <Route 
            path="/" 
            element={
              currentUser ? 
                currentUser.role === 'student' ? 
                <Navigate to="/student-dashboard" /> : 
                <Navigate to="/proctor-dashboard" />
              : 
              <Navigate to="/login" />
            } 
          />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
