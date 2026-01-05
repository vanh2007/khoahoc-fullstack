from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
import os
import uuid
from app.extensions import db
from app.models.user import User

profile_bp = Blueprint('profile', __name__)

ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_IMAGE_EXTENSIONS


@profile_bp.route('/', methods=['GET'])
@jwt_required()
def get_profile():
    """Get current user's profile"""
    user_id = get_jwt_identity()
    user = User.query.get_or_404(int(user_id))
    return jsonify(user.to_dict()), 200


@profile_bp.route('/', methods=['PUT'])
@jwt_required()
def update_profile():
    """Update current user's profile information"""
    user_id = get_jwt_identity()
    user = User.query.get_or_404(int(user_id))
    data = request.get_json()
    
    # Update allowed fields
    if 'full_name' in data:
        user.full_name = data['full_name']
    if 'phone' in data:
        user.phone = data['phone']
    if 'bio' in data:
        user.bio = data['bio']
    
    # Email update with uniqueness check
    if 'email' in data and data['email'] != user.email:
        existing = User.query.filter_by(email=data['email']).first()
        if existing:
            return jsonify({'error': 'Email đã được sử dụng'}), 400
        user.email = data['email']
    
    db.session.commit()
    return jsonify({'message': 'Cập nhật thông tin thành công', 'user': user.to_dict()}), 200


@profile_bp.route('/password', methods=['PUT'])
@jwt_required()
def change_password():
    """Change user's password"""
    user_id = get_jwt_identity()
    user = User.query.get_or_404(int(user_id))
    data = request.get_json()
    
    current_password = data.get('current_password')
    new_password = data.get('new_password')
    
    if not current_password or not new_password:
        return jsonify({'error': 'Vui lòng nhập đầy đủ thông tin'}), 400
    
    if len(new_password) < 6:
        return jsonify({'error': 'Mật khẩu mới phải có ít nhất 6 ký tự'}), 400
    
    if not user.check_password(current_password):
        return jsonify({'error': 'Mật khẩu hiện tại không đúng'}), 400
    
    user.set_password(new_password)
    db.session.commit()
    
    return jsonify({'message': 'Đổi mật khẩu thành công'}), 200


@profile_bp.route('/avatar', methods=['POST'])
@jwt_required()
def upload_avatar():
    """Upload user avatar"""
    user_id = get_jwt_identity()
    user = User.query.get_or_404(int(user_id))
    
    if 'avatar' not in request.files:
        return jsonify({'error': 'Không có file được upload'}), 400
    
    file = request.files['avatar']
    
    if file.filename == '':
        return jsonify({'error': 'Không có file được chọn'}), 400
    
    if not allowed_file(file.filename):
        return jsonify({'error': 'Định dạng file không được hỗ trợ'}), 400
    
    # Generate unique filename
    ext = file.filename.rsplit('.', 1)[1].lower()
    filename = f"avatar_{user_id}_{uuid.uuid4().hex[:8]}.{ext}"
    
    # Ensure avatars directory exists
    upload_dir = os.path.join(current_app.config['UPLOAD_DIR'], 'avatars')
    os.makedirs(upload_dir, exist_ok=True)
    
    # Delete old avatar if exists
    if user.avatar:
        # Handle both /uploads/ and /api/uploads/ paths
        avatar_path = user.avatar.lstrip('/api').lstrip('/uploads/')
        old_path = os.path.join(current_app.config['UPLOAD_DIR'], avatar_path)
        if os.path.exists(old_path):
            os.remove(old_path)
    
    # Save new avatar
    filepath = os.path.join(upload_dir, filename)
    file.save(filepath)
    
    # Update user - use /api/uploads path to match static file serving
    user.avatar = f"/api/uploads/avatars/{filename}"
    db.session.commit()
    
    return jsonify({
        'message': 'Upload avatar thành công',
        'avatar': user.avatar,
        'user': user.to_dict()
    }), 200


@profile_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_user_stats():
    """Get user statistics"""
    from app.models import Enrollment, LessonProgress, QuizAttempt, Course
    
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    
    stats = {
        'enrolled_courses': 0,
        'completed_courses': 0,
        'lessons_completed': 0,
        'quizzes_taken': 0,
        'average_quiz_score': 0,
    }
    
    if user.role == 'student':
        # Student stats
        stats['enrolled_courses'] = Enrollment.query.filter_by(user_id=user_id).count()
        stats['lessons_completed'] = LessonProgress.query.filter_by(user_id=user_id, is_completed=True).count()
        
        quiz_attempts = QuizAttempt.query.filter_by(user_id=user_id).all()
        stats['quizzes_taken'] = len(quiz_attempts)
        if quiz_attempts:
            stats['average_quiz_score'] = round(sum(a.percentage or 0 for a in quiz_attempts) / len(quiz_attempts), 1)
            
    elif user.role == 'instructor':
        # Instructor stats
        from app.models.invoice import Invoice
        from app.models.course_rating import CourseRating
        from sqlalchemy import func
        
        instructor_courses = Course.query.filter_by(instructor_id=user_id).all()
        course_ids = [c.id for c in instructor_courses]
        
        stats['created_courses'] = len(instructor_courses)
        stats['published_courses'] = sum(1 for c in instructor_courses if c.is_published)
        stats['pending_courses'] = sum(1 for c in instructor_courses if c.status == 'pending')
        stats['total_students'] = Enrollment.query.filter(Enrollment.course_id.in_(course_ids)).count() if course_ids else 0
        
        # Calculate revenue
        if course_ids:
            total_revenue = db.session.query(func.sum(Invoice.amount)).filter(
                Invoice.course_id.in_(course_ids),
                Invoice.status == 'paid'
            ).scalar() or 0
            stats['total_revenue'] = float(total_revenue)
            
            # Average rating
            avg_rating = db.session.query(func.avg(CourseRating.stars)).filter(
                CourseRating.course_id.in_(course_ids)
            ).scalar()
            stats['average_rating'] = round(avg_rating, 1) if avg_rating else 0
            
            # Total reviews
            stats['total_reviews'] = CourseRating.query.filter(CourseRating.course_id.in_(course_ids)).count()
        else:
            stats['total_revenue'] = 0
            stats['average_rating'] = 0
            stats['total_reviews'] = 0
        
    return jsonify(stats), 200


