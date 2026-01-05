from datetime import datetime
from app.extensions import db


class LessonProgress(db.Model):
    """Track user progress for each lesson"""
    __tablename__ = 'lesson_progress'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    lesson_id = db.Column(db.Integer, db.ForeignKey('course_lessons.id'), nullable=False, index=True)
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id'), nullable=False, index=True)
    
    is_completed = db.Column(db.Boolean, default=False)
    watched_seconds = db.Column(db.Integer, default=0)  # Video progress in seconds
    total_duration = db.Column(db.Integer, default=0)  # Total video duration
    completed_at = db.Column(db.DateTime)
    last_accessed = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Unique constraint to prevent duplicates
    __table_args__ = (
        db.UniqueConstraint('user_id', 'lesson_id', name='unique_user_lesson_progress'),
    )
    
    # Relationships
    user = db.relationship('User', backref=db.backref('lesson_progress', lazy=True))
    lesson = db.relationship('CourseLesson', backref=db.backref('progress_records', lazy=True))
    course = db.relationship('Course', backref=db.backref('lesson_progress', lazy=True))
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'lesson_id': self.lesson_id,
            'course_id': self.course_id,
            'is_completed': self.is_completed,
            'watched_seconds': self.watched_seconds,
            'total_duration': self.total_duration,
            'progress_percent': round((self.watched_seconds / self.total_duration * 100) if self.total_duration > 0 else 0, 1),
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'last_accessed': self.last_accessed.isoformat() if self.last_accessed else None,
        }
