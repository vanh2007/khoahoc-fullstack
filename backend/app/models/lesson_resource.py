from datetime import datetime
from app.extensions import db


class LessonResource(db.Model):
    __tablename__ = 'lesson_resources'

    id = db.Column(db.Integer, primary_key=True)
    lesson_id = db.Column(db.Integer, db.ForeignKey('course_lessons.id'), nullable=False, index=True)

    file_name = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    mime_type = db.Column(db.String(120))
    size = db.Column(db.BigInteger)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    lesson = db.relationship('CourseLesson', backref=db.backref('resources', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'lesson_id': self.lesson_id,
            'file_name': self.file_name,
            'file_path': self.file_path,
            'mime_type': self.mime_type,
            'size': self.size,
            'created_at': self.created_at.isoformat(),
        }