@profile_bp.route('/learning-progress', methods=['GET'])
@jwt_required()
def get_learning_progress():
    """Get learning progress over time for students"""
    from app.models import LessonProgress, QuizAttempt
    from sqlalchemy import func, extract
    from datetime import datetime, timedelta
    
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    
    if user.role != 'student':
        return jsonify({'error': 'Chỉ dành cho học viên'}), 403
    
    months = request.args.get('months', 6, type=int)
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=months * 30)
    
    # Get lessons completed over time
    lesson_data = db.session.query(
        extract('year', LessonProgress.completed_at).label('year'),
        extract('month', LessonProgress.completed_at).label('month'),
        extract('day', LessonProgress.completed_at).label('day'),
        func.count(LessonProgress.id).label('count')
    ).filter(
        LessonProgress.user_id == user_id,
        LessonProgress.is_completed == True,
        LessonProgress.completed_at.isnot(None),
        LessonProgress.completed_at >= start_date
    ).group_by(
        extract('year', LessonProgress.completed_at),
        extract('month', LessonProgress.completed_at),
        extract('day', LessonProgress.completed_at)
    ).all()
    
    # Get quiz scores over time
    quiz_data = db.session.query(
        extract('year', QuizAttempt.submitted_at).label('year'),
        extract('month', QuizAttempt.submitted_at).label('month'),
        extract('day', QuizAttempt.submitted_at).label('day'),
        func.avg(QuizAttempt.percentage).label('avg_score'),
        func.count(QuizAttempt.id).label('count')
    ).filter(
        QuizAttempt.user_id == user_id,
        QuizAttempt.submitted_at.isnot(None),
        QuizAttempt.submitted_at >= start_date
    ).group_by(
        extract('year', QuizAttempt.submitted_at),
        extract('month', QuizAttempt.submitted_at),
        extract('day', QuizAttempt.submitted_at)
    ).all()
    
    # Aggregate by day
    daily_lessons = {}
    for row in lesson_data:
        key = f"{int(row.year)}-{int(row.month)}-{int(row.day)}"
        daily_lessons[key] = {
            'date': key,
            'label': f"{int(row.day)}/{int(row.month)}/{int(row.year)}",
            'lessons_completed': row.count
        }
    
    daily_quizzes = {}
    for row in quiz_data:
        key = f"{int(row.year)}-{int(row.month)}-{int(row.day)}"
        daily_quizzes[key] = {
            'date': key,
            'label': f"{int(row.day)}/{int(row.month)}/{int(row.year)}",
            'avg_score': round(float(row.avg_score or 0), 1),
            'quizzes_taken': row.count
        }
    
    # Combine all dates
    all_dates = set(list(daily_lessons.keys()) + list(daily_quizzes.keys()))
    result = []
    
    for date_key in sorted(all_dates):
        entry = {
            'date': date_key,
            'label': daily_lessons.get(date_key, {}).get('label') or daily_quizzes.get(date_key, {}).get('label'),
            'lessons_completed': daily_lessons.get(date_key, {}).get('lessons_completed', 0),
            'avg_quiz_score': daily_quizzes.get(date_key, {}).get('avg_score', 0),
            'quizzes_taken': daily_quizzes.get(date_key, {}).get('quizzes_taken', 0)
        }
        result.append(entry)
    
    return jsonify(result), 200


@profile_bp.route('/course-progress', methods=['GET'])
@jwt_required()
def get_course_progress_summary():
    """Get progress summary by course for students"""
    from app.models import Enrollment, LessonProgress, Course
    
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    
    if user.role != 'student':
        return jsonify({'error': 'Chỉ dành cho học viên'}), 403
    
    enrollments = Enrollment.query.filter_by(user_id=user_id).all()
    result = []
    
    for enrollment in enrollments:
        course = enrollment.course
        
        # Get total lessons
        from app.models.course_lesson import CourseLesson
        total_lessons = CourseLesson.query.filter_by(course_id=course.id).count()
        
        # Get completed lessons
        completed_lessons = LessonProgress.query.filter_by(
            user_id=user_id,
            course_id=course.id,
            is_completed=True
        ).count()
        
        progress_percent = round((completed_lessons / total_lessons * 100) if total_lessons > 0 else 0, 1)
        
        result.append({
            'course_id': course.id,
            'course_title': course.title,
            'total_lessons': total_lessons,
            'completed_lessons': completed_lessons,
            'progress_percent': progress_percent
        })
    
    # Sort by progress percent descending
    result.sort(key=lambda x: x['progress_percent'], reverse=True)
    
    return jsonify(result), 200