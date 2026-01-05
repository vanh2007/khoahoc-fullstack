import os
import uuid
from flask import Blueprint, request, jsonify, current_app, send_from_directory
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from werkzeug.utils import secure_filename
from app.extensions import db
from app.models.course import Course
from app.models.user import User

courses_bp = Blueprint('courses', __name__)

ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
ALLOWED_VIDEO_EXTENSIONS = {'mp4', 'webm', 'avi', 'mov'}

def allowed_file(filename, allowed_extensions):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed_extensions

def save_file(file, subfolder):
    """Save uploaded file and return its URL path"""
    if not file or file.filename == '':
        return None
    
    filename = secure_filename(file.filename)
    # Add unique prefix to avoid conflicts
    unique_filename = f"{uuid.uuid4().hex}_{filename}"
    
    upload_dir = os.path.join(current_app.config['UPLOAD_DIR'], subfolder)
    os.makedirs(upload_dir, exist_ok=True)
    
    filepath = os.path.join(upload_dir, unique_filename)
    file.save(filepath)
    
    return f"/api/courses/uploads/{subfolder}/{unique_filename}"

@courses_bp.route('/uploads/<path:filename>')
def serve_upload(filename):
    """Serve uploaded files"""
    from flask import send_from_directory
    upload_dir = current_app.config['UPLOAD_DIR']
    # Path in database: /api/courses/uploads/images/filename.jpg
    # Route receives: images/filename.jpg
    # File location: uploads/images/filename.jpg
    # So we serve directly from upload_dir with the filename as-is
    return send_from_directory(upload_dir, filename)

@courses_bp.route('/', methods=['GET'])
def get_courses():
    """Get all published courses (public) or all courses (admin/instructor)"""
    # Check if user is authenticated
    try:
        from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
        verify_jwt_in_request(optional=True)
        claims = get_jwt()
        user_id = get_jwt_identity()
        
        if claims and claims.get('role') == 'admin':
            # Admin sees all
            courses = Course.query.order_by(Course.created_at.desc()).all()
        elif claims and claims.get('role') == 'instructor':
            # Instructor only sees their own courses
            courses = Course.query.filter_by(instructor_id=int(user_id)).order_by(Course.created_at.desc()).all()
        else:
            # Public only sees published, approved and active courses
            courses = Course.query.filter_by(
                is_published=True,
                status='approved',
                is_active=True
            ).order_by(Course.created_at.desc()).all()
    except Exception as e:
        # Fallback to public
        print(f"Error checking auth in get_courses: {e}")
        courses = Course.query.filter_by(
            is_published=True,
            status='approved',
            is_active=True
        ).order_by(Course.created_at.desc()).all()
    
    return jsonify([course.to_dict() for course in courses]), 200

@courses_bp.route('/<int:id>', methods=['GET'])
def get_course(id):
    """Get single course details"""
    course = Course.query.get_or_404(id)
    
    # Check if user can view this course
    try:
        from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
        verify_jwt_in_request(optional=True)
        claims = get_jwt()
        user_id = get_jwt_identity()
        
        # Admin can see all courses
        if claims and claims.get('role') == 'admin':
            can_view = True
        # Instructor can see their own courses
        elif claims and claims.get('role') == 'instructor' and course.instructor_id == int(user_id):
            can_view = True
        # Public can only see published, approved and active courses
        elif course.is_published and course.status == 'approved' and course.is_active:
            can_view = True
        else:
            can_view = False
    except Exception:
        # Fallback: public can only see published, approved and active
        can_view = course.is_published and course.status == 'approved' and course.is_active
    
    if not can_view:
        return jsonify({'error': 'Khóa học không tồn tại hoặc không được phép xem'}), 404
    
    result = course.to_dict()
    
    # If include_content is requested, add sections with lessons and quizzes
    include_content = request.args.get('include_content', 'false').lower() == 'true'
    if include_content:
        from app.models.course_section import CourseSection
        sections = CourseSection.query.filter_by(course_id=id).order_by(CourseSection.sort_order.asc()).all()
        result['sections'] = [s.to_dict(include_quizzes=True) for s in sections]
        
        # Also include course-level quizzes (not tied to a section)
        from app.models.quiz import Quiz
        course_quizzes = Quiz.query.filter_by(course_id=id, section_id=None, is_published=True).order_by(Quiz.sort_order).all()
        result['quizzes'] = [q.to_dict() for q in course_quizzes]
    
    return jsonify(result), 200

