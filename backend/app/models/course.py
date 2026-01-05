from datetime import datetime
from app.extensions import db

class Course(db.Model):
    __tablename__ = 'courses'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    content = db.Column(db.Text)  # Detailed course content/curriculum
    price = db.Column(db.Float, default=0)
    original_price = db.Column(db.Float, default=0)  # For showing discount
    image_url = db.Column(db.String(500))
    video_url = db.Column(db.String(500))  # Preview/intro video
    duration = db.Column(db.String(50))  # e.g., "10 hours"
    level = db.Column(db.String(50), default='Beginner')  # Beginner, Intermediate, Advanced
    category_id = db.Column(db.Integer, db.ForeignKey('categories.id'), nullable=True)
    instructor_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    # Approval workflow: draft -> pending -> approved/rejected
    status = db.Column(db.String(20), default='draft')  # draft, pending, approved, rejected
    is_published = db.Column(db.Boolean, default=False)
    is_active = db.Column(db.Boolean, default=True)  # Active/Inactive - controls visibility on web
    reject_reason = db.Column(db.Text)  # Reason for rejection
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationship
    instructor = db.relationship('User', backref=db.backref('courses', lazy=True))
    category = db.relationship('Category', backref=db.backref('courses', lazy=True))

    def to_dict(self, include_content=False):
        result = {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'price': self.price,
            'original_price': self.original_price,
            'image_url': self.image_url,
            'video_url': self.video_url,
            'duration': self.duration,
            'level': self.level,
            'category_id': self.category_id,
            'category_name': self.category.name if self.category else None,
            'instructor': self.instructor.username if self.instructor else None,
            'instructor_id': self.instructor_id,
            'instructor_avatar': self.instructor.avatar if self.instructor else None,
            'status': self.status,
            'is_published': self.is_published,
            'is_active': self.is_active,
            'reject_reason': self.reject_reason,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'section_count': len(self.sections) if hasattr(self, 'sections') else 0,
            'lesson_count': len(self.lessons) if hasattr(self, 'lessons') else 0
        }
        if include_content:
            result['content'] = self.content
            result['sections'] = [s.to_dict() for s in self.sections] if hasattr(self, 'sections') else []
        return result
