import React, { useState, useEffect } from 'react';
import axios from 'axios';

const StudyMaterials = ({ user }) => {
  const [materials, setMaterials] = useState([]);
  const [filteredMaterials, setFilteredMaterials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [semesters, setSemesters] = useState([]);

  useEffect(() => {
    const fetchMaterials = async () => {
      try {
        setIsLoading(true);
        const response = await axios.get('/api/materials');
        
        // Sort materials by upload date (newest first)
        const sortedMaterials = response.data.sort(
          (a, b) => new Date(b.upload_date) - new Date(a.upload_date)
        );
        
        setMaterials(sortedMaterials);
        setFilteredMaterials(sortedMaterials);
        
        // Extract unique subjects and semesters for filters
        const uniqueSubjects = [...new Set(sortedMaterials.map(m => m.subject))];
        const uniqueSemesters = [...new Set(sortedMaterials.map(m => m.semester))];
        
        setSubjects(uniqueSubjects);
        setSemesters(uniqueSemesters);
        
      } catch (err) {
        console.error('Error fetching study materials:', err);
        setError('Failed to load study materials. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchMaterials();
  }, []);

  useEffect(() => {
    // Apply filters when search term, semester, or subject changes
    let filtered = materials;
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(material => 
        material.title.toLowerCase().includes(term) || 
        material.description.toLowerCase().includes(term)
      );
    }
    
    if (filterSemester) {
      filtered = filtered.filter(material => material.semester === filterSemester);
    }
    
    if (filterSubject) {
      filtered = filtered.filter(material => material.subject === filterSubject);
    }
    
    setFilteredMaterials(filtered);
  }, [searchTerm, filterSemester, filterSubject, materials]);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleSemesterChange = (e) => {
    setFilterSemester(e.target.value);
  };

  const handleSubjectChange = (e) => {
    setFilterSubject(e.target.value);
  };

  const resetFilters = () => {
    setSearchTerm('');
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

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>Study Materials</h1>
        {user.role === 'proctor' && (
          <a href="/upload_material" className="btn btn-primary">
            <i className="fas fa-file-upload me-2"></i> Upload New Material
          </a>
        )}
      </div>

      {/* Filters */}
      <div className="card bg-dark text-light mb-4">
        <div className="card-header bg-secondary text-white">
          <h5 className="mb-0">Search and Filter</h5>
        </div>
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-4">
              <label htmlFor="search" className="form-label">Search</label>
              <input
                type="text"
                className="form-control"
                id="search"
                placeholder="Search by title or description"
                value={searchTerm}
                onChange={handleSearchChange}
              />
            </div>
            <div className="col-md-3">
              <label htmlFor="semesterFilter" className="form-label">Semester</label>
              <select 
                className="form-select" 
                id="semesterFilter"
                value={filterSemester}
                onChange={handleSemesterChange}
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
                onChange={handleSubjectChange}
              >
                <option value="">All Subjects</option>
                {subjects.map(subject => (
                  <option key={subject} value={subject}>{subject}</option>
                ))}
              </select>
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

      {/* Materials List */}
      <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
        {filteredMaterials.length > 0 ? (
          filteredMaterials.map(material => (
            <div className="col" key={material.id}>
              <div className="card h-100 bg-dark text-light material-card">
                <div className="card-header">
                  <span className="badge bg-primary me-2">{material.subject}</span>
                  <span className="badge bg-secondary">{material.semester}</span>
                </div>
                <div className="card-body">
                  <h5 className="card-title">{material.title}</h5>
                  <p className="card-text">{material.description}</p>
                </div>
                <div className="card-footer d-flex justify-content-between align-items-center">
                  <small className="text-light">Uploaded: {new Date(material.upload_date).toLocaleDateString()}</small>
                  <a 
                    href={material.file_path} 
                    className="btn btn-outline-info" 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <i className="fas fa-download me-2"></i> Download
                  </a>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-12">
            <div className="alert alert-info">
              No study materials found matching your filters. Try adjusting your search criteria.
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudyMaterials;