@courses_bp.route('/', methods=['POST'])
@jwt_required()
def create_course():
    """Create new course - Admin/Instructor only"""
    user_id = get_jwt_identity()
    claims = get_jwt()
    
    if claims.get('role') not in ['admin', 'instructor']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    # Handle both JSON and form data
    if request.content_type and 'multipart/form-data' in request.content_type:
        data = request.form.to_dict()
        
        # Handle image upload
        image_url = None
        if 'image' in request.files:
            image = request.files['image']
            if image and allowed_file(image.filename, ALLOWED_IMAGE_EXTENSIONS):
                image_url = save_file(image, 'images')
        
        # Handle video upload
        video_url = None
        if 'video' in request.files:
            video = request.files['video']
            if video and allowed_file(video.filename, ALLOWED_VIDEO_EXTENSIONS):
                video_url = save_file(video, 'videos')
        
        # Use uploaded URLs or provided URLs
        data['image_url'] = image_url or data.get('image_url')
        data['video_url'] = video_url or data.get('video_url')
    else:
        data = request.get_json()
    
    # Determine initial status based on role
    if claims.get('role') == 'admin':
        # Admin creates are auto-approved
        initial_status = 'approved'
        initial_published = data.get('is_published', True)  # Default to published for admin
        initial_active = data.get('is_active', True)  # Default to active for admin
    else:
        # Instructor creates start as draft
        initial_status = 'draft'
        initial_published = False
        initial_active = True  # Default to active, can be changed later
    
    # Create course
    new_course = Course(
        title=data.get('title'),
        description=data.get('description'),
        content=data.get('content'),
        price=float(data.get('price', 0)),
        original_price=float(data.get('original_price', 0)),
        image_url=data.get('image_url'),
        video_url=data.get('video_url'),
        duration=data.get('duration'),
        level=data.get('level', 'Beginner'),
        category_id=int(data['category_id']) if data.get('category_id') else None,
        instructor_id=int(user_id),
        status=initial_status,
        is_published=initial_published,
        is_active=initial_active
    )
    
    db.session.add(new_course)
    db.session.commit()
    
    return jsonify(new_course.to_dict()), 201

@courses_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
def update_course(id):
    """Update course - Admin or course owner"""
    user_id = get_jwt_identity()
    claims = get_jwt()
    course = Course.query.get_or_404(id)
    
    # Check authorization
    if claims.get('role') != 'admin' and course.instructor_id != int(user_id):
        return jsonify({'error': 'Unauthorized'}), 403
    
    # Handle both JSON and form data
    if request.content_type and 'multipart/form-data' in request.content_type:
        data = request.form.to_dict()
        
        # Handle image upload
        if 'image' in request.files:
            image = request.files['image']
            if image and allowed_file(image.filename, ALLOWED_IMAGE_EXTENSIONS):
                data['image_url'] = save_file(image, 'images')
        
        # Handle video upload
        if 'video' in request.files:
            video = request.files['video']
            if video and allowed_file(video.filename, ALLOWED_VIDEO_EXTENSIONS):
                data['video_url'] = save_file(video, 'videos')
    else:
        data = request.get_json()
    
    # Update fields
    if data.get('title'):
        course.title = data['title']
    if data.get('description'):
        course.description = data['description']
    if data.get('content'):
        course.content = data['content']
    if 'price' in data:
        course.price = float(data['price'])
    if 'original_price' in data:
        course.original_price = float(data['original_price'])
    if 'image_url' in data:
        course.image_url = data['image_url']
    if 'video_url' in data:
        course.video_url = data['video_url']
    if data.get('duration'):
        course.duration = data['duration']
    if data.get('level'):
        course.level = data['level']
    if 'category_id' in data:
        course.category_id = int(data['category_id']) if data['category_id'] else None
    if 'is_active' in data:
        # Only admin can change is_active, or instructor can change their own courses
        if claims.get('role') == 'admin' or (claims.get('role') == 'instructor' and course.instructor_id == int(user_id)):
            course.is_active = data['is_active'] if isinstance(data['is_active'], bool) else str(data['is_active']).lower() == 'true'
    
    # Prevent instructors from publishing directly or approving
    if claims.get('role') != 'admin':
        # If course was rejected and instructor updates it, move back to draft
        if course.status == 'rejected':
            course.status = 'draft'
            course.reject_reason = None
            course.is_published = False  # Ensure unpublished when moving to draft
            
        # Instructors cannot change is_published or status to approved
        # Remove is_published from data if instructor tries to set it
        if 'is_published' in data:
            del data['is_published']
    elif claims.get('role') == 'admin':
        # Admin can update status/publish
        if 'is_published' in data:
            course.is_published = str(data.get('is_published')).lower() == 'true'
    if data.get('content'):
        course.content = data['content']
    if 'price' in data:
        course.price = float(data['price'])
    if 'original_price' in data:
        course.original_price = float(data['original_price'])
    if 'image_url' in data:
        course.image_url = data['image_url']
    if 'video_url' in data:
        course.video_url = data['video_url']
    if data.get('duration'):
        course.duration = data['duration']
    if data.get('level'):
        course.level = data['level']
    if 'category_id' in data:
        course.category_id = int(data['category_id']) if data['category_id'] else None
    if 'is_published' in data:
        course.is_published = data['is_published'] if isinstance(data['is_published'], bool) else data['is_published'].lower() == 'true'
    
    db.session.commit()
    return jsonify(course.to_dict()), 200

