# Proctor App

A comprehensive web application for managing student-proctor interactions in an educational institution. This project was completely created using [replit.com](https://replit.com).

## 📋 Overview

Proctor App facilitates the management of student-proctor relationships in educational institutions. It provides a platform for proctors to monitor student performance, schedule meetings, share study materials, and maintain a diary of interactions with students. Students can access their academic records, view scheduled meetings, and access study materials shared by their proctors.

**Live Demo:** Check out the live application at [https://proctorapp.onrender.com/](https://proctorapp.onrender.com/)

## 🚀 Features

- **User Authentication**: Secure login system with role-based access control (Student/Proctor)
- **User Profiles**: Separate profiles for students and proctors
- **Mark Management**: Record and track student marks across subjects and semesters
- **Study Materials**: Upload and access educational resources
- **Proctor Diary**: Maintain records of student interactions and actions required
- **Meeting Scheduler**: Schedule and manage proctor-student meetings
- **Responsive Design**: Access the application on various devices

## 💻 Technologies Used

- **Backend**: Flask (Python)
- **Database**: SQLAlchemy (SQL)
- **Frontend**: HTML, CSS, JavaScript
- **Authentication**: Flask-Login, JWT
- **Forms**: Flask-WTF
- **File Uploads**: Flask-Reuploaded

## 📁 Project Structure

```
proctor-app/
├── app.py              # Flask application setup
├── forms.py            # Form definitions
├── main.py             # Application entry point
├── models.py           # Database models
├── routes.py           # Application routes
├── static/             # Static files (CSS, JS, uploads)
├── templates/          # HTML templates
├── migrations/         # Database migrations
├── build.sh            # Deployment build script
├── wsgi.py             # WSGI entry point
├── requirements.txt    # Dependencies
└── README.md           # Project documentation
```

## 🔧 Installation & Setup

### Prerequisites
- Python 3.11 or higher
- PostgreSQL (for production) or SQLite (for development)

### Local Development Setup

1. Clone the repository
```bash
git clone https://github.com/lochan87/proctorApp.git
cd proctorApp
```

2. Create and activate a virtual environment
```bash
python -m venv venv
source venv/bin/activate  # On Windows, use: venv\Scripts\activate
```

3. Install dependencies
```bash
pip install -r requirements.txt
```

4. Set up environment variables (create a .env file)
```
SESSION_SECRET=your-very-secure-session-secret-key-here
JWT_SECRET=your-very-secure-jwt-secret-key-here
DATABASE_URL=sqlite:///proctorapp.db  # For local development
FLASK_ENV=development
```

5. Initialize the database
```bash
flask db init
flask db migrate -m "Initial migration"
flask db upgrade
```

6. Run the application
```bash
python main.py
```

7. Access the application at `http://localhost:5000`

## 🌐 Deployment

The application is currently deployed and accessible at: [https://proctorapp.onrender.com/](https://proctorapp.onrender.com/)

### Deploying to Render

1. Create a PostgreSQL database on Render
2. Set up a Web Service pointing to your repository
3. Configure the following environment variables:
   - `DATABASE_URL`: Your PostgreSQL database URL
   - `SESSION_SECRET`: A secure random string
   - `JWT_SECRET`: Another secure random string
   - `FLASK_ENV`: `production`
   - `RENDER`: `True`

## 📝 Usage

### Student Features
- Register and create student profile
- View academic performance records
- Check upcoming meetings with proctor
- Access study materials shared by proctor

### Proctor Features
- Register and create proctor profile
- Manage assigned students
- Record and track student performance
- Schedule meetings with students
- Upload study materials
- Maintain interaction diary for each student

## 👥 User Roles

- **Student**: Regular user with limited access to their own records
- **Proctor**: Faculty member with access to manage multiple students

## 🔒 Security Features

- Password hashing
- JWT for API authentication
- CSRF protection
- Role-based access control

## 👨‍💻 Development

This project was completely created using [replit.com](https://replit.com), a powerful online IDE that made the development process seamless and collaborative.

## 🙏 Acknowledgments

- [Replit.com](https://replit.com) for providing the development environment
- Flask and its extensions for making web development in Python accessible
- The open-source community for their invaluable resources and support
