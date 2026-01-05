from flask import Flask
from .config import config
from .extensions import db, migrate, jwt, cors, socketio

import os

def create_app(config_name='default'):
    app = Flask(__name__)
    app.config.from_object(config[config_name])
    app.url_map.strict_slashes = False

    # Ensure local upload directory exists
    os.makedirs(app.config['UPLOAD_DIR'], exist_ok=True)

    # Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    # CORS configuration - only use cors.init_app to avoid duplicate headers
    cors.init_app(app, resources={
        r"/api/*": {
            "origins": ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
            "allow_headers": ["Content-Type", "Authorization", "X-Requested-With"],
            "supports_credentials": True,
            "expose_headers": ["Content-Range", "X-Content-Range"]
        }
    })

    # SocketIO (for real-time chat)
    # Use threading mode (eventlet not compatible with Python 3.13+)
    socketio.init_app(app, cors_allowed_origins='*', async_mode='threading')

    # Register Blueprints
    from .modules.auth import auth_bp
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    
    from .modules.courses import courses_bp
    app.register_blueprint(courses_bp, url_prefix='/api/courses')
    
    from .modules.enrollment import enrollment_bp
    app.register_blueprint(enrollment_bp, url_prefix='/api/enrollment')
    
    from .modules.users import users_bp
    app.register_blueprint(users_bp, url_prefix='/api/users')
    
    from .modules.purchases import purchases_bp
    app.register_blueprint(purchases_bp, url_prefix='/api/purchases')
    
    from .modules.chat import chat_bp
    app.register_blueprint(chat_bp, url_prefix='/api/chat')
    
    from .modules.gemini import gemini_bp
    app.register_blueprint(gemini_bp, url_prefix='/api/gemini')
    
    from .modules.contact import contact_bp
    app.register_blueprint(contact_bp, url_prefix='/api/contact')
    
    from .modules.categories import categories_bp
    app.register_blueprint(categories_bp, url_prefix='/api/categories')
    
    from .modules.content import content_bp
    app.register_blueprint(content_bp, url_prefix='/api/content')

    from .modules.notifications import notifications_bp
    app.register_blueprint(notifications_bp, url_prefix='/api/notifications')

    # New modules
    from .modules.profile import profile_bp
    app.register_blueprint(profile_bp, url_prefix='/api/profile')
    
    from .modules.progress import progress_bp
    app.register_blueprint(progress_bp, url_prefix='/api/progress')
    
    from .modules.quizzes import quizzes_bp
    app.register_blueprint(quizzes_bp, url_prefix='/api/quizzes')
    
    from .modules.statistics import statistics_bp
    app.register_blueprint(statistics_bp, url_prefix='/api/statistics')
    
    from .modules.invoices import invoices_bp
    app.register_blueprint(invoices_bp, url_prefix='/api/invoices')
    
    from .modules.ratings import ratings_bp
    app.register_blueprint(ratings_bp, url_prefix='/api/ratings')
    
    from .modules.search import search_bp
    app.register_blueprint(search_bp, url_prefix='/api/search')
    
    from .modules.admin_accounts import admin_accounts_bp
    app.register_blueprint(admin_accounts_bp, url_prefix='/api/admin-accounts')
    
    from .modules.favorites import favorites_bp
    app.register_blueprint(favorites_bp, url_prefix='/api/favorites')

    # Serve static uploads (avatars, images, videos)
    @app.route('/api/uploads/<path:filename>')
    def serve_upload(filename):
        """Serve uploaded files"""
        from flask import send_from_directory
        upload_dir = app.config['UPLOAD_DIR']
        # Path: /api/uploads/avatars/filename.jpg -> filename = avatars/filename.jpg
        # File location: uploads/avatars/filename.jpg
        response = send_from_directory(upload_dir, filename)
        # Add CORS headers for static files
        response.headers.add('Access-Control-Allow-Origin', '*')
        response.headers.add('Access-Control-Allow-Methods', 'GET')
        return response

    @app.route('/health')
    def health():
        return {'status': 'ok', 'message': 'Online Learning System API is running'}

    return app

