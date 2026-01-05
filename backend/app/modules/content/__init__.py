import os
import uuid
from flask import Blueprint, request, jsonify, current_app, send_from_directory
from flask_jwt_extended import jwt_required, get_jwt
from werkzeug.utils import secure_filename
from app.extensions import db
from app.models.course_section import CourseSection
from app.models.course_lesson import CourseLesson
from app.models.course import Course

content_bp = Blueprint('content', __name__)

ALLOWED_VIDEO_EXTENSIONS = {'mp4', 'webm', 'avi', 'mov', 'mkv'}

def allowed_file(filename, allowed_extensions):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed_extensions

# ===================== SECTIONS =====================

@content_bp.route('/courses/<int:course_id>/sections', methods=['GET'])
def get_sections(course_id):
    """Get all sections of a course with lessons"""
    from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity, get_jwt
    
    course = Course.query.get_or_404(course_id)
    
    # Check if user can view this course
    try:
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
        return jsonify({'error': 'Khóa học này hiện không khả dụng'}), 403
    
    sections = CourseSection.query.filter_by(course_id=course_id).order_by(CourseSection.sort_order.asc()).all()
    return jsonify([s.to_dict() for s in sections]), 200

@content_bp.route('/courses/<int:course_id>/sections', methods=['POST'])
@jwt_required()
def create_section(course_id):
    """Create new section (Admin/Instructor)"""
    claims = get_jwt()
    if claims.get('role') not in ['admin', 'instructor']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    course = Course.query.get_or_404(course_id)
    data = request.get_json()
    
    # Get max sort_order
    max_order = db.session.query(db.func.max(CourseSection.sort_order)).filter_by(course_id=course_id).scalar() or 0
    
    section = CourseSection(
        course_id=course_id,
        title=data.get('title', 'Chương mới'),
        sort_order=max_order + 1
    )
    db.session.add(section)
    db.session.commit()
    
    return jsonify({'message': 'Section created', 'section': section.to_dict()}), 201

@content_bp.route('/sections/<int:section_id>', methods=['PUT'])
@jwt_required()
def update_section(section_id):
    """Update section"""
    claims = get_jwt()
    if claims.get('role') not in ['admin', 'instructor']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    section = CourseSection.query.get_or_404(section_id)
    data = request.get_json()
    
    if 'title' in data:
        section.title = data['title']
    if 'sort_order' in data:
        section.sort_order = data['sort_order']
    
    db.session.commit()
    return jsonify({'message': 'Section updated', 'section': section.to_dict()}), 200

@content_bp.route('/sections/<int:section_id>', methods=['DELETE'])
@jwt_required()
def delete_section(section_id):
    """Delete section and all its lessons"""
    claims = get_jwt()
    if claims.get('role') not in ['admin', 'instructor']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    section = CourseSection.query.get_or_404(section_id)
    
    # Delete all lessons in section
    CourseLesson.query.filter_by(section_id=section_id).delete()
    
    db.session.delete(section)
    db.session.commit()
    
    return jsonify({'message': 'Section deleted'}), 200

# ===================== LESSONS =====================

@content_bp.route('/sections/<int:section_id>/lessons', methods=['POST'])
@jwt_required()
def create_lesson(section_id):
    """Create new lesson in section"""
    claims = get_jwt()
    if claims.get('role') not in ['admin', 'instructor']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    section = CourseSection.query.get_or_404(section_id)
    data = request.get_json()
    
    # Get max sort_order
    max_order = db.session.query(db.func.max(CourseLesson.sort_order)).filter_by(section_id=section_id).scalar() or 0
    
    lesson = CourseLesson(
        course_id=section.course_id,
        section_id=section_id,
        title=data.get('title', 'Bài học mới'),
        description=data.get('description'),
        sort_order=max_order + 1,
        is_preview=data.get('is_preview', False)
    )
    db.session.add(lesson)
    db.session.commit()
    
    return jsonify({'message': 'Lesson created', 'lesson': lesson.to_dict()}), 201

@content_bp.route('/lessons/<int:lesson_id>', methods=['GET'])
def get_lesson(lesson_id):
    """Get lesson detail"""
    from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity, get_jwt
    
    lesson = CourseLesson.query.get_or_404(lesson_id)
    course = Course.query.get_or_404(lesson.course_id)
    
    # Check if user can view this course
    try:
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
        return jsonify({'error': 'Khóa học này hiện không khả dụng'}), 403
    
    return jsonify(lesson.to_dict()), 200

@content_bp.route('/lessons/<int:lesson_id>', methods=['PUT'])
@jwt_required()
def update_lesson(lesson_id):
    """Update lesson"""
    claims = get_jwt()
    if claims.get('role') not in ['admin', 'instructor']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    lesson = CourseLesson.query.get_or_404(lesson_id)
    data = request.get_json()
    
    if 'title' in data:
        lesson.title = data['title']
    if 'description' in data:
        lesson.description = data['description']
    if 'sort_order' in data:
        lesson.sort_order = data['sort_order']
    if 'is_preview' in data:
        lesson.is_preview = data['is_preview']
    if 'section_id' in data:
        lesson.section_id = data['section_id']
    
    db.session.commit()
    return jsonify({'message': 'Lesson updated', 'lesson': lesson.to_dict()}), 200

