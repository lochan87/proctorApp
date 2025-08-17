import os
import uuid
from datetime import datetime
from flask import render_template, redirect, url_for, flash, request, jsonify, send_from_directory
from flask_login import login_user, logout_user, login_required, current_user
from urllib.parse import urlparse
from werkzeug.utils import secure_filename
from app import app, db, allowed_file
from models import User, StudentProfile, ProctorProfile, Mark, StudyMaterial, ProctorDiary, Meeting
from forms import (LoginForm, RegistrationForm, StudentProfileForm, ProctorProfileForm,
                   MarkForm, StudyMaterialForm, ProctorDiaryForm, MeetingForm)


@app.route('/')
def index():
    if current_user.is_authenticated:
        if current_user.is_student():
            return redirect(url_for('student_dashboard'))
        elif current_user.is_proctor():
            return redirect(url_for('proctor_dashboard'))
    return render_template('index.html')


@app.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('index'))
    form = LoginForm()
    if form.validate_on_submit():
        user = User.query.filter_by(username=form.username.data).first()
        if user is None or not user.check_password(form.password.data):
            flash('Invalid username or password', 'danger')
            return redirect(url_for('login'))
        login_user(user, remember=form.remember_me.data)
        next_page = request.args.get('next')
        if not next_page or urlparse(next_page).netloc != '':
            next_page = url_for('index')
        return redirect(next_page)
    return render_template('login.html', title='Sign In', form=form)


@app.route('/logout')
def logout():
    logout_user()
    return redirect(url_for('index'))


@app.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('index'))
    form = RegistrationForm()
    if form.validate_on_submit():
        user = User(username=form.username.data, email=form.email.data, role=form.role.data)
        user.set_password(form.password.data)
        db.session.add(user)
        db.session.commit()
        flash('Congratulations, you are now a registered user!', 'success')
        return redirect(url_for('login'))
    return render_template('register.html', title='Register', form=form)


@app.route('/student_dashboard')
@login_required
def student_dashboard():
    if not current_user.is_student():
        flash('Access denied. You are not a student.', 'danger')
        return redirect(url_for('index'))
    
    # If student profile is not set up yet, redirect to profile setup
    if not current_user.student_profile:
        flash('Please complete your profile first.', 'info')
        return redirect(url_for('setup_student_profile'))
    
    # Get relevant data for the dashboard
    student = current_user.student_profile
    recent_marks = Mark.query.filter_by(student_id=student.id).order_by(Mark.created_at.desc()).limit(5).all()
    recent_diary_entries = ProctorDiary.query.filter_by(student_id=student.id).order_by(ProctorDiary.entry_date.desc()).limit(5).all()
    upcoming_meetings = Meeting.query.filter_by(student_id=student.id, status='scheduled').filter(Meeting.meeting_date >= datetime.utcnow()).order_by(Meeting.meeting_date).all()
    recent_materials = StudyMaterial.query.order_by(StudyMaterial.upload_date.desc()).limit(10).all()
    
    return render_template('student_dashboard.html', title='Student Dashboard',
                          student=student, marks=recent_marks, diary_entries=recent_diary_entries,
                          meetings=upcoming_meetings, materials=recent_materials)


@app.route('/proctor_dashboard')
@login_required
def proctor_dashboard():
    if not current_user.is_proctor():
        flash('Access denied. You are not a proctor.', 'danger')
        return redirect(url_for('index'))
    
    # If proctor profile is not set up yet, redirect to profile setup
    if not current_user.proctor_profile:
        flash('Please complete your profile first.', 'info')
        return redirect(url_for('setup_proctor_profile'))
    
    # Get relevant data for the dashboard
    proctor = current_user.proctor_profile
    students = StudentProfile.query.filter_by(proctor_id=proctor.id).all()
    recent_materials = StudyMaterial.query.filter_by(proctor_id=proctor.id).order_by(StudyMaterial.upload_date.desc()).limit(5).all()
    
    # Get upcoming meetings for all of proctor's students
    student_ids = [student.id for student in students]
    upcoming_meetings = Meeting.query.filter(Meeting.student_id.in_(student_ids)).filter(Meeting.meeting_date >= datetime.utcnow()).order_by(Meeting.meeting_date).limit(5).all()
    
    return render_template('proctor_dashboard.html', title='Proctor Dashboard',
                          proctor=proctor, students=students, materials=recent_materials,
                          meetings=upcoming_meetings)


