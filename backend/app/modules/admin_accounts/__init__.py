from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt
from app.extensions import db
from app.models.admin_account import AdminAccount

admin_accounts_bp = Blueprint('admin_accounts', __name__)


@admin_accounts_bp.route('/', methods=['GET'])
def get_admin_accounts():
    """Get active admin account for payment (public endpoint)"""
    account = AdminAccount.query.filter_by(is_active=True).first()
    
    if not account:
        return jsonify({
            'bank_name': 'Vietcombank',
            'account_number': '1234567890',
            'account_holder': 'NGUYEN VAN A',
            'branch': 'Chi nhánh Hà Nội',
            'qr_code_url': None,
            'notes': 'Vui lòng chuyển khoản với nội dung: KHOAHOC [Mã khóa học] - [Tên đăng nhập]'
        }), 200
    
    return jsonify(account.to_dict()), 200


@admin_accounts_bp.route('/all', methods=['GET'])
@jwt_required()
def get_all_admin_accounts():
    """Get all admin accounts (Admin only)"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    accounts = AdminAccount.query.order_by(AdminAccount.created_at.desc()).all()
    return jsonify([acc.to_dict() for acc in accounts]), 200


@admin_accounts_bp.route('/', methods=['POST'])
@jwt_required()
def create_admin_account():
    """Create new admin account (Admin only)"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    data = request.get_json()
    
    account = AdminAccount(
        bank_name=data.get('bank_name'),
        account_number=data.get('account_number'),
        account_holder=data.get('account_holder'),
        branch=data.get('branch'),
        qr_code_url=data.get('qr_code_url'),
        notes=data.get('notes'),
        is_active=data.get('is_active', True)
    )
    
    db.session.add(account)
    db.session.commit()
    
    return jsonify({
        'message': 'Tạo tài khoản thành công',
        'account': account.to_dict()
    }), 201


@admin_accounts_bp.route('/<int:account_id>', methods=['PUT'])
@jwt_required()
def update_admin_account(account_id):
    """Update admin account (Admin only)"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    account = AdminAccount.query.get_or_404(account_id)
    data = request.get_json()
    
    account.bank_name = data.get('bank_name', account.bank_name)
    account.account_number = data.get('account_number', account.account_number)
    account.account_holder = data.get('account_holder', account.account_holder)
    account.branch = data.get('branch', account.branch)
    account.qr_code_url = data.get('qr_code_url', account.qr_code_url)
    account.notes = data.get('notes', account.notes)
    account.is_active = data.get('is_active', account.is_active)
    
    db.session.commit()
    
    return jsonify({
        'message': 'Cập nhật tài khoản thành công',
        'account': account.to_dict()
    }), 200


@admin_accounts_bp.route('/<int:account_id>', methods=['DELETE'])
@jwt_required()
def delete_admin_account(account_id):
    """Delete admin account (Admin only)"""
    claims = get_jwt()
    
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    account = AdminAccount.query.get_or_404(account_id)
    db.session.delete(account)
    db.session.commit()
    
    return jsonify({'message': 'Xóa tài khoản thành công'}), 200


