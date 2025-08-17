from flask_migrate import Migrate
from app import app, db
import os
import sys

# This allows the Flask CLI to work when this file is run
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

migrate = Migrate(app, db)

if __name__ == '__main__':
    app.run()
