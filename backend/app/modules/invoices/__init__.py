from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app.extensions import db
from app.models.invoice import Invoice
from app.models.user import User
from app.models.course import Course

invoices_bp = Blueprint('invoices', __name__)


@invoices_bp.route('/', methods=['GET'])
@jwt_required()
def get_invoices():
    """Get invoices - Admin sees all, users see their own"""
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    status = request.args.get('status')
    
    query = Invoice.query
    
    if claims.get('role') != 'admin':
        # Regular users only see their own invoices
        query = query.filter_by(user_id=user_id)
    
    if status:
        query = query.filter_by(status=status)
    
    pagination = query.order_by(Invoice.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'invoices': [inv.to_dict() for inv in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200


@invoices_bp.route('/<int:invoice_id>', methods=['GET'])
@jwt_required()
def get_invoice(invoice_id):
    """Get invoice details"""
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    
    invoice = Invoice.query.get_or_404(invoice_id)
    
    # Check access
    if claims.get('role') != 'admin' and invoice.user_id != user_id:
        return jsonify({'error': 'Không có quyền truy cập'}), 403
    
    return jsonify(invoice.to_dict()), 200


@invoices_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_invoice_stats():
    """Get invoice statistics"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    from sqlalchemy import func
    
    total_invoices = Invoice.query.count()
    total_revenue = db.session.query(func.sum(Invoice.amount)).filter_by(status='paid').scalar() or 0
    refunded = db.session.query(func.sum(Invoice.amount)).filter_by(status='refunded').scalar() or 0
    
    return jsonify({
        'total_invoices': total_invoices,
        'total_revenue': total_revenue,
        'refunded_amount': refunded
    }), 200


@invoices_bp.route('/revenue/by-course', methods=['GET'])
@jwt_required()
def get_revenue_by_course():
    """Get revenue statistics by course (Admin only)"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    from sqlalchemy import func
    
    # Revenue by course
    course_revenue = db.session.query(
        Invoice.course_id,
        Course.title.label('course_title'),
        Course.instructor_id,
        User.username.label('instructor_name'),
        func.count(Invoice.id).label('total_sales'),
        func.sum(Invoice.amount).label('total_revenue')
    ).join(
        Course, Invoice.course_id == Course.id
    ).join(
        User, Course.instructor_id == User.id
    ).filter(
        Invoice.status == 'paid'
    ).group_by(
        Invoice.course_id,
        Course.title,
        Course.instructor_id,
        User.username
    ).order_by(
        func.sum(Invoice.amount).desc()
    ).all()
    
    result = []
    for row in course_revenue:
        result.append({
            'course_id': row.course_id,
            'course_title': row.course_title,
            'instructor_id': row.instructor_id,
            'instructor_name': row.instructor_name,
            'total_sales': row.total_sales,
            'total_revenue': float(row.total_revenue) if row.total_revenue else 0
        })
    
    return jsonify(result), 200


@invoices_bp.route('/revenue/by-instructor', methods=['GET'])
@jwt_required()
def get_revenue_by_instructor():
    """Get revenue statistics by instructor (Admin only)"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    from sqlalchemy import func
    
    # Revenue by instructor
    instructor_revenue = db.session.query(
        Course.instructor_id,
        User.username.label('instructor_name'),
        User.email.label('instructor_email'),
        func.count(Invoice.id).label('total_sales'),
        func.sum(Invoice.amount).label('total_revenue'),
        func.count(func.distinct(Invoice.course_id)).label('courses_count')
    ).join(
        Course, Invoice.course_id == Course.id
    ).join(
        User, Course.instructor_id == User.id
    ).filter(
        Invoice.status == 'paid'
    ).group_by(
        Course.instructor_id,
        User.username,
        User.email
    ).order_by(
        func.sum(Invoice.amount).desc()
    ).all()
    
    result = []
    for row in instructor_revenue:
        result.append({
            'instructor_id': row.instructor_id,
            'instructor_name': row.instructor_name,
            'instructor_email': row.instructor_email,
            'total_sales': row.total_sales,
            'total_revenue': float(row.total_revenue) if row.total_revenue else 0,
            'courses_count': row.courses_count
        })
    
    return jsonify(result), 200


@invoices_bp.route('/revenue/detailed', methods=['GET'])
@jwt_required()
def get_detailed_revenue():
    """Get detailed revenue breakdown (Admin only)"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    from sqlalchemy import func
    from datetime import datetime, timedelta
    
    # Overall stats
    total_invoices = Invoice.query.filter_by(status='paid').count()
    total_revenue = db.session.query(func.sum(Invoice.amount)).filter_by(status='paid').scalar() or 0
    refunded_amount = db.session.query(func.sum(Invoice.amount)).filter_by(status='refunded').scalar() or 0
    
    # Revenue by course (detailed)
    course_stats = db.session.query(
        Invoice.course_id,
        Course.title.label('course_title'),
        Course.instructor_id,
        User.username.label('instructor_name'),
        func.count(Invoice.id).label('sales_count'),
        func.sum(Invoice.amount).label('revenue'),
        func.avg(Invoice.amount).label('avg_price')
    ).join(
        Course, Invoice.course_id == Course.id
    ).join(
        User, Course.instructor_id == User.id
    ).filter(
        Invoice.status == 'paid'
    ).group_by(
        Invoice.course_id,
        Course.title,
        Course.instructor_id,
        User.username
    ).order_by(
        func.sum(Invoice.amount).desc()
    ).all()
    
    courses_data = []
    for row in course_stats:
        courses_data.append({
            'course_id': row.course_id,
            'course_title': row.course_title,
            'instructor_id': row.instructor_id,
            'instructor_name': row.instructor_name,
            'sales_count': row.sales_count,
            'revenue': float(row.revenue) if row.revenue else 0,
            'avg_price': float(row.avg_price) if row.avg_price else 0
        })
    
    # Revenue by instructor
    instructor_stats = db.session.query(
        Course.instructor_id,
        User.username.label('instructor_name'),
        func.count(Invoice.id).label('total_sales'),
        func.sum(Invoice.amount).label('total_revenue'),
        func.count(func.distinct(Invoice.course_id)).label('courses_count')
    ).join(
        Course, Invoice.course_id == Course.id
    ).join(
        User, Course.instructor_id == User.id
    ).filter(
        Invoice.status == 'paid'
    ).group_by(
        Course.instructor_id,
        User.username
    ).order_by(
        func.sum(Invoice.amount).desc()
    ).all()
    
    instructors_data = []
    for row in instructor_stats:
        instructors_data.append({
            'instructor_id': row.instructor_id,
            'instructor_name': row.instructor_name,
            'total_sales': row.total_sales,
            'total_revenue': float(row.total_revenue) if row.total_revenue else 0,
            'courses_count': row.courses_count
        })
    
    return jsonify({
        'summary': {
            'total_invoices': total_invoices,
            'total_revenue': float(total_revenue),
            'refunded_amount': float(refunded_amount),
            'net_revenue': float(total_revenue - refunded_amount)
        },
        'by_course': courses_data,
        'by_instructor': instructors_data
    }), 200


@invoices_bp.route('/<int:invoice_id>/refund', methods=['POST'])
@jwt_required()
def refund_invoice(invoice_id):
    """Refund an invoice (Admin only)"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    invoice = Invoice.query.get_or_404(invoice_id)
    
    if invoice.status == 'refunded':
        return jsonify({'error': 'Hóa đơn đã được hoàn tiền'}), 400
    
    invoice.status = 'refunded'
    
    # Optionally remove enrollment
    from app.models.enrollment import Enrollment
    enrollment = Enrollment.query.filter_by(
        user_id=invoice.user_id,
        course_id=invoice.course_id
    ).first()
    
    if enrollment:
        db.session.delete(enrollment)
    
    db.session.commit()
    
    return jsonify({
        'message': 'Đã hoàn tiền thành công',
        'invoice': invoice.to_dict()
    }), 200
