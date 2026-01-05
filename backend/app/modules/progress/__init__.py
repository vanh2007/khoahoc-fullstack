from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from datetime import datetime
from app.extensions import db
from app.models.lesson_progress import LessonProgress
from app.models.course_lesson import CourseLesson
from app.models.enrollment import Enrollment
from app.models.course import Course

progress_bp = Blueprint('progress', __name__)


@progress_bp.route('/course/<int:course_id>', methods=['GET'])
@jwt_required()
def get_course_progress(course_id):
    """Get user's progress for a specific course"""
    from flask_jwt_extended import get_jwt
    from app.models.course import Course
    
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    
    # Check if course exists
    course = Course.query.get_or_404(course_id)
    
    # Check if course is published and active (unless admin/instructor)
    if claims.get('role') not in ['admin', 'instructor']:
        if not course.is_published or course.status != 'approved' or not course.is_active:
            return jsonify({'error': 'Khóa học này hiện không khả dụng'}), 403
    
    # Check enrollment
    enrollment = Enrollment.query.filter_by(user_id=user_id, course_id=course_id).first()
    if not enrollment:
        return jsonify({'error': 'Bạn chưa đăng ký khóa học này'}), 403
    
    # Get all lessons for this course
    lessons = CourseLesson.query.filter_by(course_id=course_id).all()
    total_lessons = len(lessons)
    
    # Get progress records
    progress_records = LessonProgress.query.filter_by(
        user_id=user_id,
        course_id=course_id
    ).all()
    
    completed_lessons = sum(1 for p in progress_records if p.is_completed)
    
    # Create progress map
    progress_map = {p.lesson_id: p.to_dict() for p in progress_records}
    
    # Get quiz completion status
    from app.models.quiz import Quiz
    from app.models.quiz_attempt import QuizAttempt
    
    # Get all quizzes for this course
    quizzes = Quiz.query.filter_by(course_id=course_id, is_published=True).all()
    quiz_completion_map = {}
    
    for quiz in quizzes:
        # Check if user has passed this quiz
        passed_attempt = QuizAttempt.query.filter_by(
            user_id=user_id,
            quiz_id=quiz.id,
            passed=True
        ).filter(QuizAttempt.submitted_at.isnot(None)).first()
        
        quiz_completion_map[quiz.id] = {
            'quiz_id': quiz.id,
            'lesson_id': quiz.lesson_id,
            'section_id': quiz.section_id,
            'is_completed': passed_attempt is not None,
            'passed': passed_attempt.passed if passed_attempt else False,
            'score': passed_attempt.percentage if passed_attempt else None,
        }
    
    # Calculate overall progress
    overall_progress = round((completed_lessons / total_lessons * 100) if total_lessons > 0 else 0, 1)
    
    return jsonify({
        'course_id': course_id,
        'total_lessons': total_lessons,
        'completed_lessons': completed_lessons,
        'overall_progress': overall_progress,
        'lesson_progress': progress_map,
        'quiz_completion': quiz_completion_map,
        'enrolled_at': enrollment.enrolled_at.isoformat() if enrollment.enrolled_at else None,
    }), 200


@progress_bp.route('/lesson/<int:lesson_id>', methods=['POST'])
@jwt_required()
def update_lesson_progress(lesson_id):
    """Update progress for a specific lesson"""
    from flask_jwt_extended import get_jwt
    from app.models.course import Course
    
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    data = request.get_json()
    
    lesson = CourseLesson.query.get_or_404(lesson_id)
    
    # Check if course is published and active (unless admin/instructor)
    course = Course.query.get_or_404(lesson.course_id)
    if claims.get('role') not in ['admin', 'instructor']:
        if not course.is_published or course.status != 'approved' or not course.is_active:
            return jsonify({'error': 'Khóa học này hiện không khả dụng'}), 403
    
    # Check enrollment
    enrollment = Enrollment.query.filter_by(user_id=user_id, course_id=lesson.course_id).first()
    if not enrollment:
        return jsonify({'error': 'Bạn chưa đăng ký khóa học này'}), 403
    
    # Get or create progress record
    progress = LessonProgress.query.filter_by(
        user_id=user_id,
        lesson_id=lesson_id
    ).first()
    
    if not progress:
        progress = LessonProgress(
            user_id=user_id,
            lesson_id=lesson_id,
            course_id=lesson.course_id
        )
        db.session.add(progress)
    
    # Update progress
    if 'watched_seconds' in data:
        progress.watched_seconds = max(progress.watched_seconds, data['watched_seconds'])
    if 'total_duration' in data:
        progress.total_duration = data['total_duration']
    
    progress.last_accessed = datetime.utcnow()
    
    db.session.commit()
    
    return jsonify(progress.to_dict()), 200