@content_bp.route('/lessons/<int:lesson_id>', methods=['DELETE'])
@jwt_required()
def delete_lesson(lesson_id):
    """Delete lesson"""
    claims = get_jwt()
    if claims.get('role') not in ['admin', 'instructor']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    lesson = CourseLesson.query.get_or_404(lesson_id)
    
    # Delete video file if exists
    if lesson.video_path:
        video_full_path = os.path.join(current_app.config['UPLOAD_DIR'], 'videos', os.path.basename(lesson.video_path))
        if os.path.exists(video_full_path):
            os.remove(video_full_path)
    
    db.session.delete(lesson)
    db.session.commit()
    
    return jsonify({'message': 'Lesson deleted'}), 200

@content_bp.route('/lessons/<int:lesson_id>/video', methods=['POST'])
@jwt_required()
def upload_lesson_video(lesson_id):
    """Upload video for lesson"""
    claims = get_jwt()
    if claims.get('role') not in ['admin', 'instructor']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    lesson = CourseLesson.query.get_or_404(lesson_id)
    
    if 'video' not in request.files:
        return jsonify({'error': 'No video file'}), 400
    
    video = request.files['video']
    if video.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    if not allowed_file(video.filename, ALLOWED_VIDEO_EXTENSIONS):
        return jsonify({'error': 'Invalid video format'}), 400
    
    # Create upload dir
    upload_dir = os.path.join(current_app.config['UPLOAD_DIR'], 'videos')
    os.makedirs(upload_dir, exist_ok=True)
    
    # Delete old video if exists
    if lesson.video_path:
        old_path = os.path.join(upload_dir, os.path.basename(lesson.video_path))
        if os.path.exists(old_path):
            os.remove(old_path)
    
    # Save new video
    filename = secure_filename(video.filename)
    unique_filename = f"{uuid.uuid4().hex}_{filename}"
    filepath = os.path.join(upload_dir, unique_filename)
    video.save(filepath)
    
    # Update lesson
    lesson.video_path = f"/api/content/videos/{unique_filename}"
    lesson.video_mime_type = video.content_type
    lesson.video_size = os.path.getsize(filepath)
    
    db.session.commit()
    
    return jsonify({'message': 'Video uploaded', 'lesson': lesson.to_dict()}), 200

@content_bp.route('/videos/<path:filename>')
def serve_video(filename):
    """Serve video files"""
    upload_dir = os.path.join(current_app.config['UPLOAD_DIR'], 'videos')
    return send_from_directory(upload_dir, filename)

# ===================== REORDER =====================

@content_bp.route('/courses/<int:course_id>/sections/reorder', methods=['POST'])
@jwt_required()
def reorder_sections(course_id):
    """Reorder sections"""
    claims = get_jwt()
    if claims.get('role') not in ['admin', 'instructor']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    orders = data.get('orders', [])  # [{id: 1, sort_order: 0}, ...]
    
    for item in orders:
        section = CourseSection.query.get(item['id'])
        if section and section.course_id == course_id:
            section.sort_order = item['sort_order']
    
    db.session.commit()
    return jsonify({'message': 'Sections reordered'}), 200

@content_bp.route('/sections/<int:section_id>/lessons/reorder', methods=['POST'])
@jwt_required()
def reorder_lessons(section_id):
    """Reorder lessons in section"""
    claims = get_jwt()
    if claims.get('role') not in ['admin', 'instructor']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    orders = data.get('orders', [])
    
    for item in orders:
        lesson = CourseLesson.query.get(item['id'])
        if lesson and lesson.section_id == section_id:
            lesson.sort_order = item['sort_order']
    
    db.session.commit()
    return jsonify({'message': 'Lessons reordered'}), 200


# ===================== COMMENTS =====================

@content_bp.route('/lessons/<int:lesson_id>/comments', methods=['GET'])
def get_lesson_comments(lesson_id):
    """Get all comments for a lesson"""
    from app.models.lesson_comment import LessonComment
    
    lesson = CourseLesson.query.get_or_404(lesson_id)
    comments = LessonComment.query.filter_by(lesson_id=lesson_id, parent_id=None).order_by(LessonComment.created_at.desc()).all()
    
    return jsonify([c.to_dict() for c in comments]), 200


@content_bp.route('/lessons/<int:lesson_id>/comments', methods=['POST'])
@jwt_required()
def create_lesson_comment(lesson_id):
    """Create a comment on a lesson"""
    from flask_jwt_extended import get_jwt_identity
    from app.models.lesson_comment import LessonComment
    
    lesson = CourseLesson.query.get_or_404(lesson_id)
    data = request.get_json()
    
    content = data.get('content', '').strip()
    if not content:
        return jsonify({'error': 'Nội dung bình luận không được để trống'}), 400
    
    user_id = int(get_jwt_identity())
    
    comment = LessonComment(
        lesson_id=lesson_id,
        user_id=user_id,
        content=content,
        parent_id=data.get('parent_id')
    )
    db.session.add(comment)
    db.session.commit()
    
    return jsonify({'message': 'Bình luận đã được gửi', 'comment': comment.to_dict()}), 201


@content_bp.route('/comments/<int:comment_id>', methods=['DELETE'])
@jwt_required()
def delete_lesson_comment(comment_id):
    """Delete a comment (only by owner or admin)"""
    from flask_jwt_extended import get_jwt_identity
    from app.models.lesson_comment import LessonComment
    
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    
    comment = LessonComment.query.get_or_404(comment_id)
    
    if comment.user_id != user_id and claims.get('role') != 'admin':
        return jsonify({'error': 'Không có quyền xóa bình luận này'}), 403
    
    db.session.delete(comment)
    db.session.commit()
    
    return jsonify({'message': 'Đã xóa bình luận'}), 200
