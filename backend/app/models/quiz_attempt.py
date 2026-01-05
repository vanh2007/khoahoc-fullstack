from datetime import datetime
from app.extensions import db


class QuizAttempt(db.Model):
    """Record of a user's attempt at a quiz"""
    __tablename__ = 'quiz_attempts'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quizzes.id'), nullable=False, index=True)
    
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    submitted_at = db.Column(db.DateTime)
    time_spent = db.Column(db.Integer)  # Time spent in seconds
    
    score = db.Column(db.Float)  # Actual score points
    max_score = db.Column(db.Float)  # Maximum possible score
    percentage = db.Column(db.Float)  # Score percentage
    passed = db.Column(db.Boolean)
    
    answers = db.Column(db.JSON)  # Store user's answers as JSON
    # Format: [{"question_id": 1, "selected_options": [2], "essay_answer": null}, ...]
    
    # Relationships
    user = db.relationship('User', backref=db.backref('quiz_attempts', lazy=True))
    quiz = db.relationship('Quiz', backref=db.backref('attempts', lazy=True))
    
    def to_dict(self, include_answers=False):
        result = {
            'id': self.id,
            'user_id': self.user_id,
            'quiz_id': self.quiz_id,
            'quiz_title': self.quiz.title if self.quiz else None,
            'started_at': self.started_at.isoformat() if self.started_at else None,
            'submitted_at': self.submitted_at.isoformat() if self.submitted_at else None,
            'time_spent': self.time_spent,
            'score': self.score,
            'max_score': self.max_score,
            'percentage': self.percentage,
            'passed': self.passed,
        }
        if include_answers:
            result['answers'] = self.answers
        return result
