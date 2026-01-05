import React, { useState, useEffect } from 'react';
import {
    Card, Table, Button, Modal, Tag, Typography, Space, message,
    Popconfirm, Descriptions, Statistic, Row, Col
} from 'antd';
import {
    MailOutlined, EyeOutlined, DeleteOutlined, CheckCircleOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import './ContactsPage.css';

const { Title, Text } = Typography;

interface Contact {
    id: number;
    name: string;
    email: string;
    subject?: string;
    message: string;
    is_read: boolean;
    created_at: string;
}

const ContactsPage: React.FC = () => {
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
    const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
    const [detailsVisible, setDetailsVisible] = useState(false);

    useEffect(() => {
        fetchContacts();
    }, [pagination.current]);

    const fetchContacts = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: pagination.current.toString(),
                per_page: pagination.pageSize.toString(),
            });

            const { data } = await axiosClient.get(`/contact?${params}`);
            setContacts(data.contacts);
            setPagination(prev => ({ ...prev, total: data.total }));
        } catch (error) {
            message.error('Không thể tải danh sách liên hệ');
        } finally {
            setLoading(false);
        }
    };

    const handleMarkAsRead = async (id: number) => {
        try {
            await axiosClient.post(`/contact/${id}/read`);
            message.success('Đã đánh dấu đã đọc');
            fetchContacts();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await axiosClient.delete(`/contact/${id}`);
            message.success('Đã xóa tin nhắn');
            fetchContacts();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        }
    };

    const openDetails = (contact: Contact) => {
        setSelectedContact(contact);
        setDetailsVisible(true);
        // Auto mark as read when viewing
        if (!contact.is_read) {
            handleMarkAsRead(contact.id);
        }
    };

    const unreadCount = contacts.filter(c => !c.is_read).length;
    const totalCount = contacts.length;

    const columns = [
        {
            title: 'Người gửi',
            key: 'sender',
            render: (_: any, record: Contact) => (
                <div>
                    <Text strong>{record.name}</Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 12 }}>{record.email}</Text>
                </div>
            )
        },
        {
            title: 'Chủ đề',
            dataIndex: 'subject',
            key: 'subject',
            render: (subject: string) => subject || <Text type="secondary">(Không có chủ đề)</Text>
        },
        {
            title: 'Nội dung',
            dataIndex: 'message',
            key: 'message',
            ellipsis: true,
            render: (text: string) => (
                <Text ellipsis={{ tooltip: text }} style={{ maxWidth: 300 }}>
                    {text}
                </Text>
            )
        },
        {
            title: 'Trạng thái',
            dataIndex: 'is_read',
            key: 'is_read',
            width: 100,
            render: (isRead: boolean) => (
                <Tag color={isRead ? 'green' : 'orange'}>
                    {isRead ? 'Đã đọc' : 'Chưa đọc'}
                </Tag>
            )
        },
        {
            title: 'Ngày gửi',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (date: string) => new Date(date).toLocaleString('vi-VN')
        },
        {
            title: 'Hành động',
            key: 'actions',
            width: 150,
            render: (_: any, record: Contact) => (
                <Space>
                    <Button
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => openDetails(record)}
                    >
                        Xem
                    </Button>
                    {!record.is_read && (
                        <Button
                            size="small"
                            icon={<CheckCircleOutlined />}
                            onClick={() => handleMarkAsRead(record.id)}
                        >
                            Đã đọc
                        </Button>
                    )}
                    <Popconfirm
                        title="Xóa tin nhắn này?"
                        onConfirm={() => handleDelete(record.id)}
                    >
                        <Button size="small" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                </Space>
            )
        }
    ];

    return (
        <div className="contacts-page">
            <div className="page-header">
                <Title level={3}>
                    <MailOutlined style={{ marginRight: 8 }} />
                    Quản lý Liên hệ
                </Title>
            </div>

            {/* Stats */}
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                <Col xs={24} sm={8}>
                    <Card className="stat-card">
                        <Statistic
                            title="Tổng tin nhắn"
                            value={pagination.total}
                            prefix={<MailOutlined />}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={8}>
                    <Card className="stat-card warning">
                        <Statistic
                            title="Chưa đọc"
                            value={unreadCount}
                            valueStyle={{ color: '#faad14' }}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={8}>
                    <Card className="stat-card success">
                        <Statistic
                            title="Đã đọc"
                            value={pagination.total - unreadCount}
                            valueStyle={{ color: '#52c41a' }}
                        />
                    </Card>
                </Col>
            </Row>

            {/* Table */}
            <Card>
                <Table
                    columns={columns}
                    dataSource={contacts}
                    rowKey="id"
                    loading={loading}
                    scroll={{ x: 'max-content', y: 'calc(100vh - 450px)' }}
                    pagination={{
                        ...pagination,
                        showSizeChanger: true,
                        showTotal: (total) => `Tổng ${total} tin nhắn`,
                        onChange: (page, pageSize) => setPagination({ ...pagination, current: page, pageSize })
                    }}
                />
            </Card>

            {/* Details Modal */}
            <Modal
                title="Chi tiết tin nhắn"
                open={detailsVisible}
                onCancel={() => setDetailsVisible(false)}
                footer={[
                    <Button key="close" onClick={() => setDetailsVisible(false)}>
                        Đóng
                    </Button>
                ]}
                width={600}
            >
                {selectedContact && (
                    <Descriptions bordered column={1}>
                        <Descriptions.Item label="Người gửi">
                            <Text strong>{selectedContact.name}</Text>
                        </Descriptions.Item>
                        <Descriptions.Item label="Email">
                            <Text copyable>{selectedContact.email}</Text>
                        </Descriptions.Item>
                        <Descriptions.Item label="Chủ đề">
                            {selectedContact.subject || <Text type="secondary">(Không có chủ đề)</Text>}
                        </Descriptions.Item>
                        <Descriptions.Item label="Nội dung">
                            <div style={{
                                background: '#f5f5f5',
                                padding: 12,
                                borderRadius: 4,
                                whiteSpace: 'pre-wrap',
                                maxHeight: 300,
                                overflow: 'auto'
                            }}>
                                {selectedContact.message}
                            </div>
                        </Descriptions.Item>
                        <Descriptions.Item label="Ngày gửi">
                            {new Date(selectedContact.created_at).toLocaleString('vi-VN')}
                        </Descriptions.Item>
                        <Descriptions.Item label="Trạng thái">
                            <Tag color={selectedContact.is_read ? 'green' : 'orange'}>
                                {selectedContact.is_read ? 'Đã đọc' : 'Chưa đọc'}
                            </Tag>
                        </Descriptions.Item>
                    </Descriptions>
                )}
            </Modal>
        </div>
    );
};

export default ContactsPage;


