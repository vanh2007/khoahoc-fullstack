from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from flask_socketio import SocketIO

db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
cors = CORS()
socketio = SocketIO()

# JWT Error Handlers for debugging
@jwt.invalid_token_loader
def invalid_token_callback(error_string):
    print(f"[JWT] Invalid token: {error_string}")
    return {'error': 'Invalid token', 'message': error_string}, 401

@jwt.expired_token_loader
def expired_token_callback(jwt_header, jwt_payload):
    print(f"[JWT] Expired token: {jwt_payload}")
    return {'error': 'Token has expired'}, 401

@jwt.unauthorized_loader
def missing_token_callback(error_string):
    print(f"[JWT] Missing token: {error_string}")
    return {'error': 'Authorization required', 'message': error_string}, 401

@jwt.token_verification_failed_loader
def token_verification_failed_callback(jwt_header, jwt_payload):
    print(f"[JWT] Token verification failed: {jwt_payload}")
    return {'error': 'Token verification failed'}, 401
