from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from datetime import datetime
from app.extensions import db
from app.models.quiz import Quiz, Question, QuestionOption
from app.models.quiz_attempt import QuizAttempt
from app.models.enrollment import Enrollment
from app.models.course import Course

quizzes_bp = Blueprint('quizzes', __name__)


# ============ Quiz CRUD (Instructor/Admin) ============

@quizzes_bp.route('/', methods=['GET'])
@jwt_required()
def get_quizzes():
    """Get quizzes for a course"""
    course_id = request.args.get('course_id', type=int)
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    
    query = Quiz.query
    
    if course_id:
        query = query.filter_by(course_id=course_id)
    
    # If student, only show published quizzes for enrolled courses
    if claims.get('role') == 'student':
        enrolled_course_ids = [e.course_id for e in Enrollment.query.filter_by(user_id=user_id).all()]
        query = query.filter(Quiz.course_id.in_(enrolled_course_ids), Quiz.is_published == True)
    elif claims.get('role') == 'instructor':
        # Instructor sees their own course quizzes
        instructor_course_ids = [c.id for c in Course.query.filter_by(instructor_id=user_id).all()]
        query = query.filter(Quiz.course_id.in_(instructor_course_ids))
    
    quizzes = query.all()
    return jsonify([q.to_dict() for q in quizzes]), 200


@quizzes_bp.route('/<int:quiz_id>', methods=['GET'])
@jwt_required()
def get_quiz(quiz_id):
    """Get quiz details"""
    quiz = Quiz.query.get_or_404(quiz_id)
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    
    # Check if course is published and active (unless admin/instructor)
    if claims.get('role') not in ['admin', 'instructor']:
        if not quiz.course.is_published or quiz.course.status != 'approved' or not quiz.course.is_active:
            return jsonify({'error': 'Khóa học này hiện không khả dụng'}), 403
    
    # Check access
    if claims.get('role') == 'student':
        enrollment = Enrollment.query.filter_by(user_id=user_id, course_id=quiz.course_id).first()
        if not enrollment or not quiz.is_published:
            return jsonify({'error': 'Không có quyền truy cập'}), 403
    
    include_questions = request.args.get('include_questions', 'false').lower() == 'true'
    return jsonify(quiz.to_dict(include_questions=include_questions)), 200


@quizzes_bp.route('/', methods=['POST'])
@jwt_required()
def create_quiz():
    """Create a new quiz"""
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    
    if claims.get('role') not in ['admin', 'instructor']:
        return jsonify({'error': 'Không có quyền'}), 403
    
    data = request.get_json()
    
    # Check course ownership for instructor
    course = Course.query.get_or_404(data.get('course_id'))
    if claims.get('role') == 'instructor' and course.instructor_id != user_id:
        return jsonify({'error': 'Không có quyền với khóa học này'}), 403
    
    quiz = Quiz(
        course_id=data.get('course_id'),
        section_id=data.get('section_id'),
        lesson_id=data.get('lesson_id'),
        title=data.get('title'),
        description=data.get('description'),
        time_limit=data.get('time_limit'),
        passing_score=data.get('passing_score', 60),
        max_attempts=data.get('max_attempts', 0),
    )
    
    db.session.add(quiz)
    db.session.commit()
    
    return jsonify(quiz.to_dict()), 201


@quizzes_bp.route('/<int:quiz_id>', methods=['PUT'])
@jwt_required()
def update_quiz(quiz_id):
    """Update quiz"""
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    
    quiz = Quiz.query.get_or_404(quiz_id)
    
    # Check permission
    if claims.get('role') == 'instructor':
        if quiz.course.instructor_id != user_id:
            return jsonify({'error': 'Không có quyền'}), 403
    elif claims.get('role') != 'admin':
        return jsonify({'error': 'Không có quyền'}), 403
    
    data = request.get_json()
    
    if 'title' in data:
        quiz.title = data['title']
    if 'description' in data:
        quiz.description = data['description']
    if 'time_limit' in data:
        quiz.time_limit = data['time_limit']
    if 'passing_score' in data:
        quiz.passing_score = data['passing_score']
    if 'max_attempts' in data:
        quiz.max_attempts = data['max_attempts']
    if 'is_published' in data:
        quiz.is_published = data['is_published']
    
    db.session.commit()
    return jsonify(quiz.to_dict()), 200


@quizzes_bp.route('/<int:quiz_id>', methods=['DELETE'])
@jwt_required()
def delete_quiz(quiz_id):
    """Delete quiz"""
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    
    quiz = Quiz.query.get_or_404(quiz_id)
    
    # Check permission
    if claims.get('role') == 'instructor':
        if quiz.course.instructor_id != user_id:
            return jsonify({'error': 'Không có quyền'}), 403
    elif claims.get('role') != 'admin':
        return jsonify({'error': 'Không có quyền'}), 403
    
    # Delete all questions and options first
    for question in quiz.questions:
        QuestionOption.query.filter_by(question_id=question.id).delete()
    Question.query.filter_by(quiz_id=quiz_id).delete()
    
    db.session.delete(quiz)
    db.session.commit()
    
    return jsonify({'message': 'Đã xóa bài kiểm tra'}), 200


