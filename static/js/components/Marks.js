import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Marks = ({ user }) => {
  const [marks, setMarks] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState('all');
  const [filterSemester, setFilterSemester] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [semesters, setSemesters] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        if (user.role === 'student') {
          // Fetch marks for student
          const response = await axios.get(`/api/marks/student/${user.profile.id}`);
          setMarks(response.data);
          
          // Extract unique semesters and subjects
          const uniqueSemesters = [...new Set(response.data.map(mark => mark.semester))];
          const uniqueSubjects = [...new Set(response.data.map(mark => mark.subject))];
          
          setSemesters(uniqueSemesters);
          setSubjects(uniqueSubjects);
        } else if (user.role === 'proctor') {
          // Fetch all students assigned to this proctor
          const studentsResponse = await axios.get('/api/students');
          setStudents(studentsResponse.data);
          
          // Fetch marks for all students
          const allMarks = [];
          for (const student of studentsResponse.data) {
            const marksResponse = await axios.get(`/api/marks/student/${student.id}`);
            const marksWithStudent = marksResponse.data.map(mark => ({
              ...mark,
              student: {
                id: student.id,
                first_name: student.first_name,
                last_name: student.last_name,
                roll_number: student.roll_number
              }
            }));
            allMarks.push(...marksWithStudent);
          }
          
          setMarks(allMarks);
          
          // Extract unique semesters and subjects
          const uniqueSemesters = [...new Set(allMarks.map(mark => mark.semester))];
          const uniqueSubjects = [...new Set(allMarks.map(mark => mark.subject))];
          
          setSemesters(uniqueSemesters);
          setSubjects(uniqueSubjects);
        }
      } catch (err) {
        console.error('Error fetching marks data:', err);
        setError('Failed to load marks. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const getFilteredMarks = () => {
    let filtered = marks;
    
    if (selectedStudent !== 'all' && user.role === 'proctor') {
      filtered = filtered.filter(mark => mark.student.id === parseInt(selectedStudent));
    }
    
    if (filterSemester) {
      filtered = filtered.filter(mark => mark.semester === filterSemester);
    }
    
    if (filterSubject) {
      filtered = filtered.filter(mark => mark.subject === filterSubject);
    }
    
    return filtered;
  };

  const calculateAverage = (filteredMarks) => {
    if (filteredMarks.length === 0) return 0;
    
    const percentage = filteredMarks.reduce((sum, mark) => 
      sum + (mark.marks_obtained / mark.total_marks * 100), 0) / filteredMarks.length;
    
    return percentage.toFixed(2);
  };

  const resetFilters = () => {
    setSelectedStudent('all');
    setFilterSemester('');
    setFilterSubject('');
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

  const filteredMarks = getFilteredMarks();
  const averagePercentage = calculateAverage(filteredMarks);

  return (
    <div className="container mt-4">
      <h1>{user.role === 'student' ? 'My Marks' : 'Student Marks'}</h1>
      
      {/* Filters */}
      <div className="card bg-dark text-light mb-4">
        <div className="card-header bg-primary text-white">
          <h5 className="mb-0">Filter Marks</h5>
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
              <label htmlFor="semesterFilter" className="form-label">Semester</label>
              <select 
                className="form-select" 
                id="semesterFilter"
                value={filterSemester}
                onChange={(e) => setFilterSemester(e.target.value)}
              >
                <option value="">All Semesters</option>
                {semesters.map(semester => (
                  <option key={semester} value={semester}>{semester}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label htmlFor="subjectFilter" className="form-label">Subject</label>
              <select 
                className="form-select" 
                id="subjectFilter"
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value)}
              >
                <option value="">All Subjects</option>
                {subjects.map(subject => (
                  <option key={subject} value={subject}>{subject}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3 d-flex align-items-end">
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
      
      {/* Marks Summary */}
      <div className="card bg-dark text-light mb-4">
        <div className="card-header bg-success text-white">
          <h5 className="mb-0">Marks Summary</h5>
        </div>
        <div className="card-body">
          <div className="row">
            <div className="col-md-4">
              <div className="card bg-dark text-light">
                <div className="card-body text-center">
                  <h3 className="display-4">{filteredMarks.length}</h3>
                  <p className="mb-0">Subject Records</p>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="card bg-dark text-light">
                <div className="card-body text-center">
                  <h3 className="display-4">{averagePercentage}%</h3>
                  <p className="mb-0">Average Score</p>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="card bg-dark text-light">
                <div className="card-body text-center">
                  <h3 className="display-4">
                    {filteredMarks.filter(mark => 
                      (mark.marks_obtained / mark.total_marks) * 100 >= 60
                    ).length}
                  </h3>
                  <p className="mb-0">Subjects Passed</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Marks Table */}
      <div className="card bg-dark text-light">
        <div className="card-header bg-info text-white">
          <h5 className="mb-0">Marks Details</h5>
        </div>
        <div className="card-body">
          {filteredMarks.length > 0 ? (
            <div className="table-responsive">
              <table className="table table-dark table-hover">
                <thead>
                  <tr>
                    {user.role === 'proctor' && <th>Student</th>}
                    <th>Subject</th>
                    <th>Semester</th>
                    <th>Marks</th>
                    <th>Percentage</th>
                    <th>Grade</th>
                    <th>Remarks</th>
                    {user.role === 'proctor' && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredMarks.map(mark => (
                    <tr key={mark.id}>
                      {user.role === 'proctor' && (
                        <td>{mark.student.first_name} {mark.student.last_name}</td>
                      )}
                      <td>{mark.subject}</td>
                      <td>{mark.semester}</td>
                      <td>{mark.marks_obtained}/{mark.total_marks}</td>
                      <td>{((mark.marks_obtained / mark.total_marks) * 100).toFixed(2)}%</td>
                      <td>{mark.grade}</td>
                      <td>{mark.remarks}</td>
                      {user.role === 'proctor' && (
                        <td>
                          <a 
                            href={`/edit_marks/${mark.id}`} 
                            className="btn btn-sm btn-outline-warning"
                          >
                            Edit
                          </a>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="alert alert-info">
              No marks found matching the selected filters.
            </div>
          )}
        </div>
      </div>
      
      {user.role === 'proctor' && selectedStudent !== 'all' && (
        <div className="mt-4">
          <a 
            href={`/add_marks/${selectedStudent}`} 
            className="btn btn-primary"
          >
            <i className="fas fa-plus-circle me-2"></i> Add New Marks
          </a>
        </div>
      )}
    </div>
  );
};

export default Marks;
