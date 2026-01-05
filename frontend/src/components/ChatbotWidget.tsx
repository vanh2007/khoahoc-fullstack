import React, { useState, useRef, useEffect } from 'react';
import { Button, Input, Card, Typography, Avatar, Spin } from 'antd';
import { MessageOutlined, CloseOutlined, SendOutlined, RobotOutlined, UserOutlined } from '@ant-design/icons';
import axiosClient from '../api/axiosClient';

const { Text } = Typography;

interface Message {
    role: 'user' | 'bot';
    content: string;
}

const ChatbotWidget: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    // Check authentication
    const token = localStorage.getItem('token');

    if (!token) {
        return null;
    }

    const [messages, setMessages] = useState<Message[]>([
        { role: 'bot', content: 'Xin chào! Tôi là trợ lý AI của EduOnline. Tôi có thể giúp gì cho bạn?' }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const sendMessage = async () => {
        if (!input.trim() || loading) return;

        const userMessage = input.trim();
        setInput('');
        setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
        setLoading(true);

        try {
            const history = messages.map(m => ({ role: m.role === 'user' ? 'user' : 'model', content: m.content }));
            const { data } = await axiosClient.post('/gemini/chat', {
                message: userMessage,
                history
            });

            setMessages(prev => [...prev, { role: 'bot', content: data.reply }]);
        } catch (error: any) {
            setMessages(prev => [...prev, {
                role: 'bot',
                content: error.response?.data?.error || 'Xin lỗi, tôi không thể trả lời lúc này. Vui lòng thử lại sau.'
            }]);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    return (
        <>
            {/* Chat Button */}
            <Button
                type="primary"
                shape="circle"
                size="large"
                icon={isOpen ? <CloseOutlined /> : <MessageOutlined />}
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    position: 'fixed',
                    bottom: 24,
                    right: 24,
                    width: 60,
                    height: 60,
                    zIndex: 1000,
                    background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                    border: 'none',
                    boxShadow: '0 4px 20px rgba(102, 126, 234, 0.4)',
                    fontSize: 24
                }}
            />

            {/* Chat Window */}
            {isOpen && (
                <Card
                    style={{
                        position: 'fixed',
                        bottom: 100,
                        right: 24,
                        width: 380,
                        height: 500,
                        zIndex: 999,
                        borderRadius: 16,
                        boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden'
                    }}
                    bodyStyle={{
                        padding: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        height: '100%'
                    }}
                >
                    {/* Header */}
                    <div style={{
                        background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                        padding: '16px 20px',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12
                    }}>
                        <Avatar icon={<RobotOutlined />} style={{ background: 'rgba(255,255,255,0.2)' }} />
                        <div>
                            <Text strong style={{ color: 'white', display: 'block' }}>EduBot</Text>
                            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>
                                Trợ lý AI • Luôn sẵn sàng
                            </Text>
                        </div>
                    </div>

                    {/* Messages */}
                    <div style={{
                        flex: 1,
                        overflowY: 'auto',
                        padding: 16,
                        background: '#f5f5f5'
                    }}>
                        {messages.map((msg, i) => (
                            <div
                                key={i}
                                style={{
                                    display: 'flex',
                                    justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                                    marginBottom: 12
                                }}
                            >
                                <div style={{
                                    display: 'flex',
                                    gap: 8,
                                    flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                                    alignItems: 'flex-end',
                                    maxWidth: '80%'
                                }}>
                                    <Avatar
                                        size="small"
                                        icon={msg.role === 'user' ? <UserOutlined /> : <RobotOutlined />}
                                        style={{
                                            background: msg.role === 'user' ? '#64748b' : '#52c41a',
                                            flexShrink: 0
                                        }}
                                    />
                                    <div style={{
                                        background: msg.role === 'user' ? '#64748b' : 'white',
                                        color: msg.role === 'user' ? 'white' : '#333',
                                        padding: '10px 14px',
                                        borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                                        boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                                        whiteSpace: 'pre-wrap',
                                        wordBreak: 'break-word'
                                    }}>
                                        {msg.content}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <Avatar size="small" icon={<RobotOutlined />} style={{ background: '#52c41a' }} />
                                <div style={{
                                    background: 'white',
                                    padding: '10px 14px',
                                    borderRadius: '16px 16px 16px 4px',
                                    boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                                }}>
                                    <Spin size="small" />
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input */}
                    <div style={{
                        padding: 12,
                        borderTop: '1px solid #e8e8e8',
                        background: 'white',
                        display: 'flex',
                        gap: 8
                    }}>
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Nhập tin nhắn..."
                            disabled={loading}
                            style={{ borderRadius: 20 }}
                        />
                        <Button
                            type="primary"
                            icon={<SendOutlined />}
                            onClick={sendMessage}
                            loading={loading}
                            style={{
                                background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                border: 'none',
                                borderRadius: 20
                            }}
                        />
                    </div>
                </Card>
            )}
        </>
    );
};

export default ChatbotWidget;







