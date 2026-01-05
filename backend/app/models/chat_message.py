from datetime import datetime
from app.extensions import db


class ChatMessage(db.Model):
    __tablename__ = 'chat_messages'

    id = db.Column(db.Integer, primary_key=True)
    thread_id = db.Column(db.Integer, db.ForeignKey('chat_threads.id'), nullable=False, index=True)
    sender_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)

    content = db.Column(db.Text, nullable=False)
    image_url = db.Column(db.String(500), nullable=True)  # URL to uploaded image
    is_read = db.Column(db.Boolean, default=False, nullable=False)  # Track read status

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    thread = db.relationship('ChatThread', backref=db.backref('messages', lazy=True, order_by='ChatMessage.created_at'))
    sender = db.relationship('User', backref=db.backref('chat_messages', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'thread_id': self.thread_id,
            'sender_id': self.sender_id,
            'sender_username': self.sender.username,
            'content': self.content,
            'image_url': self.image_url,
            'is_read': self.is_read,
            'created_at': self.created_at.isoformat(),
        }

