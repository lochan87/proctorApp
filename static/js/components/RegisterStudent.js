import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const RegisterStudent = ({ user }) => {
  // User account form
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Student profile form
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [batch, setBatch] = useState('');
  const [department, setDepartment] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [formStep, setFormStep] = useState(1); // 1 for account, 2 for profile
  
  const navigate = useNavigate();
  
  useEffect(() => {
    // Check if user is a proctor
    if (user.role !== 'proctor' || !user.profile) {
      setError('Access denied. Only proctors can register students.');
      navigate('/');
    }
  }, [user, navigate]);
  
  const validateAccountForm = () => {
    if (!username || !email || !password || !confirmPassword) {
      setError('All fields are required');
      return false;
    }
    
    if (username.length < 4) {
      setError('Username must be at least 4 characters long');
      return false;
    }
    
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Please enter a valid email address');
      return false;
    }
    
    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return false;
    }
    
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return false;
    }
    
    return true;
  };
  
  const validateProfileForm = () => {
    if (!firstName || !lastName || !rollNumber || !batch || !department) {
      setError('All fields are required');
      return false;
    }
    
    return true;
  };
  
  const handleNextStep = (e) => {
    e.preventDefault();
    if (validateAccountForm()) {
      setError('');
      setFormStep(2);
    }
  };
  
  const handlePrevStep = () => {
    setFormStep(1);
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateProfileForm()) {
      return;
    }
    
    setIsLoading(true);
    setError('');
    
    try {
      // Format the data for submission
      const formData = new FormData();
      
      // Account details
      formData.append('username', username);
      formData.append('email', email);
      formData.append('password', password);
      formData.append('password2', confirmPassword);
      formData.append('role', 'student');
      
      // Student profile details
      formData.append('first_name', firstName);
      formData.append('last_name', lastName);
      formData.append('roll_number', rollNumber);
      formData.append('batch', batch);
      formData.append('department', department);
      formData.append('proctor_id', user.profile.id);
      
      // Submit the form
      const response = await axios.post('/register_student', formData);
      
      if (response.status === 200) {
        // Redirect to the proctor dashboard on success
        navigate('/proctor-dashboard');
      }
    } catch (err) {
      console.error('Registration error:', err);
      setError(err.response?.data?.error || 'Failed to register student. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="container mt-4">
      <h1>Register New Student</h1>
      <p className="lead">Complete the form below to register a new student and assign them to your proctor group.</p>
      
      {error && <div className="alert alert-danger">{error}</div>}
      
      <div className="card bg-dark text-light">
        <div className="card-header bg-primary text-white">
          <ul className="nav nav-tabs card-header-tabs">
            <li className="nav-item">
              <button 
                className={`nav-link ${formStep === 1 ? 'active bg-primary text-white' : 'text-light'}`}
                onClick={() => setFormStep(1)}
                type="button"
              >
                1. Account Details
              </button>
            </li>
            <li className="nav-item">
              <button 
                className={`nav-link ${formStep === 2 ? 'active bg-primary text-white' : 'text-light'}`}
                onClick={() => formStep === 1 ? null : setFormStep(2)}
                type="button"
                disabled={formStep === 1}
              >
                2. Student Profile
              </button>
            </li>
          </ul>
        </div>
        <div className="card-body">
          {formStep === 1 ? (
            // Account Details Form
            <form onSubmit={handleNextStep}>
              <div className="mb-3">
                <label htmlFor="username" className="form-label">Username</label>
                <input
                  type="text"
                  className="form-control"
                  id="username"
                  placeholder="Enter username (min. 4 characters)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  minLength="4"
                />
              </div>
              
              <div className="mb-3">
                <label htmlFor="email" className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  id="email"
                  placeholder="Enter email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              
              <div className="mb-3">
                <label htmlFor="password" className="form-label">Password</label>
                <input
                  type="password"
                  className="form-control"
                  id="password"
                  placeholder="Enter password (min. 8 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength="8"
                />
              </div>
              
              <div className="mb-3">
                <label htmlFor="confirmPassword" className="form-label">Confirm Password</label>
                <input
                  type="password"
                  className="form-control"
                  id="confirmPassword"
                  placeholder="Confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              
              <div className="d-grid gap-2">
                <button type="submit" className="btn btn-primary">
                  Next <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            </form>
          ) : (
            // Student Profile Form
            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label htmlFor="firstName" className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-control"
                    id="firstName"
                    placeholder="Enter first name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
                
                <div className="col-md-6">
                  <label htmlFor="lastName" className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-control"
                    id="lastName"
                    placeholder="Enter last name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>
              </div>
              
              <div className="mb-3 mt-3">
                <label htmlFor="rollNumber" className="form-label">Roll Number</label>
                <input
                  type="text"
                  className="form-control"
                  id="rollNumber"
                  placeholder="Enter roll number"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  required
                />
              </div>
              
              <div className="mb-3">
                <label htmlFor="batch" className="form-label">Batch</label>
                <input
                  type="text"
                  className="form-control"
                  id="batch"
                  placeholder="Enter batch (e.g., 2022-2026)"
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  required
                />
              </div>
              
              <div className="mb-3">
                <label htmlFor="department" className="form-label">Department</label>
                <input
                  type="text"
                  className="form-control"
                  id="department"
                  placeholder="Enter department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  required
                />
              </div>
              
              <div className="d-flex justify-content-between">
                <button 
                  type="button" 
                  className="btn btn-outline-secondary" 
                  onClick={handlePrevStep}
                >
                  <i className="fas fa-chevron-left"></i> Back
                </button>
                
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Registering...
                    </>
                  ) : 'Register Student'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default RegisterStudent;
