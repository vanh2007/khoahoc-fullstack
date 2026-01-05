import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Card, Button, Radio, Checkbox, Space, Typography, Progress,
    message, Spin, Modal, Result, Tag, Divider, Alert
} from 'antd';
import {
    ClockCircleOutlined, CheckCircleOutlined, CloseCircleOutlined,
    LeftOutlined, RightOutlined, SendOutlined, TrophyOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import './QuizPage.css';

const { Title, Text, Paragraph } = Typography;

const QuizPage: React.FC = () => {
    const { quizId } = useParams<{ quizId: string }>();
    const navigate = useNavigate();

    const [quiz, setQuiz] = useState<any>(null);
    const [questions, setQuestions] = useState<any[]>([]);
    const [attempt, setAttempt] = useState<any>(null);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<number, number[]>>({});
    const [timeLeft, setTimeLeft] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState<any>(null);

    useEffect(() => {
        if (quizId) {
            startQuiz();
        }
    }, [quizId]);

    // Timer countdown
    useEffect(() => {
        if (timeLeft === null || timeLeft <= 0) return;

        const timer = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev && prev <= 1) {
                    clearInterval(timer);
                    handleSubmit();
                    return 0;
                }
                return prev ? prev - 1 : null;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft]);

    const startQuiz = async () => {
        try {
            const { data } = await axiosClient.post(`/quizzes/${quizId}/start`);
            setAttempt(data.attempt);
            setQuestions(data.questions);

            // Set timer if quiz has time limit
            if (data.time_limit) {
                setTimeLeft(data.time_limit * 60);
            }

            // Fetch quiz details
            const quizData = await axiosClient.get(`/quizzes/${quizId}`);
            setQuiz(quizData.data);
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Không thể bắt đầu bài kiểm tra');
            navigate(-1);
        } finally {
            setLoading(false);
        }
    };

    const handleAnswerChange = (questionId: number, optionIds: number[]) => {
        setAnswers(prev => ({
            ...prev,
            [questionId]: optionIds
        }));
    };

    const handleSubmit = async () => {
        Modal.confirm({
            title: 'Xác nhận nộp bài',
            content: 'Bạn có chắc chắn muốn nộp bài? Sau khi nộp sẽ không thể thay đổi.',
            okText: 'Nộp bài',
            cancelText: 'Tiếp tục làm',
            onOk: async () => {
                setSubmitting(true);
                try {
                    const formattedAnswers = Object.entries(answers).map(([questionId, options]) => ({
                        question_id: parseInt(questionId),
                        selected_options: options
                    }));

                    const { data } = await axiosClient.post(`/quizzes/${quizId}/submit`, {
                        answers: formattedAnswers
                    });

                    setResult(data);
                    
                    // Refresh progress after completing quiz
                    if (data.passed) {
                        // Trigger a custom event to refresh progress in LearningPage
                        window.dispatchEvent(new CustomEvent('quizCompleted', { 
                            detail: { quizId: quizId, passed: true } 
                        }));
                    }
                } catch (error: any) {
                    message.error(error.response?.data?.error || 'Có lỗi xảy ra');
                } finally {
                    setSubmitting(false);
                }
            }
        });
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const currentQuestion = questions[currentQuestionIndex];
    const answeredCount = Object.keys(answers).length;
    const progressPercent = Math.round((answeredCount / questions.length) * 100);

    if (loading) {
        return (
            <div className="quiz-loading">
                <Spin size="large" />
                <Text>Đang tải bài kiểm tra...</Text>
            </div>
        );
    }

    // Show result if quiz is completed
    if (result) {
        return (
            <div className="quiz-result-page">
                <Card className="result-card animate-scale-in">
                    <Result
                        icon={
                            result.passed
                                ? <TrophyOutlined style={{ color: '#52c41a' }} />
                                : <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
                        }
                        status={result.passed ? 'success' : 'error'}
                        title={result.passed ? 'Chúc mừng! Bạn đã vượt qua!' : 'Chưa đạt yêu cầu'}
                        subTitle={
                            <Space orientation="vertical" size="small">
                                <Text>
                                    Điểm số: <Text strong style={{ fontSize: 24, color: result.passed ? '#52c41a' : '#ff4d4f' }}>
                                        {result.result.percentage}%
                                    </Text>
                                </Text>
                                <Text type="secondary">
                                    Điểm tối thiểu: {result.passing_score}%
                                </Text>
                                <Text type="secondary">
                                    {result.result.score}/{result.result.max_score} điểm
                                </Text>
                            </Space>
                        }
                        extra={[
                            <Button
                                type="primary"
                                key="back"
                                onClick={() => {
                                    // Try to get courseId from quiz data or go back
                                    if (quiz?.course_id) {
                                        navigate(`/learn/${quiz.course_id}`);
                                    } else {
                                        navigate(-1);
                                    }
                                }}
                            >
                                Quay lại khóa học
                            </Button>,
                            !result.passed && (
                                <Button key="retry" onClick={() => window.location.reload()}>
                                    Làm lại
                                </Button>
                            )
                        ]}
                    />

                    <Divider>Chi tiết kết quả</Divider>

                    <div className="result-details">
                        {result.questions_with_answers.map((q: any, index: number) => {
                            const userAnswer = result.result.answers?.find((a: any) => a.question_id === q.id);
                            const selectedOptions = userAnswer?.selected_options || [];
                            const correctOptions = q.options.filter((o: any) => o.is_correct).map((o: any) => o.id);
                            const isCorrect = JSON.stringify(selectedOptions.sort()) === JSON.stringify(correctOptions.sort());

                            return (
                                <Card
                                    key={q.id}
                                    className={`question-result ${isCorrect ? 'correct' : 'incorrect'}`}
                                    size="small"
                                >
                                    <div className="question-header">
                                        <Tag color={isCorrect ? 'success' : 'error'}>
                                            {isCorrect ? <CheckCircleOutlined /> : <CloseCircleOutlined />}
                                            {isCorrect ? ' Đúng' : ' Sai'}
                                        </Tag>
                                        <Text strong>Câu {index + 1}: {q.content}</Text>
                                    </div>

                                    <div className="options-result">
                                        {q.options.map((opt: any) => (
                                            <div
                                                key={opt.id}
                                                className={`option-item ${opt.is_correct ? 'correct' : ''} ${selectedOptions.includes(opt.id) ? 'selected' : ''}`}
                                            >
                                                {selectedOptions.includes(opt.id) && (
                                                    opt.is_correct
                                                        ? <CheckCircleOutlined style={{ color: '#52c41a' }} />
                                                        : <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
                                                )}
                                                {!selectedOptions.includes(opt.id) && opt.is_correct && (
                                                    <CheckCircleOutlined style={{ color: '#52c41a' }} />
                                                )}
                                                <Text>{opt.content}</Text>
                                            </div>
                                        ))}
                                    </div>

                                    {q.explanation && (
                                        <Alert
                                            message="Giải thích"
                                            description={q.explanation}
                                            type="info"
                                            showIcon
                                            style={{ marginTop: 12 }}
                                        />
                                    )}
                                </Card>
                            );
                        })}
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="quiz-page">
            {/* Header */}
            <div className="quiz-header">
                <div className="quiz-info">
                    <Title level={4}>{quiz?.title}</Title>
                    <Text type="secondary">
                        Câu {currentQuestionIndex + 1}/{questions.length}
                    </Text>
                </div>

                {timeLeft !== null && (
                    <div className={`timer ${timeLeft < 60 ? 'warning' : ''}`}>
                        <ClockCircleOutlined />
                        <Text strong>{formatTime(timeLeft)}</Text>
                    </div>
                )}
            </div>

            {/* Progress */}
            <div className="quiz-progress">
                <Progress
                    percent={progressPercent}
                    showInfo={false}
                    strokeColor={{
                        '0%': '#64748b',
                        '100%': '#475569',
                    }}
                />
                <Text type="secondary">{answeredCount}/{questions.length} câu đã trả lời</Text>
            </div>

            {/* Question Navigator */}
            <div className="question-navigator">
                {questions.map((_, index) => (
                    <Button
                        key={index}
                        type={index === currentQuestionIndex ? 'primary' : 'default'}
                        shape="circle"
                        size="small"
                        onClick={() => setCurrentQuestionIndex(index)}
                        className={answers[questions[index]?.id] ? 'answered' : ''}
                    >
                        {index + 1}
                    </Button>
                ))}
            </div>

            {/* Current Question */}
            {currentQuestion && (
                <Card className="question-card animate-fade-in">
                    <div className="question-content">
                        <Title level={5}>
                            Câu {currentQuestionIndex + 1}: {currentQuestion.content}
                        </Title>
                    </div>

                    <div className="options-list">
                        {currentQuestion.question_type === 'multiple_choice' && (
                            <Radio.Group
                                value={answers[currentQuestion.id]?.[0]}
                                onChange={(e) => handleAnswerChange(currentQuestion.id, [e.target.value])}
                            >
                                <Space orientation="vertical" style={{ width: '100%' }}>
                                    {currentQuestion.options?.map((option: any) => (
                                        <Radio
                                            key={option.id}
                                            value={option.id}
                                            className="option-radio"
                                        >
                                            {option.content}
                                        </Radio>
                                    ))}
                                </Space>
                            </Radio.Group>
                        )}

                        {currentQuestion.question_type === 'true_false' && (
                            <Radio.Group
                                value={answers[currentQuestion.id]?.[0]}
                                onChange={(e) => handleAnswerChange(currentQuestion.id, [e.target.value])}
                            >
                                <Space orientation="vertical" style={{ width: '100%' }}>
                                    {currentQuestion.options?.map((option: any) => (
                                        <Radio
                                            key={option.id}
                                            value={option.id}
                                            className="option-radio"
                                        >
                                            {option.content}
                                        </Radio>
                                    ))}
                                </Space>
                            </Radio.Group>
                        )}
                    </div>
                </Card>
            )}

            {/* Navigation Buttons */}
            <div className="quiz-navigation">
                <Button
                    icon={<LeftOutlined />}
                    disabled={currentQuestionIndex === 0}
                    onClick={() => setCurrentQuestionIndex(prev => prev - 1)}
                >
                    Câu trước
                </Button>

                {currentQuestionIndex < questions.length - 1 ? (
                    <Button
                        type="primary"
                        onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                    >
                        Câu tiếp <RightOutlined />
                    </Button>
                ) : (
                    <Button
                        type="primary"
                        icon={<SendOutlined />}
                        onClick={handleSubmit}
                        loading={submitting}
                        className="submit-btn"
                    >
                        Nộp bài
                    </Button>
                )}
            </div>
        </div>
    );
};

export default QuizPage;







