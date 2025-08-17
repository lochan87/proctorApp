from flask_wtf import FlaskForm
from flask_wtf.file import FileField, FileRequired
from wtforms import StringField, PasswordField, BooleanField, SubmitField, TextAreaField, SelectField
from wtforms import IntegerField, FloatField, DateTimeField
from wtforms.validators import DataRequired, Email, EqualTo, ValidationError, Length, Optional
from models import User, StudentProfile
from app import allowed_file


class LoginForm(FlaskForm):
    username = StringField('Username', validators=[DataRequired()])
    password = PasswordField('Password', validators=[DataRequired()])
    remember_me = BooleanField('Remember Me')
    submit = SubmitField('Sign In')


class RegistrationForm(FlaskForm):
    username = StringField('Username', validators=[DataRequired(), Length(min=4, max=64)])
    email = StringField('Email', validators=[DataRequired(), Email()])
    password = PasswordField('Password', validators=[DataRequired(), Length(min=8)])
    password2 = PasswordField('Repeat Password', validators=[DataRequired(), EqualTo('password')])
    role = SelectField('Role', choices=[('student', 'Student'), ('proctor', 'Proctor')])
    submit = SubmitField('Register')

    def validate_username(self, username):
        user = User.query.filter_by(username=username.data).first()
        if user is not None:
            raise ValidationError('Please use a different username.')

    def validate_email(self, email):
        user = User.query.filter_by(email=email.data).first()
        if user is not None:
            raise ValidationError('Please use a different email address.')


class StudentProfileForm(FlaskForm):
    first_name = StringField('First Name', validators=[DataRequired()])
    last_name = StringField('Last Name', validators=[DataRequired()])
    roll_number = StringField('USN', validators=[DataRequired()])
    batch = StringField('Batch', validators=[DataRequired()])
    department = StringField('Department', validators=[DataRequired()])
    submit = SubmitField('Save Profile')

    def validate_roll_number(self, roll_number):
        student = StudentProfile.query.filter_by(roll_number=roll_number.data).first()
        if student is not None:
            raise ValidationError('This USN is already registered.')


class ProctorProfileForm(FlaskForm):
    first_name = StringField('First Name', validators=[DataRequired()])
    last_name = StringField('Last Name', validators=[DataRequired()])
    department = StringField('Department', validators=[DataRequired()])
    designation = StringField('Designation', validators=[DataRequired()])
    submit = SubmitField('Save Profile')


class MarkForm(FlaskForm):
    subject = StringField('Subject', validators=[DataRequired()])
    semester = StringField('Semester', validators=[DataRequired()])
    marks_obtained = FloatField('Marks Obtained', validators=[DataRequired()])
    total_marks = FloatField('Total Marks', validators=[DataRequired()])
    grade = StringField('Grade', validators=[Length(max=2), Optional()])
    remarks = TextAreaField('Remarks', validators=[Optional()])
    submit = SubmitField('Save Marks')


class StudyMaterialForm(FlaskForm):
    title = StringField('Title', validators=[DataRequired()])
    description = TextAreaField('Description', validators=[Optional()])
    subject = StringField('Subject', validators=[DataRequired()])
    semester = StringField('Semester', validators=[DataRequired()])
    file = FileField('File', validators=[FileRequired()])
    submit = SubmitField('Upload Material')
    
    def validate_file(self, file):
        if file.data and not allowed_file(file.data.filename):
            raise ValidationError('File type not allowed. Please upload a document file (PDF, DOC, DOCX, etc.)')


class ProctorDiaryForm(FlaskForm):
    content = TextAreaField('Diary Entry', validators=[DataRequired()])
    action_required = BooleanField('Action Required')
    action_details = TextAreaField('Action Details', validators=[Optional()])
    action_deadline = DateTimeField('Action Deadline', format='%Y-%m-%d %H:%M', validators=[Optional()])
    status = SelectField('Status', choices=[
        ('pending', 'Pending'),
        ('in-progress', 'In Progress'),
        ('completed', 'Completed')
    ])
    submit = SubmitField('Save Entry')


class MeetingForm(FlaskForm):
    title = StringField('Title', validators=[DataRequired()])
    description = TextAreaField('Description', validators=[Optional()])
    meeting_date = DateTimeField('Meeting Date and Time', format='%Y-%m-%d %H:%M', validators=[DataRequired()])
    duration_minutes = IntegerField('Duration (minutes)', default=30, validators=[DataRequired()])
    location = StringField('Location', validators=[Optional()])
    meeting_link = StringField('Meeting Link', validators=[Optional()])
    status = SelectField('Status', choices=[
        ('scheduled', 'Scheduled'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled')
    ])
    submit = SubmitField('Schedule Meeting')
