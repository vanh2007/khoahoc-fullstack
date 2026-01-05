from flask import Blueprint, request, jsonify
from sqlalchemy import or_
from app.extensions import db
from app.models.course import Course
from app.models.user import User

search_bp = Blueprint('search', __name__)


@search_bp.route('/', methods=['GET'])
def global_search():
    """Global search across courses and instructors"""
    query = request.args.get('q', '').strip()
    search_type = request.args.get('type', 'all')  # all, courses, instructors
    limit = request.args.get('limit', 10, type=int)
    
    if not query or len(query) < 2:
        return jsonify({'courses': [], 'instructors': [], 'total': 0}), 200
    
    results = {'courses': [], 'instructors': [], 'total': 0}
    search_term = f'%{query}%'
    
    # Search courses
    if search_type in ['all', 'courses']:
        courses = Course.query.filter(
            Course.is_published == True,
            Course.status == 'approved',
            Course.is_active == True,
            or_(
                Course.title.ilike(search_term),
                Course.description.ilike(search_term),
                Course.content.ilike(search_term)
            )
        ).limit(limit).all()
        
        results['courses'] = [{
            'id': c.id,
            'title': c.title,
            'description': c.description[:100] + '...' if c.description and len(c.description) > 100 else c.description,
            'image_url': c.image_url,
            'price': c.price,
            'instructor': c.instructor.username if c.instructor else None,
            'level': c.level,
            'category': c.category.name if c.category else None
        } for c in courses]
    
    # Search instructors
    if search_type in ['all', 'instructors']:
        instructors = User.query.filter(
            User.role == 'instructor',
            or_(
                User.username.ilike(search_term),
                User.full_name.ilike(search_term),
                User.bio.ilike(search_term)
            )
        ).limit(limit).all()
        
        results['instructors'] = [{
            'id': u.id,
            'username': u.username,
            'full_name': u.full_name,
            'avatar': u.avatar,
            'bio': u.bio[:100] + '...' if u.bio and len(u.bio) > 100 else u.bio
        } for u in instructors]
    
    results['total'] = len(results['courses']) + len(results['instructors'])
    
    return jsonify(results), 200


@search_bp.route('/courses', methods=['GET'])
def search_courses():
    """Advanced course search with filters"""
    query = request.args.get('q', '').strip()
    category_id = request.args.get('category_id', type=int)
    level = request.args.get('level')
    min_price = request.args.get('min_price', type=float)
    max_price = request.args.get('max_price', type=float)
    sort_by = request.args.get('sort', 'newest')  # newest, price_low, price_high, popular
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 12, type=int)
    
    # Base query
    base_query = Course.query.filter(
        Course.is_published == True,
        Course.status == 'approved',
        Course.is_active == True
    )
    
    # Apply text search
    if query:
        search_term = f'%{query}%'
        base_query = base_query.filter(
            or_(
                Course.title.ilike(search_term),
                Course.description.ilike(search_term)
            )
        )
    
    # Apply filters
    if category_id:
        base_query = base_query.filter(Course.category_id == category_id)
    
    if level:
        base_query = base_query.filter(Course.level == level)
    
    if min_price is not None:
        base_query = base_query.filter(Course.price >= min_price)
    
    if max_price is not None:
        base_query = base_query.filter(Course.price <= max_price)
    
    # Apply sorting
    if sort_by == 'price_low':
        base_query = base_query.order_by(Course.price.asc())
    elif sort_by == 'price_high':
        base_query = base_query.order_by(Course.price.desc())
    elif sort_by == 'popular':
        base_query = base_query.order_by(Course.created_at.desc())  # Could use enrollment count
    else:  # newest
        base_query = base_query.order_by(Course.created_at.desc())
    
    # Paginate
    pagination = base_query.paginate(page=page, per_page=per_page, error_out=False)
    
    return jsonify({
        'courses': [c.to_dict() for c in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200
