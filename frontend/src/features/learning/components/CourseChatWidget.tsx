import React, { useState, useEffect, useRef } from 'react';
import {
    Card, Button, Input, Avatar, Typography, Space, message,
    Upload, Image, Spin, Badge
} from 'antd';
import {
    MessageOutlined, SendOutlined, CloseOutlined,
    PaperClipOutlined, PictureOutlined
} from '@ant-design/icons';
import axiosClient from '../../../api/axiosClient';
import { getAssetUrl } from '../../../utils/assetUrl';
import { io, Socket } from 'socket.io-client';
import './CourseChatWidget.css';

const { Text } = Typography;
const { TextArea } = Input;

interface CourseChatWidgetProps {
    courseId: number;
    instructorId: number;
    instructorName: string;
    isOpen?: boolean;
    onClose?: () => void;
}

const CourseChatWidget: React.FC<CourseChatWidgetProps> = ({
    courseId,
    instructorId,
    instructorName,
    isOpen: externalIsOpen,
    onClose: externalOnClose
}) => {
    const [isOpen, setIsOpen] = useState(externalIsOpen !== undefined ? externalIsOpen : false);
    
    // Sync with external isOpen prop
    useEffect(() => {
        if (externalIsOpen !== undefined) {
            setIsOpen(externalIsOpen);
        }
    }, [externalIsOpen]);
    
    // Debug: log props and render
    useEffect(() => {
        console.log('CourseChatWidget rendered with:', { courseId, instructorId, instructorName, isOpen });
    }, [courseId, instructorId, instructorName, isOpen]);
    
    const [thread, setThread] = useState<any>(null);
    const [messages, setMessages] = useState<any[]>([]);
    const [input, setInput] = useState('');
    const [uploading, setUploading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const socketRef = useRef<Socket | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (userStr) setUser(JSON.parse(userStr));

        // Initialize socket - use same base URL as API
        const apiBaseUrl = axiosClient.defaults.baseURL || 'http://localhost:5000';
        socketRef.current = io(apiBaseUrl, {
            transports: ['websocket', 'polling']
        });

        socketRef.current.on('new_message', (message: any) => {
            if (message.thread_id === thread?.id) {
                setMessages(prev => [...prev, message]);
            }
        });

        return () => {
            socketRef.current?.disconnect();
        };
    }, [thread]);

    useEffect(() => {
        if (isOpen && courseId) {
            initializeChat();
        }
    }, [isOpen, courseId]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const initializeChat = async () => {
        if (!courseId) {
            console.error('Course ID is missing');
            return;
        }
        
        setLoading(true);
        try {
            // Get or create thread for this course
            let threadData;
            try {
                const { data: threads } = await axiosClient.get('/chat/threads');
                threadData = threads.find((t: any) => t.course_id === courseId);
            } catch (e: any) {
                console.error('Error fetching threads:', e);
            }

            if (!threadData) {
                try {
                    const { data } = await axiosClient.post('/chat/threads', { course_id: courseId });
                    threadData = data;
                } catch (e: any) {
                    console.error('Error creating thread:', e);
                    message.error('Không thể tạo cuộc trò chuyện. Vui lòng thử lại.');
                    setLoading(false);
                    return;
                }
            }

            setThread(threadData);

            // Join socket room
            if (socketRef.current) {
                socketRef.current.emit('join_thread', { thread_id: threadData.id });
            }

            // Load messages
            const { data: msgs } = await axiosClient.get(`/chat/threads/${threadData.id}/messages`);
            setMessages(msgs);
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Không thể khởi tạo chat');
        } finally {
            setLoading(false);
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleSendMessage = async () => {
        if (!thread || (!input.trim() && !uploading)) return;

        setSending(true);
        try {
            await axiosClient.post(`/chat/threads/${thread.id}/messages`, {
                content: input.trim()
            });
            setInput('');
        } catch (error: any) {
            message.error('Không thể gửi tin nhắn');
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

            setMessages(prev => [...prev, data]);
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

    // Check if courseId is valid
    if (!courseId || courseId === 0) {
        console.warn('CourseChatWidget: courseId is missing or invalid');
        return null;
    }

    // If controlled externally (header mode), don't show toggle button
    if (externalIsOpen !== undefined && !isOpen) {
        return null;
    }

    // Show toggle button only if not controlled externally
    if (!isOpen && externalIsOpen === undefined) {
        return (
            <div className="chat-toggle-wrapper">
                <Button
                    type="primary"
                    shape="circle"
                    size="large"
                    className="chat-toggle-btn"
                    onClick={() => {
                        console.log('Opening chat for course:', courseId, 'instructor:', instructorId);
                        if (!instructorId || instructorId === 0) {
                            message.warning('Khóa học này chưa có giảng viên được gán');
                            return;
                        }
                        setIsOpen(true);
                    }}
                    title="Chat với giảng viên"
                >
                    <MessageOutlined style={{ fontSize: 24 }} />
                </Button>
            </div>
        );
    }

    return (
        <Card className="course-chat-widget" title={
            <Space>
                <Avatar>{instructorName?.[0]?.toUpperCase()}</Avatar>
                <div>
                    <Text strong>Chat với giảng viên</Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 12 }}>{instructorName}</Text>
                </div>
            </Space>
        } extra={
            <Button
                type="text"
                icon={<CloseOutlined />}
                onClick={() => {
                    setIsOpen(false);
                    if (externalOnClose) externalOnClose();
                }}
            />
        }>
            {loading ? (
                <div className="chat-loading">
                    <Spin />
                </div>
            ) : (
                <>
                    <div className="chat-messages">
                        {messages.length === 0 ? (
                            <div className="chat-empty">
                                <Text type="secondary">Chưa có tin nhắn nào. Hãy bắt đầu cuộc trò chuyện!</Text>
                            </div>
                        ) : (
                            messages.map((msg) => {
                                const isMe = msg.sender_id === user?.id;
                                return (
                                    <div
                                        key={msg.id}
                                        className={`chat-message ${isMe ? 'message-sent' : 'message-received'}`}
                                    >
                                        <div className="message-content">
                                            {msg.image_url && (
                                                <div className="message-image">
                                                    <Image
                                                        src={getAssetUrl(msg.image_url)}
                                                        alt="Uploaded"
                                                        style={{ maxWidth: 300, borderRadius: 8 }}
                                                        preview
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

                    <div className="chat-input-area">
                        <div className="chat-input-toolbar">
                            <Button
                                type="text"
                                icon={<PictureOutlined />}
                                onClick={() => fileInputRef.current?.click()}
                                loading={uploading}
                            />
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={handleFileSelect}
                            />
                        </div>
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
                            className="chat-textarea"
                        />
                        <Button
                            type="primary"
                            icon={<SendOutlined />}
                            onClick={handleSendMessage}
                            loading={sending}
                            disabled={!input.trim() && !uploading}
                            className="chat-send-btn"
                        >
                            Gửi
                        </Button>
                    </div>
                </>
            )}
        </Card>
    );
};

export default CourseChatWidget;

