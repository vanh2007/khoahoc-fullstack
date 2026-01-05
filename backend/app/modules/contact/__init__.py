from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt
from app.extensions import db
from app.models.contact import Contact

contact_bp = Blueprint('contact', __name__)


@contact_bp.route('/', methods=['POST'])
def submit_contact():
    """Submit contact form"""
    data = request.get_json()
    
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    subject = data.get('subject', '').strip()
    message = data.get('message', '').strip()
    
    if not all([name, email, message]):
        return jsonify({'error': 'Vui lòng điền đầy đủ thông tin'}), 400
    
    # Validate email format
    if '@' not in email or '.' not in email.split('@')[1]:
        return jsonify({'error': 'Email không hợp lệ'}), 400
    
    # Save to database
    contact = Contact(
        name=name,
        email=email,
        subject=subject,
        message=message
    )
    
    db.session.add(contact)
    db.session.commit()
    
    return jsonify({
        'message': 'Cảm ơn bạn đã liên hệ! Chúng tôi sẽ phản hồi sớm nhất.'
    }), 201


@contact_bp.route('/', methods=['GET'])
@jwt_required()
def get_contacts():
    """Get contact messages (Admin only)"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    
    query = Contact.query.order_by(Contact.created_at.desc())
    
    pagination = query.paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'contacts': [contact.to_dict() for contact in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200


@contact_bp.route('/<int:contact_id>/read', methods=['POST'])
@jwt_required()
def mark_as_read(contact_id):
    """Mark contact as read (Admin only)"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    contact = Contact.query.get_or_404(contact_id)
    contact.is_read = True
    db.session.commit()
    
    return jsonify({'message': 'Đã đánh dấu đã đọc'}), 200


@contact_bp.route('/<int:contact_id>', methods=['DELETE'])
@jwt_required()
def delete_contact(contact_id):
    """Delete contact message (Admin only)"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    contact = Contact.query.get_or_404(contact_id)
    db.session.delete(contact)
    db.session.commit()
    
    return jsonify({'message': 'Đã xóa tin nhắn'}), 200