@app.route('/setup_student_profile', methods=['GET', 'POST'])
@login_required
def setup_student_profile():
    if not current_user.is_student():
        flash('Access denied. You are not a student.', 'danger')
        return redirect(url_for('index'))
    
    if current_user.student_profile:
        form = StudentProfileForm(obj=current_user.student_profile)
    else:
        form = StudentProfileForm()
    
    if form.validate_on_submit():
        if current_user.student_profile:
            # Update existing profile
            form.populate_obj(current_user.student_profile)
        else:
            # Create new profile
            profile = StudentProfile(
                user_id=current_user.id,
                first_name=form.first_name.data,
                last_name=form.last_name.data,
                roll_number=form.roll_number.data,
                batch=form.batch.data,
                department=form.department.data
            )
            db.session.add(profile)
        
        db.session.commit()
        flash('Your profile has been updated.', 'success')
        return redirect(url_for('student_dashboard'))
    
    return render_template('setup_profile.html', title='Setup Student Profile', form=form, is_student=True)


@app.route('/setup_proctor_profile', methods=['GET', 'POST'])
@login_required
def setup_proctor_profile():
    if not current_user.is_proctor():
        flash('Access denied. You are not a proctor.', 'danger')
        return redirect(url_for('index'))
    
    if current_user.proctor_profile:
        form = ProctorProfileForm(obj=current_user.proctor_profile)
    else:
        form = ProctorProfileForm()
    
    if form.validate_on_submit():
        if current_user.proctor_profile:
            # Update existing profile
            form.populate_obj(current_user.proctor_profile)
        else:
            # Create new profile
            profile = ProctorProfile(
                user_id=current_user.id,
                first_name=form.first_name.data,
                last_name=form.last_name.data,
                department=form.department.data,
                designation=form.designation.data
            )
            db.session.add(profile)
        
        db.session.commit()
        flash('Your profile has been updated.', 'success')
        return redirect(url_for('proctor_dashboard'))
    
    return render_template('setup_profile.html', title='Setup Proctor Profile', form=form, is_student=False)


@app.route('/register_student', methods=['GET', 'POST'])
@login_required
def register_student():
    if not current_user.is_proctor():
        flash('Access denied. You are not a proctor.', 'danger')
        return redirect(url_for('index'))
    
    # Ensure proctor has a profile
    if not current_user.proctor_profile:
        flash('Please complete your profile first.', 'info')
        return redirect(url_for('setup_proctor_profile'))
    
    form = RegistrationForm()
    form.role.data = 'student'  # Force role to be student
    
    if form.validate_on_submit():
        user = User(username=form.username.data, email=form.email.data, role='student')
        user.set_password(form.password.data)
        db.session.add(user)
        db.session.flush()  # Get user ID before committing
        
        # Create a student profile linked to this proctor
        student_form = StudentProfileForm()
        if student_form.validate_on_submit():
            profile = StudentProfile(
                user_id=user.id,
                first_name=student_form.first_name.data,
                last_name=student_form.last_name.data,
                roll_number=student_form.roll_number.data,
                batch=student_form.batch.data,
                department=student_form.department.data,
                proctor_id=current_user.proctor_profile.id
            )
            db.session.add(profile)
            db.session.commit()
            
            flash('Student has been registered successfully.', 'success')
            return redirect(url_for('proctor_dashboard'))
        else:
            # If student form validation fails, delete the user and show form errors
            db.session.rollback()
    
    student_form = StudentProfileForm()
    return render_template('register_student.html', title='Register Student', 
                          form=form, student_form=student_form)


