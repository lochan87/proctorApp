import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Calendar from './Calendar';

const Meetings = ({ user }) => {
  const [meetings, setMeetings] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState('all');
  const [filterStatus, setFilterStatus] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'calendar'
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        if (user.role === 'student') {
          // Fetch meetings for student
          const response = await axios.get(`/api/meetings/student/${user.profile.id}`);
          setMeetings(response.data);
        } else if (user.role === 'proctor') {
          // Fetch all students assigned to this proctor
          const studentsResponse = await axios.get('/api/students');
          setStudents(studentsResponse.data);
          
          // Fetch meetings for all students
          const allMeetings = [];
          for (const student of studentsResponse.data) {
            const meetingsResponse = await axios.get(`/api/meetings/student/${student.id}`);
            const meetingsWithStudent = meetingsResponse.data.map(meeting => ({
              ...meeting,
              student: {
                id: student.id,
                first_name: student.first_name,
                last_name: student.last_name,
                roll_number: student.roll_number
              }
            }));
            allMeetings.push(...meetingsWithStudent);
          }
          
          setMeetings(allMeetings);
        }
      } catch (err) {
        console.error('Error fetching meetings:', err);
        setError('Failed to load meetings. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const getFilteredMeetings = () => {
    let filtered = meetings;
    
    if (selectedStudent !== 'all' && user.role === 'proctor') {
      filtered = filtered.filter(meeting => meeting.student.id === parseInt(selectedStudent));
    }
    
    if (filterStatus) {
      filtered = filtered.filter(meeting => meeting.status === filterStatus);
    }
    
    // Sort by date (nearest first for upcoming, latest first for past)
    return filtered.sort((a, b) => {
      const dateA = new Date(a.meeting_date);
      const dateB = new Date(b.meeting_date);
      const now = new Date();
      
      // If both meetings are in the past or both are in the future
      if ((dateA < now && dateB < now) || (dateA >= now && dateB >= now)) {
        return dateA - dateB;
      }
      
      // If one is past and one is future, put future first
      return dateA >= now ? -1 : 1;
    });
  };

  const resetFilters = () => {
    setSelectedStudent('all');
    setFilterStatus('');
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-primary';
      case 'completed':
        return 'bg-success';
      case 'cancelled':
        return 'bg-danger';
      default:
        return 'bg-secondary';
    }
  };

  const isUpcoming = (meetingDate) => {
    return new Date(meetingDate) > new Date();
  };

  const getCalendarEvents = (filteredMeetings) => {
    return filteredMeetings.map(meeting => ({
      id: meeting.id,
      title: meeting.title,
      start: new Date(meeting.meeting_date),
      end: new Date(new Date(meeting.meeting_date).getTime() + meeting.duration_minutes * 60000),
      extendedProps: {
        description: meeting.description,
        status: meeting.status,
        location: meeting.location,
        meeting_link: meeting.meeting_link,
        student: meeting.student
      }
    }));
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

  const filteredMeetings = getFilteredMeetings();
  const calendarEvents = getCalendarEvents(filteredMeetings);

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>{user.role === 'student' ? 'My Meetings' : 'Scheduled Meetings'}</h1>
        <div className="d-flex">
          <div className="btn-group me-2">
            <button
              type="button"
              className={`btn ${viewMode === 'list' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setViewMode('list')}
            >
              <i className="fas fa-list-ul me-2"></i> List View
            </button>
            <button
              type="button"
              className={`btn ${viewMode === 'calendar' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setViewMode('calendar')}
            >
              <i className="fas fa-calendar-alt me-2"></i> Calendar View
            </button>
          </div>
          
          {user.role === 'proctor' && selectedStudent !== 'all' && (
            <a 
              href={`/schedule_meeting/${selectedStudent}`} 
              className="btn btn-success"
            >
              <i className="fas fa-plus-circle me-2"></i> Schedule Meeting
            </a>
          )}
        </div>
      </div>
      
      {/* Filters */}
      <div className="card bg-dark text-light mb-4">
        <div className="card-header bg-primary text-white">
          <h5 className="mb-0">Filter Meetings</h5>
        </div>
        <div className="card-body">
          <div className="row g-3">
            {user.role === 'proctor' && (
              <div className="col-md-4">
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
            <div className="col-md-4">
              <label htmlFor="statusFilter" className="form-label">Status</label>
              <select 
                className="form-select" 
                id="statusFilter"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="col-md-4 d-flex align-items-end">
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
      
      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div className="card bg-dark text-light mb-4">
          <div className="card-body">
            <Calendar events={calendarEvents} />
          </div>
        </div>
      )}
      
      {/* List View */}
      {viewMode === 'list' && (
        <>
          {/* Upcoming Meetings */}
          <div className="card bg-dark text-light mb-4">
            <div className="card-header bg-info text-white">
              <h5 className="mb-0">Upcoming Meetings</h5>
            </div>
            <div className="card-body">
              {filteredMeetings.filter(m => isUpcoming(m.meeting_date)).length > 0 ? (
                <div className="list-group">
                  {filteredMeetings
                    .filter(m => isUpcoming(m.meeting_date))
                    .map(meeting => (
                      <div 
                        key={meeting.id} 
                        className={`list-group-item list-group-item-action bg-dark text-light border-secondary mb-3 meeting-card ${meeting.status}`}
                      >
                        <div className="d-flex justify-content-between align-items-start">
                          <div>
                            <div className="d-flex align-items-center mb-2">
                              <h5 className="mb-0">{meeting.title}</h5>
                              <span className={`badge ${getStatusBadgeClass(meeting.status)} ms-2`}>
                                {meeting.status}
                              </span>
                            </div>
                            
                            {user.role === 'proctor' && (
                              <p className="mb-1">
                                <strong>Student:</strong> {meeting.student.first_name} {meeting.student.last_name} ({meeting.student.roll_number})
                              </p>
                            )}
                            
                            <p className="mb-1">{meeting.description}</p>
                            
                            <div className="d-flex flex-wrap mt-2">
                              <span className="badge bg-secondary me-2 mb-1">
                                <i className="fas fa-calendar-alt me-1"></i> 
                                {new Date(meeting.meeting_date).toLocaleDateString()}
                              </span>
                              <span className="badge bg-secondary me-2 mb-1">
                                <i className="fas fa-clock me-1"></i> 
                                {new Date(meeting.meeting_date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                              </span>
                              <span className="badge bg-secondary me-2 mb-1">
                                <i className="fas fa-hourglass-half me-1"></i> 
                                {meeting.duration_minutes} minutes
                              </span>
                              {meeting.location && (
                                <span className="badge bg-secondary me-2 mb-1">
                                  <i className="fas fa-map-marker-alt me-1"></i> 
                                  {meeting.location}
                                </span>
                              )}
                            </div>
                          </div>
                          
                          <div className="d-flex">
                            {meeting.meeting_link && (
                              <a 
                                href={meeting.meeting_link} 
                                className="btn btn-sm btn-outline-info me-2"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="fas fa-video me-1"></i> Join
                              </a>
                            )}
                            
                            {user.role === 'proctor' && (
                              <a 
                                href={`/edit_meeting/${meeting.id}`}
                                className="btn btn-sm btn-outline-warning"
                              >
                                Edit
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="alert alert-info">
                  No upcoming meetings found matching the selected filters.
                </div>
              )}
            </div>
          </div>
          
          {/* Past Meetings */}
          <div className="card bg-dark text-light">
            <div className="card-header bg-secondary text-white">
              <h5 className="mb-0">Past Meetings</h5>
            </div>
            <div className="card-body">
              {filteredMeetings.filter(m => !isUpcoming(m.meeting_date)).length > 0 ? (
                <div className="list-group">
                  {filteredMeetings
                    .filter(m => !isUpcoming(m.meeting_date))
                    .map(meeting => (
                      <div 
                        key={meeting.id} 
                        className={`list-group-item list-group-item-action bg-dark text-light border-secondary mb-3 meeting-card ${meeting.status}`}
                      >
                        <div className="d-flex justify-content-between align-items-start">
                          <div>
                            <div className="d-flex align-items-center mb-2">
                              <h5 className="mb-0">{meeting.title}</h5>
                              <span className={`badge ${getStatusBadgeClass(meeting.status)} ms-2`}>
                                {meeting.status}
                              </span>
                            </div>
                            
                            {user.role === 'proctor' && (
                              <p className="mb-1">
                                <strong>Student:</strong> {meeting.student.first_name} {meeting.student.last_name} ({meeting.student.roll_number})
                              </p>
                            )}
                            
                            <p className="mb-1">{meeting.description}</p>
                            
                            <div className="d-flex flex-wrap mt-2">
                              <span className="badge bg-secondary me-2 mb-1">
                                <i className="fas fa-calendar-alt me-1"></i> 
                                {new Date(meeting.meeting_date).toLocaleDateString()}
                              </span>
                              <span className="badge bg-secondary me-2 mb-1">
                                <i className="fas fa-clock me-1"></i> 
                                {new Date(meeting.meeting_date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                              </span>
                              <span className="badge bg-secondary me-2 mb-1">
                                <i className="fas fa-hourglass-half me-1"></i> 
                                {meeting.duration_minutes} minutes
                              </span>
                              {meeting.location && (
                                <span className="badge bg-secondary me-2 mb-1">
                                  <i className="fas fa-map-marker-alt me-1"></i> 
                                  {meeting.location}
                                </span>
                              )}
                            </div>
                          </div>
                          
                          {user.role === 'proctor' && (
                            <a 
                              href={`/edit_meeting/${meeting.id}`}
                              className="btn btn-sm btn-outline-warning"
                            >
                              Edit
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="alert alert-info">
                  No past meetings found matching the selected filters.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Meetings;