# ============ Questions ============

@quizzes_bp.route('/<int:quiz_id>/questions', methods=['GET'])
@jwt_required()
def get_questions(quiz_id):
    """Get all questions for a quiz"""
    quiz = Quiz.query.get_or_404(quiz_id)
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    
    # For students taking the quiz, don't include correct answers
    include_correct = claims.get('role') in ['admin', 'instructor']
    
    questions = Question.query.filter_by(quiz_id=quiz_id).order_by(Question.sort_order).all()
    return jsonify([q.to_dict(include_correct=include_correct) for q in questions]), 200


@quizzes_bp.route('/<int:quiz_id>/questions', methods=['POST'])
@jwt_required()
def add_question(quiz_id):
    """Add question to quiz"""
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    
    quiz = Quiz.query.get_or_404(quiz_id)
    
    # Check permission
    if claims.get('role') == 'instructor':
        if quiz.course.instructor_id != user_id:
            return jsonify({'error': 'Không có quyền'}), 403
    elif claims.get('role') != 'admin':
        return jsonify({'error': 'Không có quyền'}), 403
    
    data = request.get_json()
    
    # Get max sort order
    max_order = db.session.query(db.func.max(Question.sort_order)).filter_by(quiz_id=quiz_id).scalar() or 0
    
    question = Question(
        quiz_id=quiz_id,
        question_type=data.get('question_type', 'multiple_choice'),
        content=data.get('content'),
        explanation=data.get('explanation'),
        points=data.get('points', 1),
        sort_order=max_order + 1
    )
    
    db.session.add(question)
    db.session.flush()  # Get ID before adding options
    
    # Add options if provided
    options = data.get('options', [])
    for i, opt_data in enumerate(options):
        option = QuestionOption(
            question_id=question.id,
            content=opt_data.get('content'),
            is_correct=opt_data.get('is_correct', False),
            sort_order=i
        )
        db.session.add(option)
    
    db.session.commit()
    
    return jsonify(question.to_dict()), 201


@quizzes_bp.route('/questions/<int:question_id>', methods=['PUT'])
@jwt_required()
def update_question(question_id):
    """Update a question"""
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    
    question = Question.query.get_or_404(question_id)
    quiz = question.quiz
    
    # Check permission
    if claims.get('role') == 'instructor':
        if quiz.course.instructor_id != user_id:
            return jsonify({'error': 'Không có quyền'}), 403
    elif claims.get('role') != 'admin':
        return jsonify({'error': 'Không có quyền'}), 403
    
    data = request.get_json()
    
    if 'content' in data:
        question.content = data['content']
    if 'explanation' in data:
        question.explanation = data['explanation']
    if 'points' in data:
        question.points = data['points']
    if 'question_type' in data:
        question.question_type = data['question_type']
    
    # Update options if provided
    if 'options' in data:
        # Delete existing options
        QuestionOption.query.filter_by(question_id=question_id).delete()
        
        # Add new options
        for i, opt_data in enumerate(data['options']):
            option = QuestionOption(
                question_id=question_id,
                content=opt_data.get('content'),
                is_correct=opt_data.get('is_correct', False),
                sort_order=i
            )
            db.session.add(option)
    
    db.session.commit()
    return jsonify(question.to_dict()), 200


@quizzes_bp.route('/questions/<int:question_id>', methods=['DELETE'])
@jwt_required()
def delete_question(question_id):
    """Delete a question"""
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    
    question = Question.query.get_or_404(question_id)
    quiz = question.quiz
    
    # Check permission
    if claims.get('role') == 'instructor':
        if quiz.course.instructor_id != user_id:
            return jsonify({'error': 'Không có quyền'}), 403
    elif claims.get('role') != 'admin':
        return jsonify({'error': 'Không có quyền'}), 403
    
    # Delete options first
    QuestionOption.query.filter_by(question_id=question_id).delete()
    db.session.delete(question)
    db.session.commit()
    
    return jsonify({'message': 'Đã xóa câu hỏi'}), 200


# ============ Taking Quizzes ============