@app.route('/students')
@login_required
def students():
    if not current_user.is_proctor():
        flash('Access denied. You are not a proctor.', 'danger')
        return redirect(url_for('index'))
    
    # Ensure proctor has a profile
    if not current_user.proctor_profile:
        flash('Please complete your profile first.', 'info')
        return redirect(url_for('setup_proctor_profile'))
    
    # Get assigned students
    assigned_students = StudentProfile.query.filter_by(proctor_id=current_user.proctor_profile.id).all()
    
    # Get unassigned students
    unassigned_students = StudentProfile.query.filter_by(proctor_id=None).all()
    
    return render_template('students.html', title='My Students', 
                          assigned_students=assigned_students,
                          unassigned_students=unassigned_students)


@app.route('/student/<int:student_id>')
@login_required
def view_student(student_id):
    student = StudentProfile.query.get_or_404(student_id)
    
    # Security check: Ensure the viewer is either the student or the assigned proctor
    if current_user.is_student():
        if not current_user.student_profile or current_user.student_profile.id != student_id:
            flash('Access denied. You can only view your own profile.', 'danger')
            return redirect(url_for('index'))
    elif current_user.is_proctor():
        if not current_user.proctor_profile or current_user.proctor_profile.id != student.proctor_id:
            flash('Access denied. This student is not assigned to you.', 'danger')
            return redirect(url_for('index'))
    else:
        flash('Access denied.', 'danger')
        return redirect(url_for('index'))
    
    # Get student data
    marks = Mark.query.filter_by(student_id=student.id).order_by(Mark.created_at.desc()).all()
    diary_entries = ProctorDiary.query.filter_by(student_id=student.id).order_by(ProctorDiary.entry_date.desc()).all()
    meetings = Meeting.query.filter_by(student_id=student.id).order_by(Meeting.meeting_date.desc()).all()
    
    return render_template('student_view.html', title=f"Student: {student.first_name} {student.last_name}",
                          student=student, marks=marks, diary_entries=diary_entries,
                          meetings=meetings)


@app.route('/marks')
@login_required
def marks():
    if current_user.is_student():
        if not current_user.student_profile:
            flash('Please complete your profile first.', 'info')
            return redirect(url_for('setup_student_profile'))
        
        student_id = current_user.student_profile.id
        marks = Mark.query.filter_by(student_id=student_id).order_by(Mark.semester, Mark.subject).all()
        return render_template('marks.html', title='My Marks', marks=marks)
    
    elif current_user.is_proctor():
        if not current_user.proctor_profile:
            flash('Please complete your profile first.', 'info')
            return redirect(url_for('setup_proctor_profile'))
        
        students = StudentProfile.query.filter_by(proctor_id=current_user.proctor_profile.id).all()
        student_ids = [s.id for s in students]
        marks = Mark.query.filter(Mark.student_id.in_(student_ids)).order_by(Mark.created_at.desc()).all()
        return render_template('marks_proctor.html', title='Student Marks', marks=marks, students=students)
    
    flash('Access denied.', 'danger')
    return redirect(url_for('index'))


@app.route('/add_marks/<int:student_id>', methods=['GET', 'POST'])
@login_required
def add_marks(student_id):
    if not current_user.is_proctor():
        flash('Access denied. You are not a proctor.', 'danger')
        return redirect(url_for('index'))
    
    student = StudentProfile.query.get_or_404(student_id)
    
    # Check if the student is assigned to this proctor
    if current_user.proctor_profile.id != student.proctor_id:
        flash('Access denied. This student is not assigned to you.', 'danger')
        return redirect(url_for('index'))
    
    form = MarkForm()
    
    if form.validate_on_submit():
        mark = Mark(
            student_id=student.id,
            subject=form.subject.data,
            semester=form.semester.data,
            marks_obtained=form.marks_obtained.data,
            total_marks=form.total_marks.data,
            grade=form.grade.data,
            remarks=form.remarks.data
        )
        db.session.add(mark)
        db.session.commit()
        flash('Marks added successfully.', 'success')
        return redirect(url_for('view_student', student_id=student.id))
    
    return render_template('add_marks.html', title='Add Marks', form=form, student=student)


