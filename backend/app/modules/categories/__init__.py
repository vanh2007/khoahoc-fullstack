from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt
from app.extensions import db
from app.models.category import Category

categories_bp = Blueprint('categories', __name__)

@categories_bp.route('/', methods=['GET'])
def get_categories():
    """Get all categories (public)"""
    categories = Category.query.filter_by(is_active=True).order_by(Category.sort_order.asc()).all()
    return jsonify([cat.to_dict() for cat in categories]), 200

@categories_bp.route('/all', methods=['GET'])
@jwt_required()
def get_all_categories():
    """Get all categories including inactive (Admin only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    categories = Category.query.order_by(Category.sort_order.asc()).all()
    return jsonify([cat.to_dict() for cat in categories]), 200

@categories_bp.route('/', methods=['POST'])
@jwt_required()
def create_category():
    """Create new category (Admin only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    name = data.get('name', '').strip()
    
    if not name:
        return jsonify({'error': 'Category name is required'}), 400
    
    # Generate slug from name
    slug = name.lower().replace(' ', '-').replace('đ', 'd')
    
    # Check if exists
    if Category.query.filter_by(name=name).first():
        return jsonify({'error': 'Category already exists'}), 400
    
    category = Category(
        name=name,
        slug=slug,
        description=data.get('description'),
        icon=data.get('icon'),
        color=data.get('color'),
        sort_order=data.get('sort_order', 0),
        is_active=True
    )
    db.session.add(category)
    db.session.commit()
    
    return jsonify({'message': 'Category created', 'category': category.to_dict()}), 201

@categories_bp.route('/<int:id>', methods=['GET'])
def get_category(id):
    """Get single category"""
    category = Category.query.get_or_404(id)
    return jsonify(category.to_dict()), 200

@categories_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
def update_category(id):
    """Update category (Admin only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    category = Category.query.get_or_404(id)
    data = request.get_json()
    
    if 'name' in data:
        category.name = data['name']
        category.slug = data['name'].lower().replace(' ', '-').replace('đ', 'd')
    if 'description' in data:
        category.description = data['description']
    if 'icon' in data:
        category.icon = data['icon']
    if 'color' in data:
        category.color = data['color']
    if 'sort_order' in data:
        category.sort_order = data['sort_order']
    if 'is_active' in data:
        category.is_active = data['is_active']
    
    db.session.commit()
    return jsonify({'message': 'Category updated', 'category': category.to_dict()}), 200

@categories_bp.route('/<int:id>', methods=['DELETE'])
@jwt_required()
def delete_category(id):
    """Delete category (Admin only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    category = Category.query.get_or_404(id)
    
    # Check if category has courses
    if category.courses:
        return jsonify({'error': f'Không thể xóa danh mục có {len(category.courses)} khóa học'}), 400
    
    db.session.delete(category)
    db.session.commit()
    
    return jsonify({'message': 'Category deleted'}), 200
