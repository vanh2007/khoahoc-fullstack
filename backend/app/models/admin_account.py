from datetime import datetime
from app.extensions import db


class AdminAccount(db.Model):
    """Admin payment account information"""
    __tablename__ = 'admin_accounts'
    
    id = db.Column(db.Integer, primary_key=True)
    bank_name = db.Column(db.String(100), nullable=False)
    account_number = db.Column(db.String(50), nullable=False)
    account_holder = db.Column(db.String(100), nullable=False)
    branch = db.Column(db.String(200))  # Chi nhánh ngân hàng
    qr_code_url = db.Column(db.String(500))  # URL ảnh QR code
    is_active = db.Column(db.Boolean, default=True)
    notes = db.Column(db.Text)  # Ghi chú thêm
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'bank_name': self.bank_name,
            'account_number': self.account_number,
            'account_holder': self.account_holder,
            'branch': self.branch,
            'qr_code_url': self.qr_code_url,
            'is_active': self.is_active,
            'notes': self.notes,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }


