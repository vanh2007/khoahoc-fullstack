from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app.extensions import db
from app.models.user import User

users_bp = Blueprint('users', __name__)


@users_bp.route('/instructors', methods=['GET'])
def get_instructors():
    """Public endpoint: Get all instructors with their course count"""
    from app.models.course import Course
    from sqlalchemy import func
    
    # Get all instructors with course count
    instructors = User.query.filter_by(role='instructor').all()
    
    result = []
    for instructor in instructors:
        # Count approved and published courses
        course_count = Course.query.filter_by(
            instructor_id=instructor.id,
            status='approved',
            is_published=True
        ).count()
        
        result.append({
            'id': instructor.id,
            'username': instructor.username,
            'full_name': instructor.full_name,
            'avatar': instructor.avatar,
            'bio': instructor.bio,
            'course_count': course_count
        })
    
    return jsonify(result), 200


@users_bp.route('/instructors/<int:id>', methods=['GET'])
def get_instructor_profile(id):
    """Public endpoint: Get instructor profile with their courses"""
    from app.models.course import Course
    
    instructor = User.query.filter_by(id=id, role='instructor').first()
    if not instructor:
        return jsonify({'error': 'Instructor not found'}), 404
    
    # Get instructor's approved, published and active courses
    courses = Course.query.filter_by(
        instructor_id=instructor.id,
        status='approved',
        is_published=True,
        is_active=True
    ).all()
    
    return jsonify({
        'id': instructor.id,
        'username': instructor.username,
        'full_name': instructor.full_name,
        'avatar': instructor.avatar,
        'bio': instructor.bio,
        'courses': [c.to_dict() for c in courses]
    }), 200


@users_bp.route('/', methods=['GET'])
@jwt_required()
def get_users():
    user_id = get_jwt_identity()  # This is now a string (user id)
    claims = get_jwt()  # Get additional claims like role
    
    # Only admin can view all users
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
        
    users = User.query.all()
    return jsonify([user.to_dict() for user in users]), 200

@users_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify(user.to_dict()), 200

@users_bp.route('/', methods=['POST'])
@jwt_required()
def create_user():
    """Admin creates new user (can set any role)"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    
    if User.query.filter_by(username=data.get('username')).first():
        return jsonify({'error': 'Username already exists'}), 400
    if User.query.filter_by(email=data.get('email')).first():
        return jsonify({'error': 'Email already exists'}), 400
    
    user = User(
        username=data.get('username'),
        email=data.get('email'),
        role=data.get('role', 'student')  # Admin can set any role
    )
    user.set_password(data.get('password'))
    
    db.session.add(user)
    db.session.commit()
    
    return jsonify({'message': 'User created successfully', 'user': user.to_dict()}), 201

@users_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
def update_user(id):
    """Admin updates user"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    user = User.query.get_or_404(id)
    data = request.get_json()
    
    if data.get('username') and data['username'] != user.username:
        if User.query.filter_by(username=data['username']).first():
            return jsonify({'error': 'Username already exists'}), 400
        user.username = data['username']
        
    if data.get('email') and data['email'] != user.email:
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'error': 'Email already exists'}), 400
        user.email = data['email']
        
    if data.get('role'):
        user.role = data['role']
        
    if data.get('password'):
        user.set_password(data['password'])
    
    db.session.commit()
    return jsonify({'message': 'User updated successfully', 'user': user.to_dict()}), 200

@users_bp.route('/<int:id>', methods=['DELETE'])
@jwt_required()
def delete_user(id):
    """Admin deletes user"""
    user_id = get_jwt_identity()
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    # Prevent admin from deleting themselves
    if int(user_id) == id:
        return jsonify({'error': 'Cannot delete yourself'}), 400
    
    user = User.query.get_or_404(id)
    db.session.delete(user)
    db.session.commit()
    
    return jsonify({'message': 'User deleted successfully'}), 200
