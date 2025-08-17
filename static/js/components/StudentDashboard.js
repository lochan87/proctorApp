import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const StudentDashboard = ({ user }) => {
  const [studentData, setStudentData] = useState(null);
  const [marks, setMarks] = useState([]);
  const [diaryEntries, setDiaryEntries] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        setIsLoading(true);
        // Get student profile data
        const studentProfile = user.profile;
        setStudentData(studentProfile);

        // Get student marks
        const marksResponse = await axios.get(`/api/marks/student/${studentProfile.id}`);
        setMarks(marksResponse.data.slice(0, 5)); // Get latest 5 marks

        // Get student diary entries
        const diaryResponse = await axios.get(`/api/diary/student/${studentProfile.id}`);
        const sortedEntries = diaryResponse.data.sort((a, b) => new Date(b.entry_date) - new Date(a.entry_date));
        setDiaryEntries(sortedEntries.slice(0, 5)); // Get latest 5 entries

        // Get student meetings
        const meetingsResponse = await axios.get(`/api/meetings/student/${studentProfile.id}`);
        const upcomingMeetings = meetingsResponse.data
          .filter(meeting => new Date(meeting.meeting_date) >= new Date() && meeting.status === 'scheduled')
          .sort((a, b) => new Date(a.meeting_date) - new Date(b.meeting_date));
        setMeetings(upcomingMeetings);

        // Get study materials
        const materialsResponse = await axios.get('/api/materials');
        const sortedMaterials = materialsResponse.data.sort((a, b) => new Date(b.upload_date) - new Date(a.upload_date));
        setMaterials(sortedMaterials.slice(0, 5)); // Get latest 5 materials

      } catch (err) {
        console.error('Error fetching student dashboard data:', err);
        setError('Failed to load dashboard data. Please refresh the page.');
      } finally {
        setIsLoading(false);
      }
    };

    if (user && user.profile) {
      fetchStudentData();
    }
  }, [user]);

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

  return (
    <div className="container mt-4">
      <div className="row mb-4">
        <div className="col-md-8">
          <h1>Welcome, {studentData?.first_name} {studentData?.last_name}!</h1>
          <p className="lead">Here's an overview of your academic progress and upcoming activities.</p>
        </div>
        <div className="col-md-4 text-end">
          <div className="card bg-dark text-light">
            <div className="card-body">
              <h5 className="card-title">Student Info</h5>
              <p className="card-text"><strong>Roll Number:</strong> {studentData?.roll_number}</p>
              <p className="card-text"><strong>Batch:</strong> {studentData?.batch}</p>
              <p className="card-text"><strong>Department:</strong> {studentData?.department}</p>
            </div>
          </div>
        </div>
      </div>
      
      <div className="row">
        <div className="col-lg-8">
          {/* Recent Marks */}
          <div className="card bg-dark text-light mb-4">
            <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Recent Marks</h5>
              <Link to="/marks" className="btn btn-sm btn-outline-light">View All</Link>
            </div>
            <div className="card-body">
              {marks.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-dark table-hover">
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Semester</th>
                        <th>Marks</th>
                        <th>Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {marks.map(mark => (
                        <tr key={mark.id}>
                          <td>{mark.subject}</td>
                          <td>{mark.semester}</td>
                          <td>{mark.marks_obtained}/{mark.total_marks} ({(mark.marks_obtained / mark.total_marks * 100).toFixed(1)}%)</td>
                          <td>{mark.grade}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted">No marks recorded yet.</p>
              )}
            </div>
          </div>
          
          {/* Recent Diary Entries */}
          <div className="card bg-dark text-light mb-4">
            <div className="card-header bg-success text-white d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Recent Proctor Diary Entries</h5>
              <Link to="/proctor-diary" className="btn btn-sm btn-outline-light">View All</Link>
            </div>
            <div className="card-body">
              {diaryEntries.length > 0 ? (
                <div className="accordion" id="diaryAccordion">
                  {diaryEntries.map((entry, index) => (
                    <div className="accordion-item bg-dark text-light border-secondary" key={entry.id}>
                      <h2 className="accordion-header" id={`heading${entry.id}`}>
                        <button 
                          className="accordion-button bg-dark text-light collapsed" 
                          type="button" 
                          data-bs-toggle="collapse" 
                          data-bs-target={`#collapse${entry.id}`} 
                          aria-expanded="false" 
                          aria-controls={`collapse${entry.id}`}
                        >
                          <div className="d-flex justify-content-between w-100 align-items-center">
                            <span>{new Date(entry.entry_date).toLocaleDateString()}</span>
                            <span className={`badge ${
                              entry.status === 'pending' ? 'bg-warning' : 
                              entry.status === 'in-progress' ? 'bg-info' : 'bg-success'
                            }`}>{entry.status}</span>
                          </div>
                        </button>
                      </h2>
                      <div 
                        id={`collapse${entry.id}`} 
                        className="accordion-collapse collapse" 
                        aria-labelledby={`heading${entry.id}`} 
                        data-bs-parent="#diaryAccordion"
                      >
                        <div className="accordion-body">
                          <p>{entry.content}</p>
                          {entry.action_required && (
                            <div className="alert alert-warning">
                              <h6>Action Required</h6>
                              <p>{entry.action_details}</p>
                              {entry.action_deadline && (
                                <p><strong>Deadline:</strong> {new Date(entry.action_deadline).toLocaleString()}</p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted">No diary entries recorded yet.</p>
              )}
            </div>
          </div>
        </div>
        
        <div className="col-lg-4">
          {/* Upcoming Meetings */}
          <div className="card bg-dark text-light mb-4">
            <div className="card-header bg-info text-white">
              <h5 className="mb-0">Upcoming Meetings</h5>
            </div>
            <div className="card-body">
              {meetings.length > 0 ? (
                <div className="list-group">
                  {meetings.map(meeting => (
                    <div key={meeting.id} className="list-group-item list-group-item-action bg-dark text-light border-secondary">
                      <div className="d-flex w-100 justify-content-between">
                        <h5 className="mb-1">{meeting.title}</h5>
                        <small>{meeting.duration_minutes} mins</small>
                      </div>
                      <p className="mb-1">{meeting.description}</p>
                      <div className="d-flex justify-content-between">
                        <small><i className="fas fa-calendar-alt"></i> {new Date(meeting.meeting_date).toLocaleString()}</small>
                        {meeting.location && (
                          <small><i className="fas fa-map-marker-alt"></i> {meeting.location}</small>
                        )}
                      </div>
                      {meeting.meeting_link && (
                        <div className="mt-2">
                          <a href={meeting.meeting_link} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-info">Join Meeting</a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted">No upcoming meetings scheduled.</p>
              )}
              <div className="mt-3">
                <Link to="/meetings" className="btn btn-outline-info w-100">View All Meetings</Link>
              </div>
            </div>
          </div>
          
          {/* Recent Study Materials */}
          <div className="card bg-dark text-light mb-4">
            <div className="card-header bg-secondary text-white">
              <h5 className="mb-0">Recent Study Materials</h5>
            </div>
            <div className="card-body">
              {materials.length > 0 ? (
                <div className="list-group">
                  {materials.map(material => (
                    <a 
                      key={material.id}
                      href={material.file_path} 
                      className="list-group-item list-group-item-action bg-dark text-light border-secondary" 
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <div className="d-flex w-100 justify-content-between">
                        <h5 className="mb-1">{material.title}</h5>
                        <small>{material.subject}</small>
                      </div>
                      <p className="mb-1">{material.description}</p>
                      <small>Uploaded on {new Date(material.upload_date).toLocaleDateString()}</small>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-muted">No study materials available yet.</p>
              )}
              <div className="mt-3">
                <Link to="/study-materials" className="btn btn-outline-secondary w-100">View All Materials</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
