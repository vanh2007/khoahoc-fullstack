from datetime import datetime
from app.extensions import db


class LessonComment(db.Model):
    __tablename__ = 'lesson_comments'

    id = db.Column(db.Integer, primary_key=True)
    lesson_id = db.Column(db.Integer, db.ForeignKey('course_lessons.id'), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)

    # Threaded comments
    parent_id = db.Column(db.Integer, db.ForeignKey('lesson_comments.id'), nullable=True, index=True)

    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    lesson = db.relationship('CourseLesson', backref=db.backref('comments', lazy=True, order_by='LessonComment.created_at'))
    user = db.relationship('User', backref=db.backref('lesson_comments', lazy=True))

    parent = db.relationship('LessonComment', remote_side=[id], backref=db.backref('replies', lazy=True, order_by='LessonComment.created_at'))

    def to_dict(self):
        return {
            'id': self.id,
            'lesson_id': self.lesson_id,
            'user_id': self.user_id,
            'username': self.user.username,
            'parent_id': self.parent_id,
            'content': self.content,
            'created_at': self.created_at.isoformat(),
        }