@quizzes_bp.route('/<int:quiz_id>/start', methods=['POST'])
@jwt_required()
def start_quiz(quiz_id):
    """Start a quiz attempt"""
    from flask_jwt_extended import get_jwt
    
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    
    quiz = Quiz.query.get_or_404(quiz_id)
    
    # Check if course is published and active (unless admin/instructor)
    if claims.get('role') not in ['admin', 'instructor']:
        if not quiz.course.is_published or quiz.course.status != 'approved' or not quiz.course.is_active:
            return jsonify({'error': 'Khóa học này hiện không khả dụng'}), 403
    
    # Check enrollment
    enrollment = Enrollment.query.filter_by(user_id=user_id, course_id=quiz.course_id).first()
    if not enrollment:
        return jsonify({'error': 'Bạn chưa đăng ký khóa học này'}), 403
    
    if not quiz.is_published:
        return jsonify({'error': 'Bài kiểm tra chưa được công bố'}), 400
    
    # Check max attempts
    if quiz.max_attempts > 0:
        attempt_count = QuizAttempt.query.filter_by(
            user_id=user_id,
            quiz_id=quiz_id
        ).filter(QuizAttempt.submitted_at.isnot(None)).count()
        
        if attempt_count >= quiz.max_attempts:
            return jsonify({'error': f'Bạn đã hết lượt làm bài (tối đa {quiz.max_attempts} lần)'}), 400
    
    # Check for incomplete attempt
    incomplete = QuizAttempt.query.filter_by(
        user_id=user_id,
        quiz_id=quiz_id,
        submitted_at=None
    ).first()
    
    if incomplete:
        # Return existing incomplete attempt
        questions = Question.query.filter_by(quiz_id=quiz_id).order_by(Question.sort_order).all()
        return jsonify({
            'attempt': incomplete.to_dict(),
            'questions': [q.to_dict(include_correct=False) for q in questions],
            'time_limit': quiz.time_limit
        }), 200
    
    # Create new attempt
    attempt = QuizAttempt(
        user_id=user_id,
        quiz_id=quiz_id,
        started_at=datetime.utcnow()
    )
    db.session.add(attempt)
    db.session.commit()
    
    questions = Question.query.filter_by(quiz_id=quiz_id).order_by(Question.sort_order).all()
    
    return jsonify({
        'attempt': attempt.to_dict(),
        'questions': [q.to_dict(include_correct=False) for q in questions],
        'time_limit': quiz.time_limit
    }), 201


@quizzes_bp.route('/<int:quiz_id>/submit', methods=['POST'])
@jwt_required()
def submit_quiz(quiz_id):
    """Submit quiz answers"""
    user_id = int(get_jwt_identity())
    data = request.get_json()
    
    quiz = Quiz.query.get_or_404(quiz_id)
    
    # Find the incomplete attempt
    attempt = QuizAttempt.query.filter_by(
        user_id=user_id,
        quiz_id=quiz_id,
        submitted_at=None
    ).first()
    
    if not attempt:
        return jsonify({'error': 'Không tìm thấy bài làm'}), 404
    
    # Calculate score
    answers = data.get('answers', [])
    attempt.answers = answers
    
    total_points = 0
    earned_points = 0
    
    questions = Question.query.filter_by(quiz_id=quiz_id).all()
    question_map = {q.id: q for q in questions}
    
    for question in questions:
        total_points += question.points
        
        # Find user's answer for this question
        user_answer = next((a for a in answers if a.get('question_id') == question.id), None)
        
        if user_answer:
            if question.question_type in ['multiple_choice', 'true_false']:
                selected_options = user_answer.get('selected_options', [])
                correct_options = [opt.id for opt in question.options if opt.is_correct]
                
                # Check if answer is correct
                if set(selected_options) == set(correct_options):
                    earned_points += question.points
    
    # Calculate results
    attempt.submitted_at = datetime.utcnow()
    attempt.time_spent = int((attempt.submitted_at - attempt.started_at).total_seconds())
    attempt.score = earned_points
    attempt.max_score = total_points
    attempt.percentage = round((earned_points / total_points * 100) if total_points > 0 else 0, 1)
    attempt.passed = attempt.percentage >= quiz.passing_score
    
    db.session.commit()
    
    return jsonify({
        'result': attempt.to_dict(include_answers=True),
        'passed': attempt.passed,
        'passing_score': quiz.passing_score,
        'questions_with_answers': [q.to_dict(include_correct=True) for q in questions]
    }), 200


@quizzes_bp.route('/<int:quiz_id>/attempts', methods=['GET'])
@jwt_required()
def get_quiz_attempts(quiz_id):
    """Get user's attempts for a quiz"""
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    
    quiz = Quiz.query.get_or_404(quiz_id)
    
    if claims.get('role') in ['admin', 'instructor']:
        # Admin/Instructor can see all attempts
        attempts = QuizAttempt.query.filter_by(quiz_id=quiz_id).order_by(QuizAttempt.started_at.desc()).all()
    else:
        # Student sees only their attempts
        attempts = QuizAttempt.query.filter_by(
            quiz_id=quiz_id,
            user_id=user_id
        ).order_by(QuizAttempt.started_at.desc()).all()
    
    return jsonify([a.to_dict() for a in attempts]), 200
