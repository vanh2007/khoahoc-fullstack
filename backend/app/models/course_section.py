from datetime import datetime
from app.extensions import db


class CourseSection(db.Model):
    __tablename__ = 'course_sections'

    id = db.Column(db.Integer, primary_key=True)
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id'), nullable=False, index=True)
    title = db.Column(db.String(200), nullable=False)
    sort_order = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    course = db.relationship('Course', backref=db.backref('sections', lazy=True, order_by='CourseSection.sort_order'))

    def to_dict(self, include_quizzes=False):
        result = {
            'id': self.id,
            'course_id': self.course_id,
            'title': self.title,
            'sort_order': self.sort_order,
            'created_at': self.created_at.isoformat(),
            'lessons': [l.to_dict() for l in self.lessons] if hasattr(self, 'lessons') else [],
            'lesson_count': len(self.lessons) if hasattr(self, 'lessons') else 0
        }
        if include_quizzes:
            result['quizzes'] = [q.to_dict() for q in self.quizzes] if hasattr(self, 'quizzes') else []
        return result

