#!/bin/bash
# This script runs database migrations and then starts the application

# Install Flask-Migrate if it's not already installed
pip install flask-migrate

# Initialize migrations if not already initialized
if [ ! -d "migrations" ]; then
    echo "Initializing database migrations..."
    flask db init
fi

# Run migrations
echo "Running database migrations..."
flask db migrate -m "Initial migration"
flask db upgrade

# Start the application
echo "Starting application..."
gunicorn main:app
