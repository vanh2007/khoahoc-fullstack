from datetime import datetime
from app.extensions import db


class ChatThread(db.Model):
    __tablename__ = 'chat_threads'

    id = db.Column(db.Integer, primary_key=True)

    student_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    staff_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True, index=True)  # admin/instructor assigned

    course_id = db.Column(db.Integer, db.ForeignKey('courses.id'), nullable=True, index=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    student = db.relationship('User', foreign_keys=[student_id], backref=db.backref('chat_threads_as_student', lazy=True))
    staff = db.relationship('User', foreign_keys=[staff_id], backref=db.backref('chat_threads_as_staff', lazy=True))
    course = db.relationship('Course', backref=db.backref('chat_threads', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'student_id': self.student_id,
            'staff_id': self.staff_id,
            'course_id': self.course_id,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
        }

