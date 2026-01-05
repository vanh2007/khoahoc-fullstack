import React, { useState, useEffect, useRef } from 'react';
import {
    Card, Row, Col, List, Avatar, Input, Button, Typography,
    Empty, Badge, message, Spin
} from 'antd';
import { SendOutlined, UserOutlined, CustomerServiceOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';
import { io, Socket } from 'socket.io-client';

const { Title, Text } = Typography;

const SupportChatPage: React.FC = () => {
    const [threads, setThreads] = useState<any[]>([]);
    const [selectedThread, setSelectedThread] = useState<any>(null);
    const [messages, setMessages] = useState<any[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [user, setUser] = useState<any>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (userStr) setUser(JSON.parse(userStr));

        // Initialize socket connection with JWT authentication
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

        // Set up global message listener
        const handleNewMessage = (message: any) => {
            setMessages(prev => {
                // Check if message already exists to avoid duplicates
                const exists = prev.some(m => m.id === message.id);
                if (exists) return prev;
                return [...prev, message];
            });
        };

        socketRef.current.on('new_message', handleNewMessage);

        return () => {
            socketRef.current?.off('new_message', handleNewMessage);
            socketRef.current?.disconnect();
        };
    }, []);

    useEffect(() => {
        fetchThreads();
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        if (selectedThread && socketRef.current) {
            // Join thread room
            socketRef.current.emit('join_thread', { thread_id: selectedThread.id });
            fetchMessages(selectedThread.id);
        }
        return () => {
            if (selectedThread && socketRef.current) {
                socketRef.current.emit('leave_thread', { thread_id: selectedThread.id });
            }
        };
    }, [selectedThread?.id]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const fetchThreads = async () => {
        try {
            const { data } = await axiosClient.get('/chat/threads');
            setThreads(data);
        } catch (error) {
            console.error('Failed to fetch threads');
        }
    };

    const fetchMessages = async (threadId: number) => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get(`/chat/threads/${threadId}/messages`);
            setMessages(data);
            // Refresh threads to update unread count (backend marks as read when fetching messages)
            fetchThreads();
        } catch (error) {
            message.error('Failed to load messages');
        } finally {
            setLoading(false);
        }
    };

    const createThread = async () => {
        try {
            const { data } = await axiosClient.post('/chat/threads', {});
            setThreads(prev => [data, ...prev]);
            setSelectedThread(data);
        } catch (error) {
            message.error('Failed to create chat');
        }
    };

    const sendMessage = async () => {
        if (!input.trim() || !selectedThread || sending) return;

        const content = input.trim();
        setInput('');
        setSending(true);

        try {
            await axiosClient.post(`/chat/threads/${selectedThread.id}/messages`, { content });
            // Message will come back via socket
        } catch (error) {
            message.error('Failed to send message');
            setInput(content);
        } finally {
            setSending(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    return (
        <div style={{ height: 'calc(100vh - 150px)' }}>
            <Row gutter={16} style={{ height: '100%' }}>
                {/* Thread List */}
                <Col xs={24} md={8} lg={6}>
                    <Card
                        title="Cuộc hội thoại"
                        style={{ height: '100%' }}
                        bodyStyle={{ padding: 0, overflow: 'auto', height: 'calc(100% - 56px)' }}
                        extra={
                            user?.role !== 'admin' && (
                                <Button type="primary" size="small" onClick={createThread}>
                                    Tạo mới
                                </Button>
                            )
                        }
                    >
                        <List
                            dataSource={threads}
                            renderItem={(thread) => (
                                <List.Item
                                    onClick={() => setSelectedThread(thread)}
                                    style={{
                                        cursor: 'pointer',
                                        padding: '12px 16px',
                                        background: selectedThread?.id === thread.id ? '#e6f7ff' : 'transparent',
                                        borderLeft: selectedThread?.id === thread.id ? '3px solid #64748b' : '3px solid transparent'
                                    }}
                                >
                                    <List.Item.Meta
                                        avatar={
                                            <Badge count={thread.unread_count} size="small">
                                                <Avatar icon={<UserOutlined />} style={{ background: '#64748b' }} />
                                            </Badge>
                                        }
                                        title={
                                            user?.role === 'admin'
                                                ? thread.student_username
                                                : 'Hỗ trợ'
                                        }
                                        description={
                                            <Text type="secondary" ellipsis style={{ fontSize: 12 }}>
                                                {thread.last_message || 'Chưa có tin nhắn'}
                                            </Text>
                                        }
                                    />
                                </List.Item>
                            )}
                            locale={{ emptyText: <Empty description="Chưa có cuộc hội thoại" /> }}
                        />
                    </Card>
                </Col>

                {/* Chat Area */}
                <Col xs={24} md={16} lg={18} style={{ height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
                    <Card
                        style={{ height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}
                        bodyStyle={{
                            flex: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            padding: 0,
                            overflow: 'hidden',
                            minHeight: 0
                        }}
                    >
                        {selectedThread ? (
                            <>
                                {/* Header */}
                                <div style={{
                                    padding: '12px 20px',
                                    borderBottom: '1px solid #f0f0f0',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 12,
                                    flexShrink: 0
                                }}>
                                    <Avatar icon={<CustomerServiceOutlined />} style={{ background: '#52c41a' }} />
                                    <div>
                                        <Title level={5} style={{ margin: 0 }}>
                                            {user?.role === 'admin' ? selectedThread.student_username : 'Hỗ trợ'}
                                        </Title>
                                        <Text type="secondary" style={{ fontSize: 12 }}>
                                            {selectedThread.staff_username ? `Đang hỗ trợ bởi ${selectedThread.staff_username}` : 'Đang chờ hỗ trợ...'}
                                        </Text>
                                    </div>
                                </div>

                                {/* Messages */}
                                <div style={{
                                    flex: 1,
                                    overflowY: 'auto',
                                    overflowX: 'hidden',
                                    padding: 20,
                                    background: '#f5f5f5',
                                    minHeight: 0
                                }}>
                                    {loading ? (
                                        <div style={{ textAlign: 'center', padding: 40 }}>
                                            <Spin />
                                        </div>
                                    ) : (
                                        <>
                                            {messages.map((msg) => (
                                                <div
                                                    key={msg.id}
                                                    style={{
                                                        display: 'flex',
                                                        justifyContent: msg.sender_id === user?.id ? 'flex-end' : 'flex-start',
                                                        marginBottom: 12
                                                    }}
                                                >
                                                    <div style={{
                                                        display: 'flex',
                                                        gap: 8,
                                                        flexDirection: msg.sender_id === user?.id ? 'row-reverse' : 'row',
                                                        alignItems: 'flex-end',
                                                        maxWidth: '70%'
                                                    }}>
                                                        <Avatar
                                                            size="small"
                                                            style={{
                                                                background: msg.sender_id === user?.id ? '#64748b' : '#52c41a'
                                                            }}
                                                        >
                                                            {msg.sender_username?.charAt(0).toUpperCase()}
                                                        </Avatar>
                                                        <div>
                                                            <Text style={{ fontSize: 11, color: '#999', marginBottom: 4, display: 'block' }}>
                                                                {msg.sender_username}
                                                            </Text>
                                                            <div style={{
                                                                background: msg.sender_id === user?.id ? '#64748b' : 'white',
                                                                color: msg.sender_id === user?.id ? 'white' : '#333',
                                                                padding: '10px 14px',
                                                                borderRadius: 12,
                                                                boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                                                            }}>
                                                                {msg.image_url && (
                                                                    <div style={{ marginBottom: msg.content ? 8 : 0 }}>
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
                                                                                cursor: 'pointer',
                                                                                display: 'block'
                                                                            }}
                                                                            onClick={() => {
                                                                                const imgUrl = getAssetUrl(msg.image_url);
                                                                                if (imgUrl) window.open(imgUrl, '_blank');
                                                                            }}
                                                                        />
                                                                    </div>
                                                                )}
                                                                {msg.content && (
                                                                    <div>{msg.content}</div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                            <div ref={messagesEndRef} />
                                        </>
                                    )}
                                </div>

                                {/* Input */}
                                <div style={{
                                    padding: 16,
                                    borderTop: '1px solid #f0f0f0',
                                    display: 'flex',
                                    gap: 12
                                }}>
                                    <Input
                                        value={input}
                                        onChange={(e) => setInput(e.target.value)}
                                        onKeyPress={handleKeyPress}
                                        placeholder="Nhập tin nhắn..."
                                        size="large"
                                        style={{ borderRadius: 20 }}
                                    />
                                    <Button
                                        type="primary"
                                        size="large"
                                        icon={<SendOutlined />}
                                        onClick={sendMessage}
                                        loading={sending}
                                        style={{
                                            background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                            border: 'none',
                                            borderRadius: 20
                                        }}
                                    />
                                </div>
                            </>
                        ) : (
                            <div style={{
                                flex: 1,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}>
                                <Empty
                                    description="Chọn một cuộc hội thoại hoặc tạo mới để bắt đầu"
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                />
                            </div>
                        )}
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default SupportChatPage;