@app.route('/edit_marks/<int:mark_id>', methods=['GET', 'POST'])
@login_required
def edit_marks(mark_id):
    mark = Mark.query.get_or_404(mark_id)
    student = StudentProfile.query.get(mark.student_id)
    
    # Security check
    if current_user.is_proctor():
        if current_user.proctor_profile.id != student.proctor_id:
            flash('Access denied. This student is not assigned to you.', 'danger')
            return redirect(url_for('index'))
    else:
        flash('Access denied. Only proctors can edit marks.', 'danger')
        return redirect(url_for('index'))
    
    form = MarkForm(obj=mark)
    
    if form.validate_on_submit():
        form.populate_obj(mark)
        db.session.commit()
        flash('Marks updated successfully.', 'success')
        return redirect(url_for('view_student', student_id=student.id))
    
    return render_template('edit_marks.html', title='Edit Marks', form=form, student=student)


@app.route('/study_materials')
@login_required
def study_materials_list():
    # Both students and proctors can view study materials
    materials = StudyMaterial.query.order_by(StudyMaterial.upload_date.desc()).all()
    return render_template('study_materials.html', title='Study Materials', materials=materials)


@app.route('/upload_material', methods=['GET', 'POST'])
@login_required
def upload_material():
    if not current_user.is_proctor():
        flash('Access denied. Only proctors can upload materials.', 'danger')
        return redirect(url_for('index'))
    
    if not current_user.proctor_profile:
        flash('Please complete your profile first.', 'info')
        return redirect(url_for('setup_proctor_profile'))
    
    form = StudyMaterialForm()
    
    if form.validate_on_submit():
        # Save the uploaded file
        file = form.file.data
        if file and allowed_file(file.filename):
            # Create a unique filename to prevent collisions
            filename = secure_filename(str(uuid.uuid4()) + '_' + file.filename)
            file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(file_path)
            file_url = url_for('uploaded_file', filename=filename)
            
            material = StudyMaterial(
                proctor_id=current_user.proctor_profile.id,
                title=form.title.data,
                description=form.description.data,
                file_path=file_url,
                subject=form.subject.data,
                semester=form.semester.data
            )
            db.session.add(material)
            db.session.commit()
            
            flash('Study material uploaded successfully.', 'success')
            return redirect(url_for('study_materials_list'))
        else:
            flash('Invalid file type.', 'danger')
    
    return render_template('upload_material.html', title='Upload Study Material', form=form)


@app.route('/uploads/<filename>')
@login_required
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)


@app.route('/proctor_diary')
@login_required
def proctor_diary():
    if current_user.is_student():
        if not current_user.student_profile:
            flash('Please complete your profile first.', 'info')
            return redirect(url_for('setup_student_profile'))
        
        entries = ProctorDiary.query.filter_by(student_id=current_user.student_profile.id).order_by(ProctorDiary.entry_date.desc()).all()
        return render_template('diary_student.html', title='My Proctor Diary', entries=entries)
    
    elif current_user.is_proctor():
        if not current_user.proctor_profile:
            flash('Please complete your profile first.', 'info')
            return redirect(url_for('setup_proctor_profile'))
        
        students = StudentProfile.query.filter_by(proctor_id=current_user.proctor_profile.id).all()
        student_ids = [s.id for s in students]
        entries = ProctorDiary.query.filter(ProctorDiary.student_id.in_(student_ids)).order_by(ProctorDiary.entry_date.desc()).all()
        return render_template('diary_proctor.html', title='Proctor Diary Entries', entries=entries, students=students)
    
    flash('Access denied.', 'danger')
    return redirect(url_for('index'))


@app.route('/add_diary_entry/<int:student_id>', methods=['GET', 'POST'])
@login_required
def add_diary_entry(student_id):
    if not current_user.is_proctor():
        flash('Access denied. Only proctors can add diary entries.', 'danger')
        return redirect(url_for('index'))
    
    student = StudentProfile.query.get_or_404(student_id)
    
    # Check if the student is assigned to this proctor
    if current_user.proctor_profile.id != student.proctor_id:
        flash('Access denied. This student is not assigned to you.', 'danger')
        return redirect(url_for('index'))
    
    form = ProctorDiaryForm()
    
    if form.validate_on_submit():
        entry = ProctorDiary(
            student_id=student.id,
            content=form.content.data,
            action_required=form.action_required.data,
            action_details=form.action_details.data,
            action_deadline=form.action_deadline.data,
            status=form.status.data
        )
        db.session.add(entry)
        db.session.commit()
        
        flash('Diary entry added successfully.', 'success')
        return redirect(url_for('view_student', student_id=student.id))
    
    return render_template('add_diary_entry.html', title='Add Diary Entry', form=form, student=student)


