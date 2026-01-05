from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt
from datetime import datetime, timedelta
from sqlalchemy import func, extract
from app.extensions import db
from app.models.user import User
from app.models.course import Course
from app.models.enrollment import Enrollment
from app.models.purchase_request import PurchaseRequest
from app.models.invoice import Invoice
from app.models.lesson_progress import LessonProgress
from app.models.quiz_attempt import QuizAttempt

statistics_bp = Blueprint('statistics', __name__)


def admin_required(f):
    """Decorator to require admin role"""
    from functools import wraps
    @wraps(f)
    def decorated(*args, **kwargs):
        claims = get_jwt()
        if claims.get('role') != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        return f(*args, **kwargs)
    return decorated


@statistics_bp.route('/overview', methods=['GET'])
@jwt_required()
@admin_required
def get_overview():
    """Get overall statistics"""
    
    # User stats
    total_users = User.query.count()
    students = User.query.filter_by(role='student').count()
    instructors = User.query.filter_by(role='instructor').count()
    admins = User.query.filter_by(role='admin').count()
    
    # Course stats
    total_courses = Course.query.count()
    published_courses = Course.query.filter_by(is_published=True, status='approved').count()
    pending_courses = Course.query.filter_by(status='pending').count()
    
    # Enrollment stats
    total_enrollments = Enrollment.query.count()
    
    # Revenue stats
    total_revenue = db.session.query(func.sum(Invoice.amount)).filter_by(status='paid').scalar() or 0
    
    # This month stats
    today = datetime.utcnow()
    first_day_of_month = today.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    new_users_this_month = User.query.filter(User.created_at >= first_day_of_month).count()
    new_enrollments_this_month = Enrollment.query.filter(Enrollment.enrolled_at >= first_day_of_month).count()
    revenue_this_month = db.session.query(func.sum(Invoice.amount)).filter(
        Invoice.status == 'paid',
        Invoice.created_at >= first_day_of_month
    ).scalar() or 0
    
    return jsonify({
        'users': {
            'total': total_users,
            'students': students,
            'instructors': instructors,
            'admins': admins,
            'new_this_month': new_users_this_month
        },
        'courses': {
            'total': total_courses,
            'published': published_courses,
            'pending': pending_courses
        },
        'enrollments': {
            'total': total_enrollments,
            'new_this_month': new_enrollments_this_month
        },
        'revenue': {
            'total': total_revenue,
            'this_month': revenue_this_month
        }
    }), 200


@statistics_bp.route('/revenue', methods=['GET'])
@jwt_required()
@admin_required
def get_revenue_stats():
    """Get revenue statistics over time"""
    
    # Get query params
    period = request.args.get('period', 'month')  # day, week, month, year
    months = request.args.get('months', 12, type=int)
    
    end_date = datetime.utcnow()
    
    if period == 'day':
        start_date = end_date - timedelta(days=30)
        # Group by day
        revenue_data = db.session.query(
            func.date(Invoice.created_at).label('date'),
            func.sum(Invoice.amount).label('revenue'),
            func.count(Invoice.id).label('count')
        ).filter(
            Invoice.status == 'paid',
            Invoice.created_at >= start_date
        ).group_by(func.date(Invoice.created_at)).all()
        
    else:  # month
        start_date = end_date - timedelta(days=months * 30)
        revenue_data = db.session.query(
            extract('year', Invoice.created_at).label('year'),
            extract('month', Invoice.created_at).label('month'),
            func.sum(Invoice.amount).label('revenue'),
            func.count(Invoice.id).label('count')
        ).filter(
            Invoice.status == 'paid',
            Invoice.created_at >= start_date
        ).group_by(
            extract('year', Invoice.created_at),
            extract('month', Invoice.created_at)
        ).all()
    
    result = []
    for row in revenue_data:
        if period == 'day':
            result.append({
                'date': row.date.isoformat() if row.date else None,
                'revenue': float(row.revenue or 0),
                'count': row.count
            })
        else:
            result.append({
                'year': int(row.year),
                'month': int(row.month),
                'label': f"{int(row.month)}/{int(row.year)}",
                'revenue': float(row.revenue or 0),
                'count': row.count
            })
    
    return jsonify(result), 200


