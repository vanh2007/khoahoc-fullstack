from datetime import datetime
from app.extensions import db


class CourseRating(db.Model):
    __tablename__ = 'course_ratings'

    id = db.Column(db.Integer, primary_key=True)
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id'), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)

    stars = db.Column(db.Integer, nullable=False)  # 1..5
    review_text = db.Column(db.Text)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint('course_id', 'user_id', name='uq_course_ratings_course_user'),
    )

    course = db.relationship('Course', backref=db.backref('ratings', lazy=True))
    user = db.relationship('User', backref=db.backref('course_ratings', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'course_id': self.course_id,
            'user_id': self.user_id,
            'username': self.user.username,
            'stars': self.stars,
            'review_text': self.review_text,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
        }