@app.route('/edit_diary_entry/<int:entry_id>', methods=['GET', 'POST'])
@login_required
def edit_diary_entry(entry_id):
    entry = ProctorDiary.query.get_or_404(entry_id)
    student = StudentProfile.query.get(entry.student_id)
    
    # Security check
    if current_user.is_proctor():
        if current_user.proctor_profile.id != student.proctor_id:
            flash('Access denied. This student is not assigned to you.', 'danger')
            return redirect(url_for('index'))
    else:
        flash('Access denied. Only proctors can edit diary entries.', 'danger')
        return redirect(url_for('index'))
    
    form = ProctorDiaryForm(obj=entry)
    
    if form.validate_on_submit():
        form.populate_obj(entry)
        db.session.commit()
        
        flash('Diary entry updated successfully.', 'success')
        return redirect(url_for('view_student', student_id=student.id))
    
    return render_template('edit_diary_entry.html', title='Edit Diary Entry', form=form, student=student)


@app.route('/meetings')
@login_required
def meetings():
    if current_user.is_student():
        if not current_user.student_profile:
            flash('Please complete your profile first.', 'info')
            return redirect(url_for('setup_student_profile'))
        
        meetings = Meeting.query.filter_by(student_id=current_user.student_profile.id).order_by(Meeting.meeting_date).all()
        return render_template('meetings_student.html', title='My Meetings', meetings=meetings)
    
    elif current_user.is_proctor():
        if not current_user.proctor_profile:
            flash('Please complete your profile first.', 'info')
            return redirect(url_for('setup_proctor_profile'))
        
        students = StudentProfile.query.filter_by(proctor_id=current_user.proctor_profile.id).all()
        student_ids = [s.id for s in students]
        meetings = Meeting.query.filter(Meeting.student_id.in_(student_ids)).order_by(Meeting.meeting_date).all()
        return render_template('meetings_proctor.html', title='Scheduled Meetings', meetings=meetings, students=students)
    
    flash('Access denied.', 'danger')
    return redirect(url_for('index'))


@app.route('/schedule_meeting/<int:student_id>', methods=['GET', 'POST'])
@login_required
def schedule_meeting(student_id):
    if not current_user.is_proctor():
        flash('Access denied. Only proctors can schedule meetings.', 'danger')
        return redirect(url_for('index'))
    
    student = StudentProfile.query.get_or_404(student_id)
    
    # Check if the student is assigned to this proctor
    if current_user.proctor_profile.id != student.proctor_id:
        flash('Access denied. This student is not assigned to you.', 'danger')
        return redirect(url_for('index'))
    
    form = MeetingForm()
    
    if form.validate_on_submit():
        meeting = Meeting(
            student_id=student.id,
            title=form.title.data,
            description=form.description.data,
            meeting_date=form.meeting_date.data,
            duration_minutes=form.duration_minutes.data,
            location=form.location.data,
            meeting_link=form.meeting_link.data,
            status=form.status.data
        )
        db.session.add(meeting)
        db.session.commit()
        
        flash('Meeting scheduled successfully.', 'success')
        return redirect(url_for('view_student', student_id=student.id))
    
    return render_template('schedule_meeting.html', title='Schedule Meeting', form=form, student=student)