@courses_bp.route('/<int:id>', methods=['DELETE'])
@jwt_required()
def delete_course(id):
    """Delete course - Admin or course owner"""
    user_id = get_jwt_identity()
    claims = get_jwt()
    course = Course.query.get_or_404(id)
    
    if claims.get('role') != 'admin' and course.instructor_id != int(user_id):
        return jsonify({'error': 'Unauthorized'}), 403
    
    try:
        # Delete all related records first (no cascade delete defined)
        # Order matters: delete child records before parent records
        from app.models.enrollment import Enrollment
        from app.models.purchase_request import PurchaseRequest
        from app.models.course_section import CourseSection
        from app.models.course_lesson import CourseLesson
        from app.models.quiz import Quiz, Question, QuestionOption
        from app.models.lesson_progress import LessonProgress
        from app.models.course_rating import CourseRating
        from app.models.chat_thread import ChatThread
        from app.models.invoice import Invoice
        from app.models.quiz_attempt import QuizAttempt
        
        # 1. Delete lesson progress (references lessons and course)
        lesson_progresses = LessonProgress.query.filter_by(course_id=id).all()
        for lp in lesson_progresses:
            db.session.delete(lp)
        
        # Get all lessons for this course
        lessons = CourseLesson.query.filter_by(course_id=id).all()
        lesson_ids = [lesson.id for lesson in lessons] if lessons else []
        
        # Delete lesson progress by lesson_id
        if lesson_ids:
            lesson_progresses_by_lesson = LessonProgress.query.filter(LessonProgress.lesson_id.in_(lesson_ids)).all()
            for lp in lesson_progresses_by_lesson:
                db.session.delete(lp)
        
        # 2. Get all quizzes for this course
        quizzes = Quiz.query.filter_by(course_id=id).all()
        quiz_ids = [quiz.id for quiz in quizzes] if quizzes else []
        
        # Delete quiz attempts
        if quiz_ids:
            attempts = QuizAttempt.query.filter(QuizAttempt.quiz_id.in_(quiz_ids)).all()
            for attempt in attempts:
                db.session.delete(attempt)
        
        # Get all questions for these quizzes
        if quiz_ids:
            questions = Question.query.filter(Question.quiz_id.in_(quiz_ids)).all()
            question_ids = [q.id for q in questions] if questions else []
            
            # Delete question options
            if question_ids:
                options = QuestionOption.query.filter(QuestionOption.question_id.in_(question_ids)).all()
                for option in options:
                    db.session.delete(option)
            
            # Delete questions
            if question_ids:
                questions_to_delete = Question.query.filter(Question.id.in_(question_ids)).all()
                for q in questions_to_delete:
                    db.session.delete(q)
        
        # 3. Delete quizzes
        if quiz_ids:
            quizzes_to_delete = Quiz.query.filter(Quiz.id.in_(quiz_ids)).all()
            for quiz in quizzes_to_delete:
                db.session.delete(quiz)
        
        # 4. Delete lessons
        if lesson_ids:
            lessons_to_delete = CourseLesson.query.filter(CourseLesson.id.in_(lesson_ids)).all()
            for lesson in lessons_to_delete:
                db.session.delete(lesson)
        
        # 5. Get all sections for this course
        sections = CourseSection.query.filter_by(course_id=id).all()
        
        # Delete sections
        for section in sections:
            db.session.delete(section)
        
        # 6. Delete other related records
        enrollments = Enrollment.query.filter_by(course_id=id).all()
        for enrollment in enrollments:
            db.session.delete(enrollment)
        
        purchase_requests = PurchaseRequest.query.filter_by(course_id=id).all()
        for pr in purchase_requests:
            db.session.delete(pr)
        
        ratings = CourseRating.query.filter_by(course_id=id).all()
        for rating in ratings:
            db.session.delete(rating)
        
        chat_threads = ChatThread.query.filter_by(course_id=id).all()
        for thread in chat_threads:
            db.session.delete(thread)
        
        invoices = Invoice.query.filter_by(course_id=id).all()
        for invoice in invoices:
            db.session.delete(invoice)
        
        # 7. Finally delete the course
        db.session.delete(course)
        db.session.commit()
        
        return jsonify({'message': 'Course deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error deleting course {id}: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': f'Failed to delete course: {str(e)}'}), 500

