"""
Script to update old avatar paths from /uploads/avatars/ to /api/uploads/avatars/
Run: python update_avatar_paths.py
"""
from app import create_app
from app.extensions import db
from app.models.user import User
import os

app = create_app(os.getenv('FLASK_CONFIG', 'default'))

with app.app_context():
    users = User.query.filter(User.avatar.isnot(None)).all()
    updated_count = 0
    
    for user in users:
        if user.avatar and user.avatar.startswith('/uploads/avatars/'):
            old_path = user.avatar
            new_path = f"/api{old_path}"  # /uploads/avatars/ -> /api/uploads/avatars/
            user.avatar = new_path
            updated_count += 1
            print(f"Updated user {user.id} ({user.username}): {old_path} -> {new_path}")
    
    if updated_count > 0:
        db.session.commit()
        print(f"\nUpdated {updated_count} avatar paths successfully!")
    else:
        print("No avatar paths to update.")

