from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app.extensions import db
from app.models.course import Course
from app.models.enrollment import Enrollment
from app.models.user import User

enrollment_bp = Blueprint('enrollment', __name__)

@enrollment_bp.route('/my-courses', methods=['GET'])
@jwt_required()
def my_courses():
    user_id = int(get_jwt_identity())
    
    # Get all enrollments for this user
    enrollments = Enrollment.query.filter_by(user_id=user_id).all()
    
    # Return formatted list
    return jsonify([e.to_dict() for e in enrollments]), 200

@enrollment_bp.route('/enroll/<int:course_id>', methods=['POST'])
@jwt_required()
def enroll(course_id):
    user_id = int(get_jwt_identity())
    
    # Check if course exists
    course = Course.query.get_or_404(course_id)
    
    # Check if course is published, approved and active (for public enrollment)
    claims = get_jwt()
    if claims.get('role') not in ['admin', 'instructor']:
        # Public users can only enroll in published, approved and active courses
        if not course.is_published or course.status != 'approved' or not course.is_active:
            return jsonify({'error': 'Khóa học này hiện không khả dụng để đăng ký'}), 403
    
    # Check if already enrolled
    existing = Enrollment.query.filter_by(user_id=user_id, course_id=course_id).first()
    if existing:
        return jsonify({'message': 'Already enrolled'}), 400
        
    enrollment = Enrollment(user_id=user_id, course_id=course_id)
    db.session.add(enrollment)
    db.session.commit()
    
    return jsonify(enrollment.to_dict()), 201

@enrollment_bp.route('/course/<int:course_id>/students', methods=['GET'])
@jwt_required()
def get_course_students(course_id):
    """Get all students enrolled in a course (Instructor/Admin)"""
    from flask_jwt_extended import get_jwt
    from app.models.lesson_progress import LessonProgress
    from app.models.course_lesson import CourseLesson
    
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    
    course = Course.query.get_or_404(course_id)
    
    # Check permission: Admin or Course Owner
    if claims.get('role') != 'admin' and course.instructor_id != user_id:
        return jsonify({'error': 'Unauthorized'}), 403
        
    # Join Enrollment with User to get student details
    enrollments = db.session.query(Enrollment, User).join(User, Enrollment.user_id == User.id).filter(Enrollment.course_id == course_id).all()
    
    # Get total lessons for progress calculation
    total_lessons = CourseLesson.query.filter_by(course_id=course_id).count()
    
    students = []
    for enrollment, user in enrollments:
        # Calculate progress
        completed_lessons = LessonProgress.query.filter_by(
            user_id=user.id,
            course_id=course_id,
            is_completed=True
        ).count()
        
        progress = round((completed_lessons / total_lessons * 100) if total_lessons > 0 else 0, 1)
        
        students.append({
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'enrolled_at': enrollment.enrolled_at.isoformat() if enrollment.enrolled_at else None,
            'progress': progress
        })
        
    return jsonify(students), 200
