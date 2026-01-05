from datetime import datetime
from app.extensions import db


class Favorite(db.Model):
    """User favorite courses"""
    __tablename__ = 'favorites'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id'), nullable=False, index=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    user = db.relationship('User', backref=db.backref('favorites', lazy=True))
    course = db.relationship('Course', backref=db.backref('favorites', lazy=True))
    
    # Unique constraint: one user can only favorite a course once
    __table_args__ = (db.UniqueConstraint('user_id', 'course_id', name='unique_user_course_favorite'),)
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'course_id': self.course_id,
            'course': self.course.to_dict() if self.course else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }


