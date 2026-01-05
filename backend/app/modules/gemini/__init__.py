from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt
from datetime import datetime
from app.extensions import db
from app.models.gemini_api_key import GeminiApiKey

gemini_bp = Blueprint('gemini', __name__)

@gemini_bp.route('/keys', methods=['GET'])
@jwt_required()
def get_keys():
    """Get all API keys (Admin only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    keys = GeminiApiKey.query.order_by(GeminiApiKey.created_at.desc()).all()
    return jsonify([key.to_dict() for key in keys]), 200

@gemini_bp.route('/keys', methods=['POST'])
@jwt_required()
def add_key():
    """Add new API key (Admin only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    key_value = data.get('key_value', '').strip()
    
    if not key_value:
        return jsonify({'error': 'API key is required'}), 400
    
    # Check if key already exists
    if GeminiApiKey.query.filter_by(key_value=key_value).first():
        return jsonify({'error': 'This API key already exists'}), 400
    
    key = GeminiApiKey(
        key_value=key_value,
        status='active'
    )
    db.session.add(key)
    db.session.commit()
    
    return jsonify({'message': 'API key added successfully', 'key': key.to_dict()}), 201

@gemini_bp.route('/keys/<int:id>', methods=['DELETE'])
@jwt_required()
def delete_key(id):
    """Delete API key (Admin only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    key = GeminiApiKey.query.get_or_404(id)
    db.session.delete(key)
    db.session.commit()
    
    return jsonify({'message': 'API key deleted'}), 200

@gemini_bp.route('/keys/<int:id>/toggle', methods=['POST'])
@jwt_required()
def toggle_key(id):
    """Enable/disable API key (Admin only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    key = GeminiApiKey.query.get_or_404(id)
    key.status = 'disabled' if key.status == 'active' else 'active'
    db.session.commit()
    
    return jsonify({'message': f'API key {key.status}', 'key': key.to_dict()}), 200

@gemini_bp.route('/keys/<int:id>/test', methods=['POST'])
@jwt_required()
def test_key(id):
    """Test API key (Admin only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    key = GeminiApiKey.query.get_or_404(id)
    
    try:
        from google import genai
        
        client = genai.Client(api_key=key.key_value)
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents="Hello"
        )
        
        key.last_checked_at = datetime.utcnow()
        key.status = 'active'
        key.last_error = None
        db.session.commit()
        return jsonify({'message': 'API key is valid', 'key': key.to_dict()}), 200
            
    except Exception as e:
        key.last_error = str(e)[:500]
        key.fail_count += 1
        key.status = 'invalid'
        db.session.commit()
        return jsonify({'error': f'Test failed: {str(e)[:200]}', 'key': key.to_dict()}), 200

def get_active_keys():
    """Get all active API keys ordered by usage (least used first)"""
    return GeminiApiKey.query.filter_by(status='active').order_by(GeminiApiKey.usage_count.asc()).all()

def try_generate_with_rotation(prompt, max_retries=3):
    """Try to generate content with automatic key rotation on failure"""
    from google import genai
    
    active_keys = get_active_keys()
    if not active_keys:
        return None, "No active API keys available"
    
    tried_keys = set()
    
    for attempt in range(min(max_retries, len(active_keys))):
        # Get the next key that hasn't been tried
        key = None
        for k in active_keys:
            if k.id not in tried_keys:
                key = k
                tried_keys.add(k.id)
                break
        
        if not key:
            break
            
        try:
            print(f"[Gemini] Trying key {key.id} (usage: {key.usage_count})")
            
            client = genai.Client(api_key=key.key_value)
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt
            )
            
            # Success! Update usage count
            key.usage_count += 1
            key.last_used_at = datetime.utcnow()
            key.last_error = None
            db.session.commit()
            
            return response.text, None
            
        except Exception as e:
            error_str = str(e)
            print(f"[Gemini] Key {key.id} failed: {error_str[:100]}")
            
            # Mark key as problematic
            key.fail_count += 1
            key.last_error = error_str[:500]
            
            # Check if it's a quota/rate limit error - mark as rate_limited
            if 'quota' in error_str.lower() or 'rate' in error_str.lower() or '429' in error_str:
                key.status = 'rate_limited'
                print(f"[Gemini] Key {key.id} marked as rate_limited")
            # Check if it's an invalid key error
            elif 'invalid' in error_str.lower() or 'api key' in error_str.lower():
                key.status = 'invalid'
                print(f"[Gemini] Key {key.id} marked as invalid")
            
            db.session.commit()
            
            # Continue to next key
            continue
    
    return None, "All keys failed"

@gemini_bp.route('/chat', methods=['POST'])
def chat_with_gemini():
    """Public chatbot endpoint with key rotation"""
    data = request.get_json()
    message = data.get('message', '')
    history = data.get('history', [])
    
    if not message:
        return jsonify({'error': 'Message is required'}), 400
    
    # Build conversation with system context
    system_prompt = """Bạn là trợ lý AI của EduOnline - nền tảng học trực tuyến. Nhiệm vụ của bạn:
1. Hỗ trợ học viên tìm khóa học phù hợp
2. Giải đáp thắc mắc về quy trình mua, thanh toán
3. Tư vấn lộ trình học tập
4. Trả lời ngắn gọn, thân thiện, bằng tiếng Việt
5. Nếu không biết, hướng dẫn liên hệ admin qua trang Liên hệ"""

    # Build full prompt with history
    full_prompt = system_prompt + "\n\n"
    for msg in history[-8:]:  # Last 8 messages
        role = "Người dùng" if msg.get('role') == 'user' else "Trợ lý"
        full_prompt += f"{role}: {msg.get('content', '')}\n"
    full_prompt += f"Người dùng: {message}\nTrợ lý:"
    
    # Try to generate with automatic key rotation
    reply, error = try_generate_with_rotation(full_prompt)
    
    if reply:
        return jsonify({'reply': reply}), 200
    else:
        if error == "No active API keys available":
            return jsonify({'error': 'Không có API key khả dụng. Vui lòng liên hệ admin.'}), 503
        else:
            return jsonify({'error': 'Chatbot đang bận, vui lòng thử lại sau.'}), 500