@courses_bp.route('/<int:id>/submit', methods=['POST'])
@jwt_required()
def submit_for_review(id):
    """Instructor submits course for admin review (from draft or rejected status)"""
    user_id = get_jwt_identity()
    claims = get_jwt()
    course = Course.query.get_or_404(id)
    
    # Only course owner or admin can submit
    if claims.get('role') != 'admin' and course.instructor_id != int(user_id):
        return jsonify({'error': 'Unauthorized'}), 403
    
    # Can only submit from draft or rejected status
    if course.status == 'pending':
        return jsonify({'error': 'Khóa học đã được gửi duyệt'}), 400
    
    if course.status == 'approved':
        return jsonify({'error': 'Khóa học đã được duyệt rồi'}), 400
    
    # Change status to pending and clear reject reason
    course.status = 'pending'
    course.reject_reason = None
    course.is_published = False  # Ensure it's not published while pending
    db.session.commit()
    
    # Create notification for admin
    from app.models.notification import Notification
    from app.models.user import User
    admins = User.query.filter_by(role='admin').all()
    for admin in admins:
        notification = Notification(
            user_id=admin.id,
            title='Khóa học mới cần duyệt 📝',
            content=f'Khóa học "{course.title}" đang chờ được duyệt.',
            type='info',
            link=f'/admin/courses/review/{course.id}'
        )
        db.session.add(notification)
    
    db.session.commit()
    
    return jsonify({'message': 'Đã gửi khóa học để duyệt', 'course': course.to_dict()}), 200

@courses_bp.route('/<int:id>/approve', methods=['POST'])
@jwt_required()
def approve_course(id):
    """Admin approves a course"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Chỉ admin mới có quyền duyệt'}), 403
    
    course = Course.query.get_or_404(id)
    course.status = 'approved'
    course.is_published = True
    course.reject_reason = None
    
    # Create notification for instructor
    from app.models.notification import Notification
    notification = Notification(
        user_id=course.instructor_id,
        title='Khóa học được duyệt ✅',
        content=f'Khóa học "{course.title}" của bạn đã được duyệt và xuất bản.',
        type='success',
        link=f'/course/{course.id}'
    )
    db.session.add(notification)
    
    db.session.commit()
    
    return jsonify({'message': 'Khóa học đã được duyệt và xuất bản', 'course': course.to_dict()}), 200

@courses_bp.route('/<int:id>/reject', methods=['POST'])
@jwt_required()
def reject_course(id):
    """Admin rejects a course"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Chỉ admin mới có quyền từ chối'}), 403
    
    data = request.get_json()
    reason = data.get('reason', 'Không đạt yêu cầu')
    
    course = Course.query.get_or_404(id)
    course.status = 'rejected'
    course.is_published = False
    course.reject_reason = reason
    
    # Create notification for instructor
    from app.models.notification import Notification
    notification = Notification(
        user_id=course.instructor_id,
        title='Khóa học bị từ chối ❌',
        content=f'Khóa học "{course.title}" bị từ chối. Lý do: {reason}',
        type='error',
        link='/manage-courses'
    )
    db.session.add(notification)
    
    db.session.commit()
    
    return jsonify({'message': 'Đã từ chối khóa học', 'course': course.to_dict()}), 200

