from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models.favorite import Favorite
from app.models.course import Course

favorites_bp = Blueprint('favorites', __name__)


@favorites_bp.route('/', methods=['GET'])
@jwt_required()
def get_favorites():
    """Get user's favorite courses"""
    user_id = int(get_jwt_identity())
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    
    query = Favorite.query.filter_by(user_id=user_id).order_by(Favorite.created_at.desc())
    
    pagination = query.paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return jsonify({
        'favorites': [fav.to_dict() for fav in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200


@favorites_bp.route('/check/<int:course_id>', methods=['GET'])
@jwt_required()
def check_favorite(course_id):
    """Check if course is favorited by user"""
    user_id = int(get_jwt_identity())
    
    favorite = Favorite.query.filter_by(
        user_id=user_id,
        course_id=course_id
    ).first()
    
    return jsonify({
        'is_favorited': favorite is not None,
        'favorite_id': favorite.id if favorite else None
    }), 200


@favorites_bp.route('/<int:course_id>', methods=['POST'])
@jwt_required()
def add_favorite(course_id):
    """Add course to favorites"""
    user_id = int(get_jwt_identity())
    
    # Check if course exists
    course = Course.query.get_or_404(course_id)
    
    # Check if already favorited
    existing = Favorite.query.filter_by(
        user_id=user_id,
        course_id=course_id
    ).first()
    
    if existing:
        return jsonify({'message': 'Khóa học đã có trong danh sách yêu thích'}), 200
    
    # Create favorite
    favorite = Favorite(
        user_id=user_id,
        course_id=course_id
    )
    
    db.session.add(favorite)
    db.session.commit()
    
    return jsonify({
        'message': 'Đã thêm vào danh sách yêu thích',
        'favorite': favorite.to_dict()
    }), 201


@favorites_bp.route('/<int:course_id>', methods=['DELETE'])
@jwt_required()
def remove_favorite(course_id):
    """Remove course from favorites"""
    user_id = int(get_jwt_identity())
    
    favorite = Favorite.query.filter_by(
        user_id=user_id,
        course_id=course_id
    ).first_or_404()
    
    db.session.delete(favorite)
    db.session.commit()
    
    return jsonify({'message': 'Đã xóa khỏi danh sách yêu thích'}), 200


@favorites_bp.route('/toggle/<int:course_id>', methods=['POST'])
@jwt_required()
def toggle_favorite(course_id):
    """Toggle favorite status"""
    user_id = int(get_jwt_identity())
    
    favorite = Favorite.query.filter_by(
        user_id=user_id,
        course_id=course_id
    ).first()
    
    if favorite:
        # Remove
        db.session.delete(favorite)
        db.session.commit()
        return jsonify({
            'message': 'Đã xóa khỏi danh sách yêu thích',
            'is_favorited': False
        }), 200
    else:
        # Add
        course = Course.query.get_or_404(course_id)
        favorite = Favorite(
            user_id=user_id,
            course_id=course_id
        )
        db.session.add(favorite)
        db.session.commit()
        return jsonify({
            'message': 'Đã thêm vào danh sách yêu thích',
            'is_favorited': True,
            'favorite': favorite.to_dict()
        }), 201


