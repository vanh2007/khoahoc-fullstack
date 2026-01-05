import os
# Don't use dotenv - use hardcoded config instead
# from dotenv import load_dotenv
# load_dotenv()

from app import create_app, db
from app.models.user import User

app = create_app('development')

with app.app_context():
    print("Dropping all tables...")
    db.drop_all()
    
    print("Creating database tables...")
    db.create_all()
    print("Tables created.")

    # Create default admin if not exists
    if not User.query.filter_by(username='admin').first():
        admin = User(username='admin', email='admin@example.com', role='admin')
        admin.set_password('admin123')
        db.session.add(admin)
        db.session.commit()
        print("Default admin created: admin/admin123")
    
    print("Database initialized successfully!")