@app.route('/edit_meeting/<int:meeting_id>', methods=['GET', 'POST'])
@login_required
def edit_meeting(meeting_id):
    meeting = Meeting.query.get_or_404(meeting_id)
    student = StudentProfile.query.get(meeting.student_id)
    
    # Security check
    if current_user.is_proctor():
        if current_user.proctor_profile.id != student.proctor_id:
            flash('Access denied. This student is not assigned to you.', 'danger')
            return redirect(url_for('meetings'))
    elif current_user.is_student():
        if current_user.student_profile.id != meeting.student_id:
            flash('Access denied. This meeting is not scheduled for you.', 'danger')
            return redirect(url_for('meetings'))
    else:
        flash('Access denied.', 'danger')
        return redirect(url_for('index'))
    
    form = MeetingForm()
    
    if request.method == 'GET':
        # Pre-populate form with existing data
        form.title.data = meeting.title
        form.description.data = meeting.description
        form.meeting_date.data = meeting.meeting_date
        form.duration_minutes.data = meeting.duration_minutes
        form.location.data = meeting.location
        form.meeting_link.data = meeting.meeting_link
        form.status.data = meeting.status
    
    if form.validate_on_submit():
        # Update meeting details
        meeting.title = form.title.data
        meeting.description = form.description.data
        meeting.meeting_date = form.meeting_date.data
        meeting.duration_minutes = form.duration_minutes.data
        meeting.location = form.location.data
        meeting.meeting_link = form.meeting_link.data
        meeting.status = form.status.data
        
        db.session.commit()
        flash('Meeting updated successfully.', 'success')
        return redirect(url_for('meetings'))
    
    # Pass the meeting ID to the template for form action URL
    
    return render_template('edit_meeting.html', title='Edit Meeting', form=form, student=student, meeting_id=meeting_id)


@app.route('/assign_student/<int:student_id>', methods=['POST'])
@login_required
def assign_student(student_id):
    if not current_user.is_proctor():
        flash('Access denied. You are not a proctor.', 'danger')
        return redirect(url_for('index'))
    
    # Ensure proctor has a profile
    if not current_user.proctor_profile:
        flash('Please complete your profile first.', 'info')
        return redirect(url_for('setup_proctor_profile'))
    
    student = StudentProfile.query.get_or_404(student_id)
    
    # Check if student is already assigned
    if student.proctor_id is not None:
        flash('This student is already assigned to a proctor.', 'warning')
        return redirect(url_for('students'))
    
    # Assign student to current proctor
    student.proctor_id = current_user.proctor_profile.id
    db.session.commit()
    
    flash(f'Student {student.first_name} {student.last_name} has been assigned to you.', 'success')
    return redirect(url_for('students'))


# API Endpoints for React Frontend

@app.route('/api/user')
@login_required
def get_user():
    """Get current user information"""
    user_data = {
        'id': current_user.id,
        'username': current_user.username,
        'email': current_user.email,
        'role': current_user.role
    }
    
    if current_user.is_student() and current_user.student_profile:
        user_data['profile'] = {
            'id': current_user.student_profile.id,
            'first_name': current_user.student_profile.first_name,
            'last_name': current_user.student_profile.last_name,
            'roll_number': current_user.student_profile.roll_number,
            'batch': current_user.student_profile.batch,
            'department': current_user.student_profile.department
        }
    elif current_user.is_proctor() and current_user.proctor_profile:
        user_data['profile'] = {
            'id': current_user.proctor_profile.id,
            'first_name': current_user.proctor_profile.first_name,
            'last_name': current_user.proctor_profile.last_name,
            'department': current_user.proctor_profile.department,
            'designation': current_user.proctor_profile.designation
        }
    
    return jsonify(user_data)


@app.route('/api/students')
@login_required
def api_students():
    """Get students for a proctor"""
    if not current_user.is_proctor() or not current_user.proctor_profile:
        return jsonify({'error': 'Unauthorized'}), 403
    
    students = StudentProfile.query.filter_by(proctor_id=current_user.proctor_profile.id).all()
    students_data = [{
        'id': student.id,
        'first_name': student.first_name,
        'last_name': student.last_name,
        'roll_number': student.roll_number,
        'batch': student.batch,
        'department': student.department,
        'user_id': student.user_id
    } for student in students]
    
    return jsonify(students_data)


@app.route('/api/student/<int:student_id>')
@login_required
def api_student(student_id):
    """Get student details"""
    student = StudentProfile.query.get_or_404(student_id)
    
    # Security check
    if current_user.is_student():
        if not current_user.student_profile or current_user.student_profile.id != student_id:
            return jsonify({'error': 'Unauthorized'}), 403
    elif current_user.is_proctor():
        if not current_user.proctor_profile or current_user.proctor_profile.id != student.proctor_id:
            return jsonify({'error': 'Unauthorized'}), 403
    else:
        return jsonify({'error': 'Unauthorized'}), 403
    
    student_data = {
        'id': student.id,
        'first_name': student.first_name,
        'last_name': student.last_name,
        'roll_number': student.roll_number,
        'batch': student.batch,
        'department': student.department,
        'user_id': student.user_id,
        'proctor_id': student.proctor_id
    }
    
    return jsonify(student_data)


