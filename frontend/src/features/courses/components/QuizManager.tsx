import React, { useState, useEffect } from 'react';
import {
    Table, Button, Modal, Form, Input, InputNumber, Switch,
    Select, Space, Typography, message, Popconfirm, Tag, Divider
} from 'antd';
import {
    PlusOutlined, EditOutlined, DeleteOutlined,
    CheckCircleOutlined, CloseCircleOutlined, QuestionCircleOutlined
} from '@ant-design/icons';
import axiosClient from '../../../api/axiosClient';
import './QuizManager.css';

const { Title } = Typography;
const { TextArea } = Input;
const { Option } = Select;

interface QuizManagerProps {
    courseId: number;
}

const QuizManager: React.FC<QuizManagerProps> = ({ courseId }) => {
    const [quizzes, setQuizzes] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [quizModalVisible, setQuizModalVisible] = useState(false);
    const [questionModalVisible, setQuestionModalVisible] = useState(false);
    const [selectedQuiz, setSelectedQuiz] = useState<any>(null);
    const [selectedQuestion, setSelectedQuestion] = useState<any>(null);
    const [questions, setQuestions] = useState<any[]>([]);
    const [quizForm] = Form.useForm();
    const [questionForm] = Form.useForm();
    const [options, setOptions] = useState<any[]>([
        { content: '', is_correct: false },
        { content: '', is_correct: false }
    ]);

    useEffect(() => {
        if (courseId) {
            fetchQuizzes();
        }
    }, [courseId]);

    const fetchQuizzes = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get(`/quizzes?course_id=${courseId}`);
            setQuizzes(data);
        } catch (error) {
            message.error('Không thể tải danh sách bài kiểm tra');
        } finally {
            setLoading(false);
        }
    };

    const fetchQuestions = async (quizId: number) => {
        try {
            const { data } = await axiosClient.get(`/quizzes/${quizId}/questions`);
            setQuestions(data);
        } catch (error) {
            message.error('Không thể tải danh sách câu hỏi');
        }
    };

    const handleCreateQuiz = () => {
        setSelectedQuiz(null);
        quizForm.resetFields();
        quizForm.setFieldsValue({
            passing_score: 60,
            max_attempts: 0
        });
        setQuizModalVisible(true);
    };

    const handleEditQuiz = (quiz: any) => {
        setSelectedQuiz(quiz);
        quizForm.setFieldsValue(quiz);
        setQuizModalVisible(true);
    };

    const handleSaveQuiz = async (values: any) => {
        try {
            if (selectedQuiz) {
                await axiosClient.put(`/quizzes/${selectedQuiz.id}`, values);
                message.success('Cập nhật bài kiểm tra thành công');
            } else {
                await axiosClient.post('/quizzes', { ...values, course_id: courseId });
                message.success('Tạo bài kiểm tra thành công');
            }
            setQuizModalVisible(false);
            fetchQuizzes();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        }
    };

    const handleDeleteQuiz = async (quizId: number) => {
        try {
            await axiosClient.delete(`/quizzes/${quizId}`);
            message.success('Đã xóa bài kiểm tra');
            fetchQuizzes();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        }
    };

    const handleTogglePublish = async (quiz: any) => {
        try {
            await axiosClient.put(`/quizzes/${quiz.id}`, {
                is_published: !quiz.is_published
            });
            message.success(quiz.is_published ? 'Đã ẩn bài kiểm tra' : 'Đã công bố bài kiểm tra');
            fetchQuizzes();
        } catch (error) {
            message.error('Có lỗi xảy ra');
        }
    };

    const handleManageQuestions = (quiz: any) => {
        setSelectedQuiz(quiz);
        fetchQuestions(quiz.id);
    };

    const handleAddQuestion = () => {
        setSelectedQuestion(null);
        questionForm.resetFields();
        questionForm.setFieldsValue({
            question_type: 'multiple_choice',
            points: 1
        });
        setOptions([
            { content: '', is_correct: false },
            { content: '', is_correct: false }
        ]);
        setQuestionModalVisible(true);
    };

    const handleEditQuestion = (question: any) => {
        setSelectedQuestion(question);
        questionForm.setFieldsValue({
            content: question.content,
            question_type: question.question_type,
            explanation: question.explanation,
            points: question.points
        });
        setOptions(question.options || [
            { content: '', is_correct: false },
            { content: '', is_correct: false }
        ]);
        setQuestionModalVisible(true);
    };

    const handleSaveQuestion = async (values: any) => {
        // Validate options
        const validOptions = options.filter(o => o.content.trim());
        if (validOptions.length < 2) {
            message.error('Cần ít nhất 2 đáp án');
            return;
        }
        if (!validOptions.some(o => o.is_correct)) {
            message.error('Cần ít nhất 1 đáp án đúng');
            return;
        }

        try {
            const payload = { ...values, options: validOptions };

            if (selectedQuestion) {
                await axiosClient.put(`/quizzes/questions/${selectedQuestion.id}`, payload);
                message.success('Cập nhật câu hỏi thành công');
            } else {
                await axiosClient.post(`/quizzes/${selectedQuiz.id}/questions`, payload);
                message.success('Thêm câu hỏi thành công');
            }
            setQuestionModalVisible(false);
            fetchQuestions(selectedQuiz.id);
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        }
    };

    const handleDeleteQuestion = async (questionId: number) => {
        try {
            await axiosClient.delete(`/quizzes/questions/${questionId}`);
            message.success('Đã xóa câu hỏi');
            fetchQuestions(selectedQuiz.id);
        } catch (error) {
            message.error('Có lỗi xảy ra');
        }
    };

    const handleOptionChange = (index: number, field: string, value: any) => {
        const newOptions = [...options];
        newOptions[index] = { ...newOptions[index], [field]: value };
        setOptions(newOptions);
    };

    const handleAddOption = () => {
        setOptions([...options, { content: '', is_correct: false }]);
    };

    const handleRemoveOption = (index: number) => {
        if (options.length > 2) {
            setOptions(options.filter((_, i) => i !== index));
        }
    };

    const quizColumns = [
        {
            title: 'Tiêu đề',
            dataIndex: 'title',
            key: 'title',
        },
        {
            title: 'Số câu hỏi',
            dataIndex: 'question_count',
            key: 'question_count',
            render: (count: number) => count || 0
        },
        {
            title: 'Thời gian',
            dataIndex: 'time_limit',
            key: 'time_limit',
            render: (time: number) => time ? `${time} phút` : 'Không giới hạn'
        },
        {
            title: 'Điểm đạt',
            dataIndex: 'passing_score',
            key: 'passing_score',
            render: (score: number) => `${score}%`
        },
        {
            title: 'Trạng thái',
            dataIndex: 'is_published',
            key: 'is_published',
            render: (published: boolean) => (
                <Tag color={published ? 'success' : 'default'}>
                    {published ? 'Đã công bố' : 'Nháp'}
                </Tag>
            )
        },
        {
            title: 'Hành động',
            key: 'actions',
            render: (_: any, record: any) => (
                <Space>
                    <Button
                        size="small"
                        icon={<QuestionCircleOutlined />}
                        onClick={() => handleManageQuestions(record)}
                    >
                        Câu hỏi
                    </Button>
                    <Button
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => handleEditQuiz(record)}
                    />
                    <Button
                        size="small"
                        icon={record.is_published ? <CloseCircleOutlined /> : <CheckCircleOutlined />}
                        onClick={() => handleTogglePublish(record)}
                        type={record.is_published ? 'default' : 'primary'}
                    />
                    <Popconfirm
                        title="Xác nhận xóa?"
                        onConfirm={() => handleDeleteQuiz(record.id)}
                    >
                        <Button size="small" icon={<DeleteOutlined />} danger />
                    </Popconfirm>
                </Space>
            )
        }
    ];

    const questionColumns = [
        {
            title: '#',
            key: 'index',
            width: 50,
            render: (_: any, __: any, index: number) => index + 1
        },
        {
            title: 'Nội dung',
            dataIndex: 'content',
            key: 'content',
            ellipsis: true
        },
        {
            title: 'Loại',
            dataIndex: 'question_type',
            key: 'question_type',
            render: (type: string) => (
                <Tag>{type === 'multiple_choice' ? 'Trắc nghiệm' : type === 'true_false' ? 'Đúng/Sai' : type}</Tag>
            )
        },
        {
            title: 'Điểm',
            dataIndex: 'points',
            key: 'points'
        },
        {
            title: 'Hành động',
            key: 'actions',
            render: (_: any, record: any) => (
                <Space>
                    <Button size="small" icon={<EditOutlined />} onClick={() => handleEditQuestion(record)} />
                    <Popconfirm title="Xác nhận xóa?" onConfirm={() => handleDeleteQuestion(record.id)}>
                        <Button size="small" icon={<DeleteOutlined />} danger />
                    </Popconfirm>
                </Space>
            )
        }
    ];

    return (
        <div className="quiz-manager">
            {!selectedQuiz ? (
                // Quiz List View
                <>
                    <div className="section-header">
                        <Title level={5}>Quản lý Bài kiểm tra</Title>
                        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateQuiz}>
                            Thêm bài kiểm tra
                        </Button>
                    </div>
                    <Table
                        columns={quizColumns}
                        dataSource={quizzes}
                        rowKey="id"
                        loading={loading}
                        scroll={{ x: 800 }}
                        pagination={false}
                    />
                </>
            ) : (
                // Questions View
                <>
                    <div className="section-header">
                        <div>
                            <Button type="link" onClick={() => setSelectedQuiz(null)} style={{ padding: 0 }}>
                                ← Quay lại
                            </Button>
                            <Title level={5} style={{ marginTop: 8 }}>
                                Câu hỏi: {selectedQuiz.title}
                            </Title>
                        </div>
                        <Button type="primary" icon={<PlusOutlined />} onClick={handleAddQuestion}>
                            Thêm câu hỏi
                        </Button>
                    </div>
                    <Table
                        columns={questionColumns}
                        dataSource={questions}
                        rowKey="id"
                        scroll={{ x: 600 }}
                        pagination={false}
                    />
                </>
            )}

            {/* Quiz Modal */}
            <Modal
                title={selectedQuiz ? 'Sửa bài kiểm tra' : 'Thêm bài kiểm tra'}
                open={quizModalVisible}
                onCancel={() => setQuizModalVisible(false)}
                footer={null}
                width={600}
            >
                <Form form={quizForm} layout="vertical" onFinish={handleSaveQuiz}>
                    <Form.Item
                        name="title"
                        label="Tiêu đề"
                        rules={[{ required: true, message: 'Vui lòng nhập tiêu đề' }]}
                    >
                        <Input placeholder="Nhập tiêu đề bài kiểm tra" />
                    </Form.Item>
                    <Form.Item name="description" label="Mô tả">
                        <TextArea rows={3} placeholder="Mô tả bài kiểm tra" />
                    </Form.Item>
                    <div style={{ display: 'flex', gap: 16 }}>
                        <Form.Item name="time_limit" label="Thời gian (phút)" style={{ flex: 1 }}>
                            <InputNumber min={0} placeholder="0 = Không giới hạn" style={{ width: '100%' }} />
                        </Form.Item>
                        <Form.Item name="passing_score" label="Điểm đạt (%)" style={{ flex: 1 }}>
                            <InputNumber min={0} max={100} style={{ width: '100%' }} />
                        </Form.Item>
                        <Form.Item name="max_attempts" label="Số lần làm" style={{ flex: 1 }}>
                            <InputNumber min={0} placeholder="0 = Không giới hạn" style={{ width: '100%' }} />
                        </Form.Item>
                    </div>
                    <Form.Item>
                        <Space>
                            <Button type="primary" htmlType="submit">
                                {selectedQuiz ? 'Cập nhật' : 'Tạo mới'}
                            </Button>
                            <Button onClick={() => setQuizModalVisible(false)}>Hủy</Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>

            {/* Question Modal */}
            <Modal
                title={selectedQuestion ? 'Sửa câu hỏi' : 'Thêm câu hỏi'}
                open={questionModalVisible}
                onCancel={() => setQuestionModalVisible(false)}
                footer={null}
                width={700}
            >
                <Form form={questionForm} layout="vertical" onFinish={handleSaveQuestion}>
                    <Form.Item
                        name="content"
                        label="Nội dung câu hỏi"
                        rules={[{ required: true, message: 'Vui lòng nhập nội dung' }]}
                    >
                        <TextArea rows={3} placeholder="Nhập nội dung câu hỏi" />
                    </Form.Item>

                    <div style={{ display: 'flex', gap: 16 }}>
                        <Form.Item name="question_type" label="Loại câu hỏi" style={{ flex: 1 }}>
                            <Select>
                                <Option value="multiple_choice">Trắc nghiệm</Option>
                                <Option value="true_false">Đúng/Sai</Option>
                            </Select>
                        </Form.Item>
                        <Form.Item name="points" label="Điểm" style={{ width: 100 }}>
                            <InputNumber min={0.5} step={0.5} style={{ width: '100%' }} />
                        </Form.Item>
                    </div>

                    <Divider>Đáp án</Divider>

                    {options.map((option, index) => (
                        <div key={index} className="option-row">
                            <Input
                                placeholder={`Đáp án ${index + 1}`}
                                value={option.content}
                                onChange={(e) => handleOptionChange(index, 'content', e.target.value)}
                                style={{ flex: 1 }}
                            />
                            <Switch
                                checked={option.is_correct}
                                onChange={(checked) => handleOptionChange(index, 'is_correct', checked)}
                                checkedChildren="Đúng"
                                unCheckedChildren="Sai"
                            />
                            {options.length > 2 && (
                                <Button
                                    type="text"
                                    danger
                                    icon={<DeleteOutlined />}
                                    onClick={() => handleRemoveOption(index)}
                                />
                            )}
                        </div>
                    ))}

                    <Button type="dashed" onClick={handleAddOption} block style={{ marginTop: 12 }}>
                        <PlusOutlined /> Thêm đáp án
                    </Button>

                    <Form.Item name="explanation" label="Giải thích (hiện sau khi nộp bài)" style={{ marginTop: 16 }}>
                        <TextArea rows={2} placeholder="Giải thích đáp án đúng" />
                    </Form.Item>

                    <Form.Item>
                        <Space>
                            <Button type="primary" htmlType="submit">
                                {selectedQuestion ? 'Cập nhật' : 'Thêm'}
                            </Button>
                            <Button onClick={() => setQuestionModalVisible(false)}>Hủy</Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default QuizManager;