@courses_bp.route('/<int:id>/publish', methods=['POST'])
@jwt_required()
def publish_course(id):
    """Publish/unpublish course (Admin only for approved courses)"""
    claims = get_jwt()
    course = Course.query.get_or_404(id)
    
    # Only admin can publish
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Chỉ admin mới có quyền xuất bản'}), 403
    
    if course.status != 'approved':
        return jsonify({'error': 'Khóa học chưa được duyệt'}), 400
    
    course.is_published = not course.is_published
    db.session.commit()
    
    status = 'đã xuất bản' if course.is_published else 'đã ẩn'
    return jsonify({'message': f'Khóa học {status}', 'course': course.to_dict()}), 200

@courses_bp.route('/<int:id>/toggle-visibility', methods=['POST'])
@jwt_required()
def toggle_course_visibility(id):
    """Toggle course visibility (show/hide) - For instructor when course is approved"""
    user_id = get_jwt_identity()
    claims = get_jwt()
    course = Course.query.get_or_404(id)
    
    # Check authorization - instructor can only toggle their own courses, admin can toggle any
    if claims.get('role') == 'admin':
        # Admin can toggle any approved course
        if course.status != 'approved':
            return jsonify({'error': 'Khóa học chưa được duyệt'}), 400
    elif claims.get('role') == 'instructor':
        # Instructor can only toggle their own approved courses
        if course.instructor_id != int(user_id):
            return jsonify({'error': 'Bạn không có quyền thay đổi khóa học này'}), 403
        
        if course.status != 'approved':
            return jsonify({'error': 'Chỉ có thể hiển thị/ẩn khóa học đã được duyệt'}), 400
    else:
        return jsonify({'error': 'Không có quyền thực hiện'}), 403
    
    # Toggle visibility
    course.is_published = not course.is_published
    db.session.commit()
    
    status = 'hiển thị' if course.is_published else 'ẩn'
    return jsonify({
        'message': f'Khóa học đã được {status}',
        'course': course.to_dict()
    }), 200

@courses_bp.route('/<int:id>/toggle-active', methods=['POST'])
@jwt_required()
def toggle_course_active(id):
    """Toggle course active status - Controls if course appears on web"""
    user_id = get_jwt_identity()
    claims = get_jwt()
    course = Course.query.get_or_404(id)
    
    # Check authorization - instructor can only toggle their own courses, admin can toggle any
    if claims.get('role') == 'admin':
        # Admin can toggle any course
        pass
    elif claims.get('role') == 'instructor':
        # Instructor can only toggle their own courses
        if course.instructor_id != int(user_id):
            return jsonify({'error': 'Bạn không có quyền thay đổi khóa học này'}), 403
    else:
        return jsonify({'error': 'Không có quyền thực hiện'}), 403
    
    # Toggle active status
    course.is_active = not course.is_active
    db.session.commit()
    
    status = 'kích hoạt' if course.is_active else 'vô hiệu hóa'
    return jsonify({
        'message': f'Khóa học đã được {status}',
        'course': course.to_dict()
    }), 200

@courses_bp.route('/pending', methods=['GET'])
@jwt_required()
def get_pending_courses():
    """Get all pending courses for admin review"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    courses = Course.query.filter_by(status='pending').order_by(Course.updated_at.desc()).all()
    return jsonify([c.to_dict() for c in courses]), 200

