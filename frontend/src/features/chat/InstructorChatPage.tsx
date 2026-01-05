import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Layout, Button, Input, Avatar, Typography, message, Spin
} from 'antd';
import {
    ArrowLeftOutlined, SendOutlined, PictureOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';
import { io, Socket } from 'socket.io-client';
import './InstructorChatPage.css';

const { Content } = Layout;
const { Text, Title } = Typography;
const { TextArea } = Input;

const InstructorChatPage: React.FC = () => {
    const { courseId } = useParams<{ courseId: string }>();
    const navigate = useNavigate();

    const [course, setCourse] = useState<any>(null);
    const [thread, setThread] = useState<any>(null);
    const [messages, setMessages] = useState<any[]>([]);
    const [input, setInput] = useState('');
    const [uploading, setUploading] = useState(false);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const socketRef = useRef<Socket | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (userStr) setUser(JSON.parse(userStr));

        // Initialize socket with JWT authentication
        const token = localStorage.getItem('token');
        const apiBaseUrl = axiosClient.defaults.baseURL?.replace('/api', '') || 'http://localhost:5000';
        socketRef.current = io(apiBaseUrl, {
            transports: ['websocket', 'polling'],
            auth: {
                token: token || ''
            },
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionAttempts: 5
        });

        socketRef.current.on('connect', () => {
            console.log('Socket connected');
        });

        socketRef.current.on('disconnect', () => {
            console.log('Socket disconnected');
        });

        socketRef.current.on('connect_error', (error) => {
            console.error('Socket connection error:', error);
        });

        return () => {
            socketRef.current?.disconnect();
        };
    }, []);

    useEffect(() => {
        if (thread && socketRef.current) {
            // Join thread room when thread is available
            socketRef.current.emit('join_thread', { thread_id: thread.id });

            // Set up message listener
            const handleNewMessage = (message: any) => {
                if (message.thread_id === thread.id) {
                    setMessages(prev => {
                        // Check if message already exists to avoid duplicates
                        const exists = prev.some(m => m.id === message.id);
                        if (exists) return prev;
                        return [...prev, message];
                    });
                }
            };

            socketRef.current.on('new_message', handleNewMessage);

            return () => {
                socketRef.current?.off('new_message', handleNewMessage);
                if (thread) {
                    socketRef.current?.emit('leave_thread', { thread_id: thread.id });
                }
            };
        }
    }, [thread]);

    useEffect(() => {
        if (courseId) {
            fetchCourseAndInitChat();
        }
    }, [courseId]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const fetchCourseAndInitChat = async () => {
        setLoading(true);
        try {
            // Get course info
            const { data: courseData } = await axiosClient.get(`/courses/${courseId}`);
            setCourse(courseData);

            if (!courseData.instructor_id) {
                message.warning('Khóa học này chưa có giảng viên');
                navigate(`/learn/${courseId}`);
                return;
            }

            // Get or create thread
            let threadData;
            try {
                const { data: threads } = await axiosClient.get('/chat/threads');
                threadData = threads.find((t: any) => t.course_id === parseInt(courseId!));
            } catch (e) {
                console.error('Error fetching threads:', e);
            }

            if (!threadData) {
                try {
                    const { data } = await axiosClient.post('/chat/threads', { course_id: parseInt(courseId!) });
                    threadData = data;
                } catch (e: any) {
                    console.error('Error creating thread:', e);
                    message.error('Không thể tạo cuộc trò chuyện');
                    return;
                }
            }

            setThread(threadData);

            // Socket room joining is handled in useEffect when thread changes

            // Load messages
            const { data: msgs } = await axiosClient.get(`/chat/threads/${threadData.id}/messages`);
            setMessages(msgs);
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Không thể tải thông tin khóa học');
        } finally {
            setLoading(false);
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleSendMessage = async () => {
        if (!thread || !input.trim()) return;

        const content = input.trim();
        setInput('');
        setSending(true);
        try {
            const { data } = await axiosClient.post(`/chat/threads/${thread.id}/messages`, {
                content: content
            });
            // Message will be added via socket event, but add it here as fallback
            setMessages(prev => {
                const exists = prev.some(m => m.id === data.id);
                if (exists) return prev;
                return [...prev, data];
            });
        } catch (error: any) {
            message.error('Không thể gửi tin nhắn');
            setInput(content); // Restore input on error
        } finally {
            setSending(false);
        }
    };

    const handleImageUpload = async (file: File) => {
        if (!thread) return;

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('image', file);
            formData.append('content', input);

            const { data } = await axiosClient.post(
                `/chat/threads/${thread.id}/messages`,
                formData,
                {
                    headers: {
                        'Content-Type': 'multipart/form-data'
                    }
                }
            );

            // Message will be added via socket event, but add it here as fallback
            setMessages(prev => {
                const exists = prev.some(m => m.id === data.id);
                if (exists) return prev;
                return [...prev, data];
            });
            setInput('');
        } catch (error: any) {
            message.error('Không thể upload ảnh');
        } finally {
            setUploading(false);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.type.startsWith('image/')) {
                handleImageUpload(file);
            } else {
                message.warning('Chỉ hỗ trợ file ảnh');
            }
        }
    };

    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const minutes = Math.floor(diff / 60000);

        if (minutes < 1) return 'Vừa xong';
        if (minutes < 60) return `${minutes} phút trước`;
        if (minutes < 1440) return `${Math.floor(minutes / 60)} giờ trước`;
        return date.toLocaleDateString('vi-VN');
    };

    if (loading) {
        return (
            <div className="chat-page-loading">
                <Spin size="large" />
                <Text>Đang tải...</Text>
            </div>
        );
    }

    return (
        <Layout className="instructor-chat-page">
            {/* Header */}
            <div className="chat-page-header">
                <Button
                    type="text"
                    icon={<ArrowLeftOutlined />}
                    onClick={() => navigate(`/learn/${courseId}`)}
                    className="back-button"
                >
                    Quay lại học
                </Button>
                <div className="header-info">
                    <Avatar size={40} className="instructor-avatar">
                        {course?.instructor?.[0]?.toUpperCase() || 'G'}
                    </Avatar>
                    <div className="header-text">
                        <Title level={5} style={{ margin: 0, color: 'white' }}>
                            Chat với giảng viên
                        </Title>
                        <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13 }}>
                            {course?.instructor || 'Giảng viên'} • {course?.title}
                        </Text>
                    </div>
                </div>
            </div>

            {/* Chat Content */}
            <Content className="chat-page-content">
                <div className="messages-container">
                    {messages.length === 0 ? (
                        <div className="chat-empty-state">
                            <Avatar size={80} className="empty-avatar">
                                {course?.instructor?.[0]?.toUpperCase() || 'G'}
                            </Avatar>
                            <Title level={4}>Bắt đầu cuộc trò chuyện</Title>
                            <Text type="secondary">
                                Hãy gửi tin nhắn để hỏi giảng viên về bài học hoặc khóa học này
                            </Text>
                        </div>
                    ) : (
                        messages.map((msg) => {
                            const isMe = msg.sender_id === user?.id;
                            return (
                                <div
                                    key={msg.id}
                                    className={`chat-message ${isMe ? 'message-sent' : 'message-received'}`}
                                >
                                    {!isMe && (
                                        <Avatar size={32} className="message-avatar">
                                            {course?.instructor?.[0]?.toUpperCase() || 'G'}
                                        </Avatar>
                                    )}
                                    <div className="message-content">
                                        {msg.image_url && (
                                            <div className="message-image">
                                                <img
                                                    src={getAssetUrl(msg.image_url) || ''}
                                                    alt="Uploaded"
                                                    onError={(e) => {
                                                        console.error('Image load error:', msg.image_url);
                                                        (e.target as HTMLImageElement).style.display = 'none';
                                                    }}
                                                    style={{ 
                                                        maxWidth: 300, 
                                                        maxHeight: 300,
                                                        borderRadius: 8,
                                                        objectFit: 'contain',
                                                        cursor: 'pointer'
                                                    }}
                                                    onClick={() => {
                                                        const imgUrl = getAssetUrl(msg.image_url);
                                                        if (imgUrl) window.open(imgUrl, '_blank');
                                                    }}
                                                />
                                            </div>
                                        )}
                                        {msg.content && (
                                            <div className="message-text">{msg.content}</div>
                                        )}
                                        <div className="message-time">{formatTime(msg.created_at)}</div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </Content>

            {/* Input Area */}
            <div className="chat-input-area">
                <Button
                    type="text"
                    icon={<PictureOutlined />}
                    onClick={() => fileInputRef.current?.click()}
                    loading={uploading}
                    className="upload-button"
                />
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleFileSelect}
                />
                <TextArea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Nhập tin nhắn..."
                    autoSize={{ minRows: 1, maxRows: 4 }}
                    onPressEnter={(e) => {
                        if (!e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                        }
                    }}
                    className="message-input"
                />
                <Button
                    type="primary"
                    icon={<SendOutlined />}
                    onClick={handleSendMessage}
                    loading={sending}
                    disabled={!input.trim() && !uploading}
                    className="send-button"
                >
                    Gửi
                </Button>
            </div>
        </Layout>
    );
};

export default InstructorChatPage;
