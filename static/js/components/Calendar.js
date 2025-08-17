import React, { useState } from 'react';
import { Calendar as BigCalendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';

// Setup the localizer by providing the moment object
const localizer = momentLocalizer(moment);

const Calendar = ({ events }) => {
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Custom event styling
  const eventStyleGetter = (event) => {
    let style = {
      backgroundColor: '#2c3e50',
      borderRadius: '5px',
      opacity: 0.9,
      color: 'white',
      border: '0px',
      display: 'block'
    };
    
    if (event.extendedProps.status === 'completed') {
      style.backgroundColor = '#27ae60';
    } else if (event.extendedProps.status === 'cancelled') {
      style.backgroundColor = '#e74c3c';
    }
    
    return {
      style
    };
  };

  const handleSelectEvent = (event) => {
    setSelectedEvent(event);
  };

  const closeModal = () => {
    setSelectedEvent(null);
  };

  return (
    <div>
      <div style={{ height: 600 }}>
        <BigCalendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          style={{ 
            height: '100%', 
            backgroundColor: '#121212',
            color: '#f8f9fa'
          }}
          eventPropGetter={eventStyleGetter}
          onSelectEvent={handleSelectEvent}
          views={['month', 'week', 'day', 'agenda']}
          defaultView="month"
          popup
          components={{
            toolbar: CustomToolbar
          }}
        />
      </div>
      
      {/* Event Details Modal */}
      {selectedEvent && (
        <div className="modal show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content bg-dark text-light">
              <div className="modal-header">
                <h5 className="modal-title">{selectedEvent.title}</h5>
                <button type="button" className="btn-close" onClick={closeModal}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <span className={`badge ${
                    selectedEvent.extendedProps.status === 'scheduled' ? 'bg-primary' :
                    selectedEvent.extendedProps.status === 'completed' ? 'bg-success' : 'bg-danger'
                  }`}>
                    {selectedEvent.extendedProps.status}
                  </span>
                </div>
                
                {selectedEvent.extendedProps.student && (
                  <p><strong>Student:</strong> {selectedEvent.extendedProps.student.first_name} {selectedEvent.extendedProps.student.last_name}</p>
                )}
                
                <p><strong>Description:</strong> {selectedEvent.extendedProps.description || 'No description provided'}</p>
                
                <p><strong>Date & Time:</strong> {moment(selectedEvent.start).format('MMMM Do YYYY, h:mm a')}</p>
                
                <p><strong>Duration:</strong> {moment(selectedEvent.end).diff(moment(selectedEvent.start), 'minutes')} minutes</p>
                
                {selectedEvent.extendedProps.location && (
                  <p><strong>Location:</strong> {selectedEvent.extendedProps.location}</p>
                )}
                
                {selectedEvent.extendedProps.meeting_link && (
                  <p>
                    <strong>Meeting Link:</strong> <a href={selectedEvent.extendedProps.meeting_link} target="_blank" rel="noopener noreferrer" className="text-info">Join Meeting</a>
                  </p>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Custom toolbar component
const CustomToolbar = (toolbar) => {
  const goToBack = () => {
    toolbar.onNavigate('PREV');
  };

  const goToNext = () => {
    toolbar.onNavigate('NEXT');
  };

  const goToCurrent = () => {
    toolbar.onNavigate('TODAY');
  };

  const label = () => {
    const date = moment(toolbar.date);
    return (
      <span className="rbc-toolbar-label">{date.format('MMMM YYYY')}</span>
    );
  };

  return (
    <div className="rbc-toolbar">
      <div className="rbc-btn-group">
        <button type="button" onClick={goToCurrent} className="btn btn-outline-primary btn-sm">Today</button>
        <button type="button" onClick={goToBack} className="btn btn-outline-primary btn-sm">Back</button>
        <button type="button" onClick={goToNext} className="btn btn-outline-primary btn-sm">Next</button>
      </div>
      <div className="rbc-toolbar-label">{label()}</div>
      <div className="rbc-btn-group">
        {toolbar.views.map(view => (
          <button
            key={view}
            type="button"
            className={`btn btn-outline-primary btn-sm ${view === toolbar.view ? 'active' : ''}`}
            onClick={() => toolbar.onView(view)}
          >
            {view.charAt(0).toUpperCase() + view.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );
};

export default Calendar;
