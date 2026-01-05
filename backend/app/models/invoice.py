from datetime import datetime
import uuid
from app.extensions import db


class Invoice(db.Model):
    """Invoice generated when a purchase is approved"""
    __tablename__ = 'invoices'
    
    id = db.Column(db.Integer, primary_key=True)
    invoice_number = db.Column(db.String(50), unique=True, nullable=False, index=True)
    
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id'), nullable=False)
    purchase_request_id = db.Column(db.Integer, db.ForeignKey('purchase_requests.id'), nullable=True)
    
    amount = db.Column(db.Float, nullable=False)
    original_amount = db.Column(db.Float)  # Original price before discount
    discount_amount = db.Column(db.Float, default=0)
    
    status = db.Column(db.String(20), default='paid')  # paid, refunded, cancelled
    payment_method = db.Column(db.String(50))  # bank_transfer, cash, etc.
    
    # Course details at time of purchase (for historical record)
    course_title = db.Column(db.String(200))
    instructor_name = db.Column(db.String(100))
    
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    user = db.relationship('User', backref=db.backref('invoices', lazy=True))
    course = db.relationship('Course', backref=db.backref('invoices', lazy=True))
    purchase_request = db.relationship('PurchaseRequest', backref=db.backref('invoice', uselist=False))
    
    @staticmethod
    def generate_invoice_number():
        """Generate unique invoice number"""
        date_part = datetime.utcnow().strftime('%Y%m%d')
        unique_part = str(uuid.uuid4())[:8].upper()
        return f"INV-{date_part}-{unique_part}"
    
    def to_dict(self):
        return {
            'id': self.id,
            'invoice_number': self.invoice_number,
            'user_id': self.user_id,
            'username': self.user.username if self.user else None,
            'user_email': self.user.email if self.user else None,
            'course_id': self.course_id,
            'course_title': self.course_title,
            'instructor_name': self.instructor_name,
            'amount': self.amount,
            'original_amount': self.original_amount,
            'discount_amount': self.discount_amount,
            'status': self.status,
            'payment_method': self.payment_method,
            'notes': self.notes,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
