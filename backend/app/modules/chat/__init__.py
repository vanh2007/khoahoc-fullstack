from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt, verify_jwt_in_request
from flask_socketio import emit, join_room, leave_room, disconnect, ConnectionRefusedError
from app.extensions import db, socketio
from app.models.chat_thread import ChatThread
from app.models.chat_message import ChatMessage
from app.models.user import User
import jwt as pyjwt

chat_bp = Blueprint('chat', __name__)

# REST API endpoints

@chat_bp.route('/threads', methods=['GET'])
@jwt_required()
def get_threads():
    """Get user's chat threads"""
    user_id = get_jwt_identity()
    claims = get_jwt()
    
    if claims.get('role') == 'admin':
        # Admin sees all threads
        threads = ChatThread.query.order_by(ChatThread.updated_at.desc()).all()
    elif claims.get('role') == 'instructor':
        # Instructor sees threads from their courses
        from app.models.course import Course
        instructor_courses = Course.query.filter_by(instructor_id=int(user_id)).all()
        course_ids = [c.id for c in instructor_courses]
        threads = ChatThread.query.filter(
            ChatThread.course_id.in_(course_ids)
        ).order_by(ChatThread.updated_at.desc()).all()
    else:
        # Student sees their own threads
        threads = ChatThread.query.filter_by(student_id=int(user_id)).order_by(ChatThread.updated_at.desc()).all()
    
    result = []
    for thread in threads:
        thread_dict = thread.to_dict()
        thread_dict['student_username'] = thread.student.username if thread.student else None
        thread_dict['staff_username'] = thread.staff.username if thread.staff else None
        thread_dict['last_message'] = thread.messages[-1].content if thread.messages else None
        
        # Calculate real unread count - messages not sent by current user and not read
        unread_count = ChatMessage.query.filter(
            ChatMessage.thread_id == thread.id,
            ChatMessage.sender_id != int(user_id),
            ChatMessage.is_read == False
        ).count()
        thread_dict['unread_count'] = unread_count
        
        thread_dict['course_title'] = thread.course.title if thread.course else None
        result.append(thread_dict)
    
    return jsonify(result), 200

@chat_bp.route('/threads', methods=['POST'])
@jwt_required()
def create_thread():
    """Create new chat thread"""
    user_id = get_jwt_identity()
    data = request.get_json()
    
    # Check if thread already exists
    existing = ChatThread.query.filter_by(
        student_id=int(user_id),
        course_id=data.get('course_id')
    ).first()
    
    if existing:
        return jsonify(existing.to_dict()), 200
    
    thread = ChatThread(
        student_id=int(user_id),
        course_id=data.get('course_id')
    )
    db.session.add(thread)
    db.session.commit()
    
    return jsonify(thread.to_dict()), 201

@chat_bp.route('/threads/<int:thread_id>/messages', methods=['GET'])
@jwt_required()
def get_messages(thread_id):
    """Get messages in a thread"""
    user_id = get_jwt_identity()
    claims = get_jwt()
    
    thread = ChatThread.query.get_or_404(thread_id)
    
    # Check access - allow if admin, student owner, staff, or course instructor
    is_instructor = False
    if thread.course_id:
        from app.models.course import Course
        course = Course.query.get(thread.course_id)
        is_instructor = course and course.instructor_id == int(user_id)
    
    if claims.get('role') != 'admin' and thread.student_id != int(user_id) and thread.staff_id != int(user_id) and not is_instructor:
        return jsonify({'error': 'Unauthorized'}), 403
    
    # Mark all messages from other users as read
    ChatMessage.query.filter(
        ChatMessage.thread_id == thread_id,
        ChatMessage.sender_id != int(user_id),
        ChatMessage.is_read == False
    ).update({'is_read': True})
    db.session.commit()
    
    messages = ChatMessage.query.filter_by(thread_id=thread_id).order_by(ChatMessage.created_at.asc()).all()
    return jsonify([msg.to_dict() for msg in messages]), 200

@chat_bp.route('/threads/<int:thread_id>/messages', methods=['POST'])
@jwt_required()
def send_message(thread_id):
    """Send a message in a thread"""
    user_id = get_jwt_identity()
    claims = get_jwt()
    
    # Handle both JSON and form data (for image upload)
    if request.content_type and 'multipart/form-data' in request.content_type:
        data = request.form.to_dict()
        image_file = request.files.get('image')
        image_url = None
        
        if image_file:
            # Use the same save_file function from courses module
            import os
            import uuid
            from werkzeug.utils import secure_filename
            from flask import current_app
            
            filename = secure_filename(image_file.filename)
            unique_filename = f"{uuid.uuid4().hex}_{filename}"
            
            upload_dir = os.path.join(current_app.config['UPLOAD_DIR'], 'chat_images')
            os.makedirs(upload_dir, exist_ok=True)
            
            filepath = os.path.join(upload_dir, unique_filename)
            image_file.save(filepath)
            
            image_url = f"/api/courses/uploads/chat_images/{unique_filename}"
    else:
        data = request.get_json()
        image_url = data.get('image_url')
    
    thread = ChatThread.query.get_or_404(thread_id)
    
    # Check access - allow if admin, student owner, staff, or course instructor
    is_instructor = False
    if thread.course_id:
        from app.models.course import Course
        course = Course.query.get(thread.course_id)
        is_instructor = course and course.instructor_id == int(user_id)
    
    if claims.get('role') != 'admin' and thread.student_id != int(user_id) and thread.staff_id != int(user_id) and not is_instructor:
        return jsonify({'error': 'Unauthorized'}), 403
    
    message = ChatMessage(
        thread_id=thread_id,
        sender_id=int(user_id),
        content=data.get('content', ''),
        image_url=image_url
    )
    
    # Assign staff if admin/instructor responds for the first time
    if (claims.get('role') == 'admin' or is_instructor) and not thread.staff_id:
        thread.staff_id = int(user_id)
    
    db.session.add(message)
    db.session.commit()
    
    # Emit socket event to all users in the thread room
    message_dict = message.to_dict()
    socketio.emit('new_message', message_dict, room=f'thread_{thread_id}')
    
    return jsonify(message_dict), 201


@chat_bp.route('/threads/<int:thread_id>/mark-read', methods=['POST'])
@jwt_required()
def mark_thread_read(thread_id):
    """Mark all messages in a thread as read"""
    user_id = get_jwt_identity()
    
    # Mark all messages from other users as read
    updated = ChatMessage.query.filter(
        ChatMessage.thread_id == thread_id,
        ChatMessage.sender_id != int(user_id),
        ChatMessage.is_read == False
    ).update({'is_read': True})
    db.session.commit()
    
    return jsonify({'marked_read': updated}), 200


@chat_bp.route('/unread-count', methods=['GET'])
@jwt_required()
def get_unread_count():
    """Get total unread message count for current user"""
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    
    # Get threads the user can access
    if claims.get('role') == 'admin':
        thread_ids = [t.id for t in ChatThread.query.all()]
    elif claims.get('role') == 'instructor':
        from app.models.course import Course
        instructor_courses = Course.query.filter_by(instructor_id=user_id).all()
        course_ids = [c.id for c in instructor_courses]
        thread_ids = [t.id for t in ChatThread.query.filter(ChatThread.course_id.in_(course_ids)).all()]
    else:
        thread_ids = [t.id for t in ChatThread.query.filter_by(student_id=user_id).all()]
    
    # Count unread messages in those threads (not sent by current user)
    total_unread = ChatMessage.query.filter(
        ChatMessage.thread_id.in_(thread_ids),
        ChatMessage.sender_id != user_id,
        ChatMessage.is_read == False
    ).count()
    
    return jsonify({'unread_count': total_unread}), 200

# Socket.IO authentication and event handlers
# Store user_id mapping for each socket session (thread-safe)
socket_users = {}  # {sid: user_id}

def get_user_from_socket():
    """Get user_id from socket session"""
    from flask import request as flask_request
    sid = flask_request.sid
    return socket_users.get(sid)

@socketio.on('connect')
def handle_connect(auth):
    """Handle socket connection with authentication"""
    from flask import current_app, request as flask_request
    
    try:
        # Get token from auth parameter (sent by client)
        token = None
        if auth:
            token = auth.get('token')
        
        if not token:
            print("Socket connection: No token provided (will require auth on join)")
            return True  # Allow connection, check auth on join_thread
        
        # Remove 'Bearer ' prefix if present
        if isinstance(token, str) and token.startswith('Bearer '):
            token = token[7:]
        
        # Decode JWT token
        try:
            decoded = pyjwt.decode(
                token,
                current_app.config['JWT_SECRET_KEY'],
                algorithms=['HS256']
            )
            user_id = decoded.get('sub')  # JWT identity is stored in 'sub'
            
            if user_id:
                # Store user_id mapping for this socket session
                sid = flask_request.sid
                socket_users[sid] = int(user_id)
                print(f"Socket connected: user_id={user_id}, sid={sid}")
                return True
            else:
                print("Socket connection: No user_id in token (will require auth on join)")
                return True  # Allow connection, check auth on join_thread
        except pyjwt.ExpiredSignatureError:
            print("Socket connection: Token expired (will require auth on join)")
            return True  # Allow connection, check auth on join_thread
        except pyjwt.InvalidTokenError as e:
            print(f"Socket connection: Invalid token - {e} (will require auth on join)")
            return True  # Allow connection, check auth on join_thread
    except Exception as e:
        print(f"Socket connection error: {e}")
        import traceback
        traceback.print_exc()
        # Allow connection, will check auth on join_thread
        return True

@socketio.on('disconnect')
def handle_disconnect():
    """Handle socket disconnection"""
    from flask import request as flask_request
    sid = flask_request.sid
    user_id = socket_users.pop(sid, None)
    print(f"Socket disconnected: user_id={user_id}, sid={sid}")

@socketio.on('join_thread')
def handle_join_thread(data):
    """Join a chat thread room"""
    from flask import request as flask_request, current_app
    
    try:
        user_id = get_user_from_socket()
        
        # If user_id not found, try to authenticate from auth data
        if not user_id:
            auth = data.get('auth') or {}
            token = auth.get('token')
            if token:
                try:
                    if isinstance(token, str) and token.startswith('Bearer '):
                        token = token[7:]
                    decoded = pyjwt.decode(
                        token,
                        current_app.config['JWT_SECRET_KEY'],
                        algorithms=['HS256']
                    )
                    user_id = decoded.get('sub')
                    if user_id:
                        sid = flask_request.sid
                        socket_users[sid] = int(user_id)
                except Exception as e:
                    print(f"Auth error in join_thread: {e}")
        
        if not user_id:
            emit('error', {'message': 'Unauthorized - Please reconnect with valid token'})
            return
        
        thread_id = data.get('thread_id')
        if not thread_id:
            emit('error', {'message': 'Thread ID required'})
            return
        
        # Verify user has access to this thread
        thread = ChatThread.query.get(thread_id)
        if not thread:
            emit('error', {'message': 'Thread not found'})
            return
        
        # Check access - allow if admin, student owner, staff, or course instructor
        is_instructor = False
        if thread.course_id:
            from app.models.course import Course
            course = Course.query.get(thread.course_id)
            is_instructor = course and course.instructor_id == user_id
        
        # For simplicity, we'll allow access if user is student, staff, or instructor
        # In a production system, you'd want to check JWT claims for admin role
        has_access = (
            thread.student_id == user_id or 
            thread.staff_id == user_id or 
            is_instructor
        )
        
        if not has_access:
            emit('error', {'message': 'Access denied'})
            return
        
        join_room(f'thread_{thread_id}')
        emit('joined', {'thread_id': thread_id})
        print(f"User {user_id} joined thread {thread_id}")
    except Exception as e:
        print(f"Error joining thread: {e}")
        emit('error', {'message': 'Failed to join thread'})

@socketio.on('leave_thread')
def handle_leave_thread(data):
    """Leave a chat thread room"""
    thread_id = data.get('thread_id')
    if thread_id:
        leave_room(f'thread_{thread_id}')
        user_id = get_user_from_socket()
        print(f"User {user_id} left thread {thread_id}")

@socketio.on('typing')
def handle_typing(data):
    """Handle typing indicator"""
    user_id = get_user_from_socket()
    if not user_id:
        return
    
    thread_id = data.get('thread_id')
    username = data.get('username')
    if thread_id and username:
        emit('user_typing', {'username': username}, room=f'thread_{thread_id}', include_self=False)
