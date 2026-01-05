from datetime import datetime
from app.extensions import db


class CourseLesson(db.Model):
    __tablename__ = 'course_lessons'

    id = db.Column(db.Integer, primary_key=True)
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id'), nullable=False, index=True)
    section_id = db.Column(db.Integer, db.ForeignKey('course_sections.id'), nullable=True, index=True)

    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    sort_order = db.Column(db.Integer, default=0)

    # Video stored locally
    video_path = db.Column(db.String(500))
    video_mime_type = db.Column(db.String(120))
    video_size = db.Column(db.BigInteger)

    is_preview = db.Column(db.Boolean, default=False)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    course = db.relationship('Course', backref=db.backref('lessons', lazy=True, order_by='CourseLesson.sort_order'))
    section = db.relationship('CourseSection', backref=db.backref('lessons', lazy=True, order_by='CourseLesson.sort_order'))

    def to_dict(self):
        return {
            'id': self.id,
            'course_id': self.course_id,
            'section_id': self.section_id,
            'title': self.title,
            'description': self.description,
            'sort_order': self.sort_order,
            'video_path': self.video_path,
            'video_mime_type': self.video_mime_type,
            'video_size': self.video_size,
            'is_preview': self.is_preview,
            'created_at': self.created_at.isoformat(),
        }