@progress_bp.route('/lesson/<int:lesson_id>/complete', methods=['POST'])
@jwt_required()
def mark_lesson_complete(lesson_id):
    """Mark a lesson as completed"""
    from flask_jwt_extended import get_jwt
    from app.models.course import Course
    
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    
    lesson = CourseLesson.query.get_or_404(lesson_id)
    
    # Check if course is published and active (unless admin/instructor)
    course = Course.query.get_or_404(lesson.course_id)
    if claims.get('role') not in ['admin', 'instructor']:
        if not course.is_published or course.status != 'approved' or not course.is_active:
            return jsonify({'error': 'Khóa học này hiện không khả dụng'}), 403
    
    # Check enrollment
    enrollment = Enrollment.query.filter_by(user_id=user_id, course_id=lesson.course_id).first()
    if not enrollment:
        return jsonify({'error': 'Bạn chưa đăng ký khóa học này'}), 403
    
    # Get or create progress record
    progress = LessonProgress.query.filter_by(
        user_id=user_id,
        lesson_id=lesson_id
    ).first()
    
    if not progress:
        progress = LessonProgress(
            user_id=user_id,
            lesson_id=lesson_id,
            course_id=lesson.course_id
        )
        db.session.add(progress)
    
    progress.is_completed = True
    progress.completed_at = datetime.utcnow()
    progress.last_accessed = datetime.utcnow()
    
    db.session.commit()
    
    return jsonify({
        'message': 'Đã hoàn thành bài học',
        'progress': progress.to_dict()
    }), 200


@progress_bp.route('/lesson/<int:lesson_id>/uncomplete', methods=['POST'])
@jwt_required()
def unmark_lesson_complete(lesson_id):
    """Unmark a lesson as completed"""
    user_id = int(get_jwt_identity())
    
    progress = LessonProgress.query.filter_by(
        user_id=user_id,
        lesson_id=lesson_id
    ).first()
    
    if progress:
        progress.is_completed = False
        progress.completed_at = None
        db.session.commit()
    
    return jsonify({'message': 'Đã bỏ đánh dấu hoàn thành'}), 200


@progress_bp.route('/my-learning', methods=['GET'])
@jwt_required()
def get_my_learning_summary():
    """Get summary of all enrolled courses with progress"""
    from flask_jwt_extended import get_jwt
    
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    
    enrollments = Enrollment.query.filter_by(user_id=user_id).all()
    
    result = []
    for enrollment in enrollments:
        course = enrollment.course
        
        # Filter out unpublished or inactive courses for students (admin/instructor can see all)
        if claims.get('role') not in ['admin', 'instructor']:
            if not course.is_published or course.status != 'approved' or not course.is_active:
                continue  # Skip unpublished or inactive courses for students
        
        # Get lesson count
        total_lessons = len(course.lessons) if hasattr(course, 'lessons') else 0
        
        # Get completed lessons
        completed = LessonProgress.query.filter_by(
            user_id=user_id,
            course_id=course.id,
            is_completed=True
        ).count()
        
        # Get last accessed
        last_progress = LessonProgress.query.filter_by(
            user_id=user_id,
            course_id=course.id
        ).order_by(LessonProgress.last_accessed.desc()).first()
        
        result.append({
            'course': {
                'id': course.id,
                'title': course.title,
                'image_url': course.image_url,
                'instructor': course.instructor.username if course.instructor else None,
            },
            'enrolled_at': enrollment.enrolled_at.isoformat(),
            'total_lessons': total_lessons,
            'completed_lessons': completed,
            'progress_percent': round((completed / total_lessons * 100) if total_lessons > 0 else 0, 1),
            'last_accessed': last_progress.last_accessed.isoformat() if last_progress else None,
        })
    
    return jsonify(result), 200
