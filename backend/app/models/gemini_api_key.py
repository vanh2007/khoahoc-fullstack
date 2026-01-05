from datetime import datetime
from app.extensions import db


class GeminiApiKey(db.Model):
    __tablename__ = 'gemini_api_keys'

    id = db.Column(db.Integer, primary_key=True)
    key_value = db.Column(db.String(255), nullable=False, unique=True)
    status = db.Column(db.String(50), default='active', index=True)  # active, rate_limited, invalid, disabled

    usage_count = db.Column(db.Integer, default=0)
    fail_count = db.Column(db.Integer, default=0)

    last_used_at = db.Column(db.DateTime)
    last_checked_at = db.Column(db.DateTime)
    last_error = db.Column(db.Text)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'key_value': '...'.join([self.key_value[:4], self.key_value[-4:]]),  # Mask the key for security
            'status': self.status,
            'usage_count': self.usage_count,
            'fail_count': self.fail_count,
            'last_used_at': self.last_used_at.isoformat() if self.last_used_at else None,
            'last_checked_at': self.last_checked_at.isoformat() if self.last_checked_at else None,
            'last_error': self.last_error,
            'created_at': self.created_at.isoformat(),
        }

