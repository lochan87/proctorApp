import React, { useState, useEffect } from 'react';
import axios from 'axios';

const ProctorDiary = ({ user }) => {
  const [diaryEntries, setDiaryEntries] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState('all');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        if (user.role === 'student') {
          // Fetch diary entries for student
          const response = await axios.get(`/api/diary/student/${user.profile.id}`);
          setDiaryEntries(response.data);
        } else if (user.role === 'proctor') {
          // Fetch all students assigned to this proctor
          const studentsResponse = await axios.get('/api/students');
          setStudents(studentsResponse.data);
          
          // Fetch diary entries for all students
          const allEntries = [];
          for (const student of studentsResponse.data) {
            const entriesResponse = await axios.get(`/api/diary/student/${student.id}`);
            const entriesWithStudent = entriesResponse.data.map(entry => ({
              ...entry,
              student: {
                id: student.id,
                first_name: student.first_name,
                last_name: student.last_name,
                roll_number: student.roll_number
              }
            }));
            allEntries.push(...entriesWithStudent);
          }
          
          setDiaryEntries(allEntries);
        }
      } catch (err) {
        console.error('Error fetching diary entries:', err);
        setError('Failed to load diary entries. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const getFilteredEntries = () => {
    let filtered = diaryEntries;
    
    // Sort by date (newest first)
    filtered = [...filtered].sort((a, b) => new Date(b.entry_date) - new Date(a.entry_date));
    
    if (selectedStudent !== 'all' && user.role === 'proctor') {
      filtered = filtered.filter(entry => entry.student.id === parseInt(selectedStudent));
    }
    
    if (filterStatus) {
      filtered = filtered.filter(entry => entry.status === filterStatus);
    }
    
    if (filterDateFrom) {
      const fromDate = new Date(filterDateFrom);
      filtered = filtered.filter(entry => new Date(entry.entry_date) >= fromDate);
    }
    
    if (filterDateTo) {
      const toDate = new Date(filterDateTo);
      // Add one day to include the end date
      toDate.setDate(toDate.getDate() + 1);
      filtered = filtered.filter(entry => new Date(entry.entry_date) <= toDate);
    }
    
    return filtered;
  };

  const resetFilters = () => {
    setSelectedStudent('all');
    setFilterStatus('');
    setFilterDateFrom('');
    setFilterDateTo('');
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-warning';
      case 'in-progress':
        return 'bg-info';
      case 'completed':
        return 'bg-success';
      default:
        return 'bg-secondary';
    }
  };

  if (isLoading) {
    return (
      <div className="container mt-4">
        <div className="d-flex justify-content-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mt-4">
        <div className="alert alert-danger">{error}</div>
      </div>
    );
  }

  const filteredEntries = getFilteredEntries();

  return (
    <div className="container mt-4">
      <h1>{user.role === 'student' ? 'My Proctor Diary' : 'Proctor Diary Entries'}</h1>
      
      {/* Filters */}
      <div className="card bg-dark text-light mb-4">
        <div className="card-header bg-primary text-white">
          <h5 className="mb-0">Filter Diary Entries</h5>
        </div>
        <div className="card-body">
          <div className="row g-3">
            {user.role === 'proctor' && (
              <div className="col-md-3">
                <label htmlFor="studentFilter" className="form-label">Student</label>
                <select 
                  className="form-select" 
                  id="studentFilter"
                  value={selectedStudent}
                  onChange={(e) => setSelectedStudent(e.target.value)}
                >
                  <option value="all">All Students</option>
                  {students.map(student => (
                    <option key={student.id} value={student.id}>
                      {student.first_name} {student.last_name} ({student.roll_number})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="col-md-3">
              <label htmlFor="statusFilter" className="form-label">Status</label>
              <select 
                className="form-select" 
                id="statusFilter"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div className="col-md-2">
              <label htmlFor="dateFromFilter" className="form-label">From Date</label>
              <input 
                type="date" 
                className="form-control" 
                id="dateFromFilter"
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <label htmlFor="dateToFilter" className="form-label">To Date</label>
              <input 
                type="date" 
                className="form-control" 
                id="dateToFilter"
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
              />
            </div>
            <div className="col-md-2 d-flex align-items-end">
              <button 
                className="btn btn-outline-secondary w-100" 
                onClick={resetFilters}
              >
                Reset Filters
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {user.role === 'proctor' && selectedStudent !== 'all' && (
        <div className="mb-4">
          <a 
            href={`/add_diary_entry/${selectedStudent}`} 
            className="btn btn-primary"
          >
            <i className="fas fa-plus-circle me-2"></i> Add New Diary Entry
          </a>
        </div>
      )}
      
      {/* Diary Entries */}
      {filteredEntries.length > 0 ? (
        <div className="card bg-dark text-light">
          <div className="card-body">
            <div className="list-group">
              {filteredEntries.map(entry => (
                <div key={entry.id} className="list-group-item bg-dark text-light border-secondary mb-3">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="d-flex align-items-center mb-2">
                        <h5 className="mb-0">
                          {user.role === 'proctor' && (
                            <span className="text-light">
                              {entry.student.first_name} {entry.student.last_name} ({entry.student.roll_number}) - 
                            </span>
                          )}
                          <span className="text-light ms-1">
                            {new Date(entry.entry_date).toLocaleDateString()} 
                            {new Date(entry.entry_date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                          </span>
                        </h5>
                      </div>
                      <p className="mb-2">{entry.content}</p>
                      
                      {entry.action_required && (
                        <div className="alert alert-warning">
                          <div className="d-flex justify-content-between align-items-center">
                            <h6 className="mb-0">Action Required</h6>
                            <span className={`badge ${getStatusBadgeClass(entry.status)}`}>
                              {entry.status.replace('-', ' ')}
                            </span>
                          </div>
                          <p className="mb-1">{entry.action_details}</p>
                          {entry.action_deadline && (
                            <p className="mb-0">
                              <strong>Deadline:</strong> {new Date(entry.action_deadline).toLocaleString()}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    
                    {user.role === 'proctor' && (
                      <div>
                        <a 
                          href={`/edit_diary_entry/${entry.id}`}
                          className="btn btn-sm btn-outline-warning"
                        >
                          Edit
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="alert alert-info">
          No diary entries found matching the selected filters.
        </div>
      )}
    </div>
  );
};

export default ProctorDiary;
