from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app.extensions import db
from app.models.purchase_request import PurchaseRequest
from app.models.enrollment import Enrollment
from app.models.user import User

purchases_bp = Blueprint('purchases', __name__)

@purchases_bp.route('/', methods=['GET'])
@jwt_required()
def get_purchases():
    """Admin gets all purchase requests"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    requests = PurchaseRequest.query.order_by(PurchaseRequest.created_at.desc()).all()
    return jsonify([r.to_dict() for r in requests]), 200

@purchases_bp.route('/my-requests', methods=['GET'])
@jwt_required()
def my_requests():
    """User gets their own purchase requests"""
    user_id = get_jwt_identity()
    requests = PurchaseRequest.query.filter_by(user_id=int(user_id)).order_by(PurchaseRequest.created_at.desc()).all()
    return jsonify([r.to_dict() for r in requests]), 200

@purchases_bp.route('/', methods=['POST'])
@jwt_required()
def create_purchase():
    """Student creates a purchase request"""
    from app.models.course import Course
    
    user_id = get_jwt_identity()
    data = request.get_json()
    course_id = data.get('course_id')
    
    # Check if course exists and is available for purchase
    course = Course.query.get_or_404(course_id)
    
    # Check if course is published, approved and active
    if not course.is_published or course.status != 'approved' or not course.is_active:
        return jsonify({'error': 'Khóa học này hiện không khả dụng để mua'}), 403
    
    # Check if already enrolled
    existing_enrollment = Enrollment.query.filter_by(
        user_id=int(user_id), 
        course_id=course_id
    ).first()
    if existing_enrollment:
        return jsonify({'error': 'You are already enrolled in this course'}), 400
    
    # Check if already has pending request
    existing_request = PurchaseRequest.query.filter_by(
        user_id=int(user_id),
        course_id=course_id,
        status='pending'
    ).first()
    if existing_request:
        return jsonify({'error': 'You already have a pending request for this course'}), 400
    
    purchase = PurchaseRequest(
        user_id=int(user_id),
        course_id=course_id,
        payment_proof=data.get('payment_proof'),
        note=data.get('note')
    )
    
    db.session.add(purchase)
    db.session.commit()
    
    return jsonify(purchase.to_dict()), 201

@purchases_bp.route('/<int:id>/approve', methods=['POST'])
@jwt_required()
def approve_purchase(id):
    """Admin approves purchase and enrolls student"""
    from app.models.invoice import Invoice
    from app.models.notification import Notification
    
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    purchase = PurchaseRequest.query.get_or_404(id)
    
    if purchase.status != 'pending':
        return jsonify({'error': 'This request has already been processed'}), 400
    
    # Update status
    purchase.status = 'approved'
    
    # Create enrollment
    enrollment = Enrollment(
        user_id=purchase.user_id,
        course_id=purchase.course_id
    )
    db.session.add(enrollment)
    db.session.flush()  # Flush to get enrollment ID
    
    # Auto-create chat thread with instructor
    try:
        from app.models.chat_thread import ChatThread
        from app.models.course import Course
        
        course = Course.query.get(purchase.course_id)
        if course and course.instructor_id:
            # Check if thread already exists
            existing_thread = ChatThread.query.filter_by(
                student_id=purchase.user_id,
                instructor_id=course.instructor_id,
                course_id=purchase.course_id
            ).first()
            
            if not existing_thread:
                thread = ChatThread(
                    student_id=purchase.user_id,
                    instructor_id=course.instructor_id,
                    course_id=purchase.course_id
                )
                db.session.add(thread)
    except Exception as e:
        # Don't fail enrollment if chat thread creation fails
        print(f"Error creating chat thread: {e}")
    
    # Create invoice
    invoice = Invoice(
        invoice_number=Invoice.generate_invoice_number(),
        user_id=purchase.user_id,
        course_id=purchase.course_id,
        purchase_request_id=purchase.id,
        amount=purchase.course.price,
        original_amount=purchase.course.original_price or purchase.course.price,
        discount_amount=(purchase.course.original_price or purchase.course.price) - purchase.course.price,
        course_title=purchase.course.title,
        instructor_name=purchase.course.instructor.username if purchase.course.instructor else None,
        payment_method='bank_transfer'
    )
    db.session.add(invoice)
    
    # Create notification for user
    notification = Notification(
        user_id=purchase.user_id,
        title='Đăng ký khóa học thành công!',
        content=f'Yêu cầu mua khóa học "{purchase.course.title}" đã được phê duyệt. Bạn có thể bắt đầu học ngay!',
        type='success',
        link=f'/learn/{purchase.course_id}'
    )
    db.session.add(notification)
    
    db.session.commit()
    
    return jsonify({
        'message': 'Purchase approved and student enrolled',
        'request': purchase.to_dict(),
        'invoice': invoice.to_dict()
    }), 200

@purchases_bp.route('/<int:id>/reject', methods=['POST'])
@jwt_required()
def reject_purchase(id):
    """Admin rejects purchase request"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    purchase = PurchaseRequest.query.get_or_404(id)
    
    if purchase.status != 'pending':
        return jsonify({'error': 'This request has already been processed'}), 400
    
    purchase.status = 'rejected'
    data = request.get_json() or {}
    purchase.note = data.get('note', purchase.note)
    
    db.session.commit()
    
    return jsonify({'message': 'Purchase rejected', 'request': purchase.to_dict()}), 200
