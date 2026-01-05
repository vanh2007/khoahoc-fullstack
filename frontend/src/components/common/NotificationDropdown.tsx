import React, { useState, useEffect } from 'react';
import { Badge, Dropdown, List, Typography, Button, Empty, Avatar, Space } from 'antd';
import { BellOutlined, CheckCircleOutlined, InfoCircleOutlined, WarningOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import './NotificationDropdown.css'; // We'll need some custom styles

const { Text } = Typography;

interface Notification {
    id: number;
    title: string;
    content: string;
    type: 'info' | 'success' | 'warning' | 'error';
    is_read: boolean;
    link?: string;
    created_at: string;
}

const NotificationDropdown: React.FC = () => {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);

    const fetchNotifications = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get('/notifications?per_page=5');
            setNotifications(data.notifications);
            setUnreadCount(data.unread_count);
        } catch (error) {
            console.error('Failed to fetch notifications', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
        // Poll for notifications every minute
        const interval = setInterval(fetchNotifications, 60000);
        return () => clearInterval(interval);
    }, []);

    const handleRead = async (id: number, link?: string) => {
        try {
            await axiosClient.put(`/notifications/read/${id}`);
            fetchNotifications(); // Refresh list
            if (link) {
                navigate(link);
                setOpen(false);
            }
        } catch (error) {
            console.error('Error marking as read', error);
        }
    };

    const handleReadAll = async () => {
        try {
            await axiosClient.put('/notifications/read-all');
            fetchNotifications();
        } catch (error) {
            console.error('Error marking all as read', error);
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'success': return <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 24 }} />;
            case 'warning': return <WarningOutlined style={{ color: '#faad14', fontSize: 24 }} />;
            case 'error': return <CloseCircleOutlined style={{ color: '#f5222d', fontSize: 24 }} />;
            default: return <InfoCircleOutlined style={{ color: '#64748b', fontSize: 24 }} />;
        }
    };

    const notificationMenu = (
        <div style={{
            width: 360,
            background: '#fff',
            boxShadow: '0 3px 6px -4px rgba(0,0,0,.12), 0 6px 16px 0 rgba(0,0,0,.08), 0 9px 28px 8px rgba(0,0,0,.05)',
            borderRadius: 8,
            overflow: 'hidden'
        }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text strong>Thông báo</Text>
                {unreadCount > 0 && (
                    <Button type="link" size="small" onClick={handleReadAll} style={{ padding: 0 }}>
                        Đánh dấu đã đọc tất cả
                    </Button>
                )}
            </div>

            <List
                dataSource={notifications}
                loading={loading}
                locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có thông báo nào" /> }}
                renderItem={(item) => (
                    <List.Item
                        className={`notification-item ${!item.is_read ? 'unread' : ''}`}
                        onClick={() => handleRead(item.id, item.link)}
                        style={{
                            padding: '12px 16px',
                            cursor: 'pointer',
                            background: item.is_read ? '#fff' : '#e6f7ff',
                            borderBottom: '1px solid #f0f0f0',
                            transition: 'background 0.3s'
                        }}
                    >
                        <List.Item.Meta
                            avatar={getIcon(item.type)}
                            title={
                                <Space>
                                    <Text strong={!item.is_read}>{item.title}</Text>
                                    {!item.is_read && <Badge status="processing" />}
                                </Space>
                            }
                            description={
                                <div>
                                    <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>{item.content}</div>
                                    <Text type="secondary" style={{ fontSize: 11 }}>{new Date(item.created_at).toLocaleString('vi-VN')}</Text>
                                </div>
                            }
                        />
                    </List.Item>
                )}
                style={{ maxHeight: 400, overflowY: 'auto' }}
            />

            <div style={{ padding: '8px 0', textAlign: 'center', borderTop: '1px solid #f0f0f0' }}>
                <Button type="link" size="small" onClick={() => { setOpen(false); navigate('/notifications'); }}>
                    Xem tất cả thông báo
                </Button>
            </div>
        </div>
    );

    return (
        <Dropdown
            popupRender={() => notificationMenu}
            trigger={['click']}
            open={open}
            onOpenChange={setOpen}
            placement="bottomRight"
        >
            <Badge count={unreadCount} overflowCount={99}>
                <Button
                    type="text"
                    icon={<BellOutlined style={{ fontSize: 20 }} />}
                    style={{ borderRadius: '50%', width: 40, height: 40 }}
                />
            </Badge>
        </Dropdown>
    );
};

export default NotificationDropdown;







