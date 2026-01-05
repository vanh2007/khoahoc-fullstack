import os

class Config:
    # Hardcoded to bypass .env encoding issues
    SECRET_KEY = 'dev-secret-key-change-in-prod'
    JWT_SECRET_KEY = 'super-secret-jwt-key'
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Upload (local)
    UPLOAD_DIR = os.environ.get('UPLOAD_DIR') or os.path.join(os.getcwd(), 'uploads')
    MAX_CONTENT_LENGTH = int(os.environ.get('MAX_CONTENT_LENGTH') or 1024 * 1024 * 1024)  # 1GB

class DevelopmentConfig(Config):
    DEBUG = True
    # Using psycopg (v3) driver instead of psycopg2 to fix encoding issues
    SQLALCHEMY_DATABASE_URI = 'postgresql+psycopg://postgres:150703@localhost:5432/onlinecourse_db'

class ProductionConfig(Config):
    DEBUG = False
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL')

config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}
