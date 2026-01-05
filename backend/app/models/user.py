from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
from app.extensions import db

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(64), index=True, unique=True, nullable=False)
    email = db.Column(db.String(120), index=True, unique=True, nullable=False)
    password_hash = db.Column(db.String(256))
    role = db.Column(db.String(20), default='student')  # admin, student, instructor
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Profile fields
    avatar = db.Column(db.String(500))
    phone = db.Column(db.String(20))
    bio = db.Column(db.Text)
    full_name = db.Column(db.String(100))

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'role': self.role,
            'avatar': self.avatar,
            'phone': self.phone,
            'bio': self.bio,
            'full_name': self.full_name,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
