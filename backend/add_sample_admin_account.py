"""
Script to add a sample admin account
Run: python add_sample_admin_account.py
"""
from app import create_app
from app.extensions import db
from app.models.admin_account import AdminAccount
import os

app = create_app(os.getenv('FLASK_CONFIG', 'default'))

with app.app_context():
    # Check if account already exists
    existing = AdminAccount.query.first()
    if existing:
        print(f"Admin account already exists: {existing.bank_name} - {existing.account_number}")
    else:
        # Create sample account
        account = AdminAccount(
            bank_name='Vietcombank',
            account_number='1234567890',
            account_holder='NGUYEN VAN A',
            branch='Chi nhánh Hà Nội',
            qr_code_url=None,  # Add QR code URL if you have one
            is_active=True,
            notes='Vui lòng chuyển khoản với nội dung: KHOAHOC [Mã khóa học] - [Tên đăng nhập]'
        )
        db.session.add(account)
        db.session.commit()
        print("Sample admin account created successfully!")
        print(f"Bank: {account.bank_name}")
        print(f"Account: {account.account_number}")
        print(f"Holder: {account.account_holder}")


