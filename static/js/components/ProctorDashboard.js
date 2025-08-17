import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const ProctorDashboard = ({ user }) => {
  const [proctorData, setProctorData] = useState(null);
  const [students, setStudents] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProctorData = async () => {
      try {
        setIsLoading(true);
        // Get proctor profile data
        const proctorProfile = user.profile;
        setProctorData(proctorProfile);

        // Get students assigned to this proctor
        const studentsResponse = await axios.get('/api/students');
        setStudents(studentsResponse.data);

        // Get study materials
        const materialsResponse = await axios.get('/api/materials');
        const proctorMaterials = materialsResponse.data
          .filter(material => material.proctor_id === proctorProfile.id)
          .sort((a, b) => new Date(b.upload_date) - new Date(a.upload_date));
        setMaterials(proctorMaterials.slice(0, 5)); // Get latest 5 materials

        // Get upcoming meetings for all students
        if (studentsResponse.data.length > 0) {
          const upcomingMeetings = [];
          for (const student of studentsResponse.data) {
            const meetingsResponse = await axios.get(`/api/meetings/student/${student.id}`);
            const studentMeetings = meetingsResponse.data
              .filter(meeting => new Date(meeting.meeting_date) >= new Date() && meeting.status === 'scheduled')
              .map(meeting => ({
                ...meeting,
                student: {
                  id: student.id,
                  first_name: student.first_name,
                  last_name: student.last_name
                }
              }));
            upcomingMeetings.push(...studentMeetings);
          }
          
          upcomingMeetings.sort((a, b) => new Date(a.meeting_date) - new Date(b.meeting_date));
          setMeetings(upcomingMeetings.slice(0, 5)); // Get nearest 5 meetings
        }

      } catch (err) {
        console.error('Error fetching proctor dashboard data:', err);
        setError('Failed to load dashboard data. Please refresh the page.');
      } finally {
        setIsLoading(false);
      }
    };

    if (user && user.profile) {
      fetchProctorData();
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
          <h1>Welcome, Prof. {proctorData?.first_name} {proctorData?.last_name}!</h1>
          <p className="lead">Manage your students' academic progress and activities from this dashboard.</p>
        </div>
        <div className="col-md-4 text-end">
          <div className="card bg-dark text-light">
            <div className="card-body">
              <h5 className="card-title">Proctor Info</h5>
              <p className="card-text"><strong>Department:</strong> {proctorData?.department}</p>
              <p className="card-text"><strong>Designation:</strong> {proctorData?.designation}</p>
              <p className="card-text"><strong>Students Assigned:</strong> {students.length}</p>
            </div>
          </div>
        </div>
      </div>
      
      <div className="row">
        <div className="col-lg-8">
          {/* Student List */}
          <div className="card bg-dark text-light mb-4">
            <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
              <h5 className="mb-0">My Students</h5>
              <div>
                <Link to="/students" className="btn btn-sm btn-outline-light me-2">View All</Link>
                <Link to="/register-student" className="btn btn-sm btn-light">Register New Student</Link>
              </div>
            </div>
            <div className="card-body">
              {students.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-dark table-hover">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Roll Number</th>
                        <th>Batch</th>
                        <th>Department</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map(student => (
                        <tr key={student.id}>
                          <td>{student.first_name} {student.last_name}</td>
                          <td>{student.roll_number}</td>
                          <td>{student.batch}</td>
                          <td>{student.department}</td>
                          <td>
                            <div className="btn-group" role="group">
                              <a href={`/view_student/${student.id}`} className="btn btn-sm btn-outline-info">View</a>
                              <a href={`/add_marks/${student.id}`} className="btn btn-sm btn-outline-success">Add Marks</a>
                              <a href={`/add_diary_entry/${student.id}`} className="btn btn-sm btn-outline-warning">Add Diary Entry</a>
                              <a href={`/schedule_meeting/${student.id}`} className="btn btn-sm btn-outline-secondary">Schedule Meeting</a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted">No students assigned to you yet. <Link to="/register-student">Register a student</Link>.</p>
              )}
            </div>
          </div>
          
          {/* Recent Study Materials */}
          <div className="card bg-dark text-light mb-4">
            <div className="card-header bg-success text-white d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Recent Study Materials</h5>
              <div>
                <Link to="/study-materials" className="btn btn-sm btn-outline-light me-2">View All</Link>
                <a href="/upload_material" className="btn btn-sm btn-light">Upload New Material</a>
              </div>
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
                        <small>{material.subject} - {material.semester}</small>
                      </div>
                      <p className="mb-1">{material.description}</p>
                      <small>Uploaded on {new Date(material.upload_date).toLocaleDateString()}</small>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-muted">No study materials uploaded yet. <a href="/upload_material">Upload a material</a>.</p>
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
                      <p className="mb-1">
                        <strong>Student:</strong> {meeting.student.first_name} {meeting.student.last_name}
                      </p>
                      <div className="d-flex justify-content-between">
                        <small><i className="fas fa-calendar-alt"></i> {new Date(meeting.meeting_date).toLocaleString()}</small>
                        {meeting.location && (
                          <small><i className="fas fa-map-marker-alt"></i> {meeting.location}</small>
                        )}
                      </div>
                      {meeting.meeting_link && (
                        <div className="mt-2">
                          <a href={meeting.meeting_link} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-info">Join</a>
                        </div>
                      )}
                      <div className="mt-2">
                        <a href={`/edit_meeting/${meeting.id}`} className="btn btn-sm btn-outline-secondary">Edit</a>
                      </div>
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
          
          {/* Quick Actions */}
          <div className="card bg-dark text-light mb-4">
            <div className="card-header bg-warning text-dark">
              <h5 className="mb-0">Quick Actions</h5>
            </div>
            <div className="card-body">
              <div className="d-grid gap-2">
                <a href="/register_student" className="btn btn-primary btn-lg">
                  <i className="fas fa-user-plus"></i> Register New Student
                </a>
                <a href="/upload_material" className="btn btn-success btn-lg">
                  <i className="fas fa-file-upload"></i> Upload Study Material
                </a>
                <Link to="/students" className="btn btn-info btn-lg">
                  <i className="fas fa-users"></i> View All Students
                </Link>
                <Link to="/meetings" className="btn btn-secondary btn-lg">
                  <i className="fas fa-calendar-alt"></i> Manage Meetings
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProctorDashboard;
