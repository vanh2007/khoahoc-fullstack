import React, { useState, useEffect } from 'react';
import {
    Card, List, Typography, Button, Empty, Tag, Space, Tabs,
    message, Popconfirm, Spin
} from 'antd';
import {
    BellOutlined, CheckCircleOutlined, InfoCircleOutlined,
    WarningOutlined, CloseCircleOutlined, DeleteOutlined,
    CheckOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import './NotificationsPage.css';

const { Title, Text } = Typography;

interface Notification {
    id: number;
    title: string;
    content: string;
    type: 'info' | 'success' | 'warning' | 'error';
    is_read: boolean;
    link?: string;
    created_at: string;
}

const NotificationsPage: React.FC = () => {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('all');
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        fetchNotifications();
    }, [page]);

    const fetchNotifications = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get(`/notifications?page=${page}&per_page=20`);
            setNotifications(data.notifications);
            setTotal(data.total);
        } catch (error) {
            message.error('Không thể tải thông báo');
        } finally {
            setLoading(false);
        }
    };

    const handleRead = async (id: number, link?: string) => {
        try {
            await axiosClient.put(`/notifications/read/${id}`);
            setNotifications(prev =>
                prev.map(n => n.id === id ? { ...n, is_read: true } : n)
            );
            if (link) {
                navigate(link);
            }
        } catch (error) {
            console.error('Error marking as read');
        }
    };

    const handleReadAll = async () => {
        try {
            await axiosClient.put('/notifications/read-all');
            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
            message.success('Đã đánh dấu tất cả là đã đọc');
        } catch (error) {
            message.error('Có lỗi xảy ra');
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await axiosClient.delete(`/notifications/${id}`);
            setNotifications(prev => prev.filter(n => n.id !== id));
            message.success('Đã xóa thông báo');
        } catch (error) {
            message.error('Có lỗi xảy ra');
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'success': return <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 28 }} />;
            case 'warning': return <WarningOutlined style={{ color: '#faad14', fontSize: 28 }} />;
            case 'error': return <CloseCircleOutlined style={{ color: '#f5222d', fontSize: 28 }} />;
            default: return <InfoCircleOutlined style={{ color: '#64748b', fontSize: 28 }} />;
        }
    };

    const getTypeTag = (type: string) => {
        const colors: Record<string, string> = {
            success: 'success',
            warning: 'warning',
            error: 'error',
            info: 'processing'
        };
        const labels: Record<string, string> = {
            success: 'Thành công',
            warning: 'Cảnh báo',
            error: 'Lỗi',
            info: 'Thông tin'
        };
        return <Tag color={colors[type] || 'default'}>{labels[type] || type}</Tag>;
    };

    const filteredNotifications = notifications.filter(n => {
        if (activeTab === 'unread') return !n.is_read;
        if (activeTab === 'read') return n.is_read;
        return true;
    });

    const unreadCount = notifications.filter(n => !n.is_read).length;

    return (
        <div className="notifications-page">
            <div className="page-header">
                <div>
                    <Title level={3}>
                        <BellOutlined /> Thông báo
                    </Title>
                    <Text type="secondary">
                        Bạn có {unreadCount} thông báo chưa đọc
                    </Text>
                </div>
                {unreadCount > 0 && (
                    <Button
                        icon={<CheckOutlined />}
                        onClick={handleReadAll}
                    >
                        Đánh dấu tất cả đã đọc
                    </Button>
                )}
            </div>

            <Card>
                <Tabs
                    activeKey={activeTab}
                    onChange={setActiveTab}
                    items={[
                        { key: 'all', label: `Tất cả (${total})` },
                        { key: 'unread', label: `Chưa đọc (${unreadCount})` },
                        { key: 'read', label: 'Đã đọc' }
                    ]}
                />

                {loading ? (
                    <div className="loading-container">
                        <Spin size="large" />
                    </div>
                ) : filteredNotifications.length === 0 ? (
                    <Empty description="Không có thông báo" />
                ) : (
                    <List
                        itemLayout="horizontal"
                        dataSource={filteredNotifications}
                        pagination={{
                            current: page,
                            total: total,
                            pageSize: 20,
                            onChange: setPage,
                            showSizeChanger: false
                        }}
                        renderItem={(item) => (
                            <List.Item
                                className={`notification-item ${!item.is_read ? 'unread' : ''}`}
                                actions={[
                                    !item.is_read && (
                                        <Button
                                            type="text"
                                            size="small"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleRead(item.id);
                                            }}
                                        >
                                            Đánh dấu đã đọc
                                        </Button>
                                    ),
                                    <Popconfirm
                                        title="Xóa thông báo này?"
                                        onConfirm={() => handleDelete(item.id)}
                                    >
                                        <Button
                                            type="text"
                                            size="small"
                                            danger
                                            icon={<DeleteOutlined />}
                                            onClick={(e) => e.stopPropagation()}
                                        />
                                    </Popconfirm>
                                ].filter(Boolean)}
                                onClick={() => handleRead(item.id, item.link)}
                                style={{ cursor: item.link ? 'pointer' : 'default' }}
                            >
                                <List.Item.Meta
                                    avatar={getIcon(item.type)}
                                    title={
                                        <Space>
                                            <Text strong={!item.is_read}>{item.title}</Text>
                                            {getTypeTag(item.type)}
                                            {!item.is_read && <Tag color="blue">Mới</Tag>}
                                        </Space>
                                    }
                                    description={
                                        <div>
                                            <Text style={{ display: 'block', marginBottom: 4 }}>
                                                {item.content}
                                            </Text>
                                            <Text type="secondary" style={{ fontSize: 12 }}>
                                                {new Date(item.created_at).toLocaleString('vi-VN')}
                                            </Text>
                                        </div>
                                    }
                                />
                            </List.Item>
                        )}
                    />
                )}
            </Card>
        </div>
    );
};

export default NotificationsPage;