@app.route('/api/marks/student/<int:student_id>')
@login_required
def api_student_marks(student_id):
    """Get marks for a student"""
    student = StudentProfile.query.get_or_404(student_id)
    
    # Security check
    if current_user.is_student():
        if not current_user.student_profile or current_user.student_profile.id != student_id:
            return jsonify({'error': 'Unauthorized'}), 403
    elif current_user.is_proctor():
        if not current_user.proctor_profile or current_user.proctor_profile.id != student.proctor_id:
            return jsonify({'error': 'Unauthorized'}), 403
    else:
        return jsonify({'error': 'Unauthorized'}), 403
    
    marks = Mark.query.filter_by(student_id=student_id).all()
    marks_data = [{
        'id': mark.id,
        'subject': mark.subject,
        'semester': mark.semester,
        'marks_obtained': mark.marks_obtained,
        'total_marks': mark.total_marks,
        'grade': mark.grade,
        'remarks': mark.remarks,
        'created_at': mark.created_at.isoformat(),
        'updated_at': mark.updated_at.isoformat()
    } for mark in marks]
    
    return jsonify(marks_data)


@app.route('/api/diary/student/<int:student_id>')
@login_required
def api_student_diary(student_id):
    """Get diary entries for a student"""
    student = StudentProfile.query.get_or_404(student_id)
    
    # Security check
    if current_user.is_student():
        if not current_user.student_profile or current_user.student_profile.id != student_id:
            return jsonify({'error': 'Unauthorized'}), 403
    elif current_user.is_proctor():
        if not current_user.proctor_profile or current_user.proctor_profile.id != student.proctor_id:
            return jsonify({'error': 'Unauthorized'}), 403
    else:
        return jsonify({'error': 'Unauthorized'}), 403
    
    entries = ProctorDiary.query.filter_by(student_id=student_id).all()
    entries_data = [{
        'id': entry.id,
        'entry_date': entry.entry_date.isoformat(),
        'content': entry.content,
        'action_required': entry.action_required,
        'action_details': entry.action_details,
        'action_deadline': entry.action_deadline.isoformat() if entry.action_deadline else None,
        'status': entry.status
    } for entry in entries]
    
    return jsonify(entries_data)


@app.route('/api/meetings/student/<int:student_id>')
@login_required
def api_student_meetings(student_id):
    """Get meetings for a student"""
    student = StudentProfile.query.get_or_404(student_id)
    
    # Security check
    if current_user.is_student():
        if not current_user.student_profile or current_user.student_profile.id != student_id:
            return jsonify({'error': 'Unauthorized'}), 403
    elif current_user.is_proctor():
        if not current_user.proctor_profile or current_user.proctor_profile.id != student.proctor_id:
            return jsonify({'error': 'Unauthorized'}), 403
    else:
        return jsonify({'error': 'Unauthorized'}), 403
    
    meetings = Meeting.query.filter_by(student_id=student_id).all()
    meetings_data = [{
        'id': meeting.id,
        'title': meeting.title,
        'description': meeting.description,
        'meeting_date': meeting.meeting_date.isoformat(),
        'duration_minutes': meeting.duration_minutes,
        'location': meeting.location,
        'meeting_link': meeting.meeting_link,
        'status': meeting.status
    } for meeting in meetings]
    
    return jsonify(meetings_data)


@app.route('/api/materials')
@login_required
def api_materials():
    """Get study materials"""
    materials = StudyMaterial.query.all()
    materials_data = [{
        'id': material.id,
        'title': material.title,
        'description': material.description,
        'file_path': material.file_path,
        'subject': material.subject,
        'semester': material.semester,
        'upload_date': material.upload_date.isoformat(),
        'proctor_id': material.proctor_id
    } for material in materials]
    
    return jsonify(materials_data)