@statistics_bp.route('/enrollments', methods=['GET'])
@jwt_required()
@admin_required
def get_enrollment_stats():
    """Get enrollment statistics over time"""
    
    months = request.args.get('months', 12, type=int)
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=months * 30)
    
    enrollment_data = db.session.query(
        extract('year', Enrollment.enrolled_at).label('year'),
        extract('month', Enrollment.enrolled_at).label('month'),
        func.count(Enrollment.id).label('count')
    ).filter(
        Enrollment.enrolled_at >= start_date
    ).group_by(
        extract('year', Enrollment.enrolled_at),
        extract('month', Enrollment.enrolled_at)
    ).all()
    
    result = []
    for row in enrollment_data:
        result.append({
            'year': int(row.year),
            'month': int(row.month),
            'label': f"{int(row.month)}/{int(row.year)}",
            'count': row.count
        })
    
    return jsonify(result), 200


@statistics_bp.route('/popular-courses', methods=['GET'])
@jwt_required()
@admin_required
def get_popular_courses():
    """Get most popular courses by enrollment"""
    
    limit = request.args.get('limit', 10, type=int)
    
    popular = db.session.query(
        Course.id,
        Course.title,
        Course.image_url,
        func.count(Enrollment.id).label('enrollment_count')
    ).join(Enrollment).group_by(Course.id).order_by(
        func.count(Enrollment.id).desc()
    ).limit(limit).all()
    
    result = []
    for row in popular:
        result.append({
            'id': row.id,
            'title': row.title,
            'image_url': row.image_url,
            'enrollment_count': row.enrollment_count
        })
    
    return jsonify(result), 200


@statistics_bp.route('/completion-rate', methods=['GET'])
@jwt_required()
@admin_required
def get_completion_rate():
    """Get course completion rates"""
    
    # Get all courses with enrollments
    courses = db.session.query(
        Course.id,
        Course.title,
        func.count(Enrollment.id).label('total_students')
    ).join(Enrollment).group_by(Course.id).all()
    
    result = []
    for course in courses:
        # Get lesson count for this course
        from app.models.course_lesson import CourseLesson
        total_lessons = CourseLesson.query.filter_by(course_id=course.id).count()
        
        if total_lessons == 0:
            completion_rate = 0
        else:
            # Get students who completed all lessons
            completed_students = 0
            
            enrollments = Enrollment.query.filter_by(course_id=course.id).all()
            for enrollment in enrollments:
                completed_lessons = LessonProgress.query.filter_by(
                    user_id=enrollment.user_id,
                    course_id=course.id,
                    is_completed=True
                ).count()
                
                if completed_lessons >= total_lessons:
                    completed_students += 1
            
            completion_rate = round((completed_students / course.total_students * 100) if course.total_students > 0 else 0, 1)
        
        result.append({
            'id': course.id,
            'title': course.title,
            'total_students': course.total_students,
            'completion_rate': completion_rate
        })
    
    # Sort by completion rate
    result.sort(key=lambda x: x['completion_rate'], reverse=True)
    
    return jsonify(result), 200


@statistics_bp.route('/user-growth', methods=['GET'])
@jwt_required()
@admin_required
def get_user_growth():
    """Get user registration stats over time"""
    
    months = request.args.get('months', 12, type=int)
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=months * 30)
    
    user_data = db.session.query(
        extract('year', User.created_at).label('year'),
        extract('month', User.created_at).label('month'),
        User.role,
        func.count(User.id).label('count')
    ).filter(
        User.created_at >= start_date
    ).group_by(
        extract('year', User.created_at),
        extract('month', User.created_at),
        User.role
    ).all()
    
    # Aggregate by month
    monthly_data = {}
    for row in user_data:
        key = f"{int(row.year)}-{int(row.month)}"
        if key not in monthly_data:
            monthly_data[key] = {
                'year': int(row.year),
                'month': int(row.month),
                'label': f"{int(row.month)}/{int(row.year)}",
                'total': 0,
                'students': 0,
                'instructors': 0
            }
        
        monthly_data[key]['total'] += row.count
        if row.role == 'student':
            monthly_data[key]['students'] = row.count
        elif row.role == 'instructor':
            monthly_data[key]['instructors'] = row.count
    
    result = list(monthly_data.values())
    result.sort(key=lambda x: (x['year'], x['month']))
    
    return jsonify(result), 200
