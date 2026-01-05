from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func
from app.extensions import db
from app.models.course_rating import CourseRating
from app.models.enrollment import Enrollment
from app.models.course import Course

ratings_bp = Blueprint('ratings', __name__)


@ratings_bp.route('/course/<int:course_id>', methods=['GET'])
def get_course_ratings(course_id):
    """Get all ratings for a course"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    
    # Get pagination of ratings
    pagination = CourseRating.query.filter_by(course_id=course_id)\
        .order_by(CourseRating.created_at.desc())\
        .paginate(page=page, per_page=per_page, error_out=False)
    
    # Calculate average rating
    avg_result = db.session.query(
        func.avg(CourseRating.stars).label('avg_rating'),
        func.count(CourseRating.id).label('total_ratings')
    ).filter_by(course_id=course_id).first()
    
    avg_rating = round(float(avg_result.avg_rating or 0), 1)
    total_ratings = avg_result.total_ratings or 0
    
    # Get rating distribution
    distribution = {}
    for i in range(1, 6):
        count = CourseRating.query.filter_by(course_id=course_id, stars=i).count()
        distribution[i] = count
    
    return jsonify({
        'ratings': [r.to_dict() for r in pagination.items],
        'pagination': {
            'page': page,
            'per_page': per_page,
            'total': pagination.total,
            'pages': pagination.pages
        },
        'summary': {
            'average': avg_rating,
            'total': total_ratings,
            'distribution': distribution
        }
    }), 200


@ratings_bp.route('/course/<int:course_id>', methods=['POST'])
@jwt_required()
def create_or_update_rating(course_id):
    """Create or update a rating for a course"""
    user_id = int(get_jwt_identity())
    data = request.get_json()
    
    # Check if user is enrolled in the course
    enrollment = Enrollment.query.filter_by(user_id=user_id, course_id=course_id).first()
    if not enrollment:
        return jsonify({'error': 'Bạn phải đăng ký khóa học để đánh giá'}), 403
    
    stars = data.get('stars')
    if not stars or stars < 1 or stars > 5:
        return jsonify({'error': 'Số sao phải từ 1 đến 5'}), 400
    
    review_text = data.get('review_text', '').strip()
    
    # Check if user already rated this course
    existing = CourseRating.query.filter_by(course_id=course_id, user_id=user_id).first()
    
    if existing:
        # Update existing rating
        existing.stars = stars
        existing.review_text = review_text
        db.session.commit()
        return jsonify({
            'message': 'Đã cập nhật đánh giá',
            'rating': existing.to_dict()
        }), 200
    else:
        # Create new rating
        rating = CourseRating(
            course_id=course_id,
            user_id=user_id,
            stars=stars,
            review_text=review_text
        )
        db.session.add(rating)
        db.session.commit()
        return jsonify({
            'message': 'Đã gửi đánh giá',
            'rating': rating.to_dict()
        }), 201


@ratings_bp.route('/course/<int:course_id>/my-rating', methods=['GET'])
@jwt_required()
def get_my_rating(course_id):
    """Get current user's rating for a course"""
    user_id = int(get_jwt_identity())
    
    rating = CourseRating.query.filter_by(course_id=course_id, user_id=user_id).first()
    
    if rating:
        return jsonify(rating.to_dict()), 200
    else:
        return jsonify(None), 200


@ratings_bp.route('/<int:rating_id>', methods=['DELETE'])
@jwt_required()
def delete_rating(rating_id):
    """Delete own rating"""
    user_id = int(get_jwt_identity())
    
    rating = CourseRating.query.get_or_404(rating_id)
    
    if rating.user_id != user_id:
        return jsonify({'error': 'Không có quyền xóa đánh giá này'}), 403
    
    db.session.delete(rating)
    db.session.commit()
    
    return jsonify({'message': 'Đã xóa đánh giá'}), 200


@ratings_bp.route('/course/<int:course_id>/summary', methods=['GET'])
def get_rating_summary(course_id):
    """Get rating summary for a course"""
    avg_result = db.session.query(
        func.avg(CourseRating.stars).label('avg_rating'),
        func.count(CourseRating.id).label('total_ratings')
    ).filter_by(course_id=course_id).first()
    
    return jsonify({
        'average': round(float(avg_result.avg_rating or 0), 1),
        'total': avg_result.total_ratings or 0
    }), 200
