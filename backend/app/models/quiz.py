from datetime import datetime
from app.extensions import db


class Quiz(db.Model):
    """Quiz/Test associated with a course, section, or lesson"""
    __tablename__ = 'quizzes'
    
    id = db.Column(db.Integer, primary_key=True)
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id'), nullable=False, index=True)
    section_id = db.Column(db.Integer, db.ForeignKey('course_sections.id'), nullable=True)
    lesson_id = db.Column(db.Integer, db.ForeignKey('course_lessons.id'), nullable=True)
    
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    time_limit = db.Column(db.Integer)  # Time limit in minutes, null = no limit
    passing_score = db.Column(db.Float, default=60)  # Passing percentage
    max_attempts = db.Column(db.Integer, default=0)  # 0 = unlimited attempts
    is_published = db.Column(db.Boolean, default=False)
    sort_order = db.Column(db.Integer, default=0)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    course = db.relationship('Course', backref=db.backref('quizzes', lazy=True))
    section = db.relationship('CourseSection', backref=db.backref('quizzes', lazy=True))
    lesson = db.relationship('CourseLesson', backref=db.backref('quizzes', lazy=True))
    
    def to_dict(self, include_questions=False):
        result = {
            'id': self.id,
            'course_id': self.course_id,
            'section_id': self.section_id,
            'lesson_id': self.lesson_id,
            'title': self.title,
            'description': self.description,
            'time_limit': self.time_limit,
            'passing_score': self.passing_score,
            'max_attempts': self.max_attempts,
            'is_published': self.is_published,
            'sort_order': self.sort_order,
            'question_count': len(self.questions) if hasattr(self, 'questions') else 0,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_questions and hasattr(self, 'questions'):
            result['questions'] = [q.to_dict() for q in self.questions]
        return result


class Question(db.Model):
    """Question in a quiz"""
    __tablename__ = 'questions'
    
    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quizzes.id'), nullable=False, index=True)
    
    question_type = db.Column(db.String(20), default='multiple_choice')  # multiple_choice, true_false, essay
    content = db.Column(db.Text, nullable=False)
    explanation = db.Column(db.Text)  # Explanation for the correct answer
    points = db.Column(db.Float, default=1)
    sort_order = db.Column(db.Integer, default=0)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationship
    quiz = db.relationship('Quiz', backref=db.backref('questions', lazy=True, order_by='Question.sort_order'))
    
    def to_dict(self, include_correct=True):
        result = {
            'id': self.id,
            'quiz_id': self.quiz_id,
            'question_type': self.question_type,
            'content': self.content,
            'points': self.points,
            'sort_order': self.sort_order,
            'options': [opt.to_dict(include_correct=include_correct) for opt in self.options] if hasattr(self, 'options') else [],
        }
        if include_correct:
            result['explanation'] = self.explanation
        return result


class QuestionOption(db.Model):
    """Answer options for a question"""
    __tablename__ = 'question_options'
    
    id = db.Column(db.Integer, primary_key=True)
    question_id = db.Column(db.Integer, db.ForeignKey('questions.id'), nullable=False, index=True)
    
    content = db.Column(db.Text, nullable=False)
    is_correct = db.Column(db.Boolean, default=False)
    sort_order = db.Column(db.Integer, default=0)
    
    # Relationship
    question = db.relationship('Question', backref=db.backref('options', lazy=True, order_by='QuestionOption.sort_order'))
    
    def to_dict(self, include_correct=True):
        result = {
            'id': self.id,
            'question_id': self.question_id,
            'content': self.content,
            'sort_order': self.sort_order,
        }
        if include_correct:
            result['is_correct'] = self.is_correct
        return result
