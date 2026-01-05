import React, { useEffect, useState } from 'react';
import { Table, Card, Tag, message, Button, Space, Modal, Image, Popconfirm } from 'antd';
import { CheckOutlined, CloseOutlined, EyeOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const PurchaseRequests: React.FC = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(false);
    const [previewUrl, setPreviewUrl] = useState('');

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get('/purchases');
            setRequests(data);
        } catch (error) {
            message.error('Failed to fetch requests');
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (id: number) => {
        try {
            await axiosClient.post(`/purchases/${id}/approve`);
            message.success('Đã duyệt và kích hoạt khóa học!');
            fetchRequests();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Lỗi');
        }
    };

    const handleReject = async (id: number) => {
        try {
            await axiosClient.post(`/purchases/${id}/reject`);
            message.success('Đã từ chối yêu cầu');
            fetchRequests();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Lỗi');
        }
    };

    const columns = [
        {
            title: 'ID',
            dataIndex: 'id',
            key: 'id',
            width: 60,
        },
        {
            title: 'Học viên',
            dataIndex: 'username',
            key: 'username',
        },
        {
            title: 'Khóa học',
            dataIndex: 'course_title',
            key: 'course_title',
        },
        {
            title: 'Giá',
            dataIndex: 'course_price',
            key: 'course_price',
            render: (price: number) => `${price?.toLocaleString()}đ`,
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => {
                const color = status === 'approved' ? 'green' : status === 'rejected' ? 'red' : 'orange';
                const text = status === 'approved' ? 'Đã duyệt' : status === 'rejected' ? 'Từ chối' : 'Chờ duyệt';
                return <Tag color={color}>{text}</Tag>;
            }
        },
        {
            title: 'Bill CK',
            key: 'payment_proof',
            render: (_: any, record: any) => (
                record.payment_proof ? (
                    <Button icon={<EyeOutlined />} size="small" onClick={() => setPreviewUrl(record.payment_proof)}>
                        Xem
                    </Button>
                ) : '-'
            )
        },
        {
            title: 'Ngày gửi',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (text: string) => new Date(text).toLocaleString('vi-VN'),
        },
        {
            title: 'Thao tác',
            key: 'actions',
            render: (_: any, record: any) => (
                record.status === 'pending' ? (
                    <Space>
                        <Popconfirm title="Duyệt yêu cầu này?" onConfirm={() => handleApprove(record.id)}>
                            <Button type="primary" icon={<CheckOutlined />} size="small">Duyệt</Button>
                        </Popconfirm>
                        <Popconfirm title="Từ chối yêu cầu này?" onConfirm={() => handleReject(record.id)}>
                            <Button danger icon={<CloseOutlined />} size="small">Từ chối</Button>
                        </Popconfirm>
                    </Space>
                ) : '-'
            )
        },
    ];

    return (
        <Card title="Yêu Cầu Mua Khóa Học">
            <Table
                dataSource={requests}
                columns={columns}
                rowKey="id"
                loading={loading}
                scroll={{ x: 'max-content', y: 'calc(100vh - 300px)' }}
            />

            <Modal
                title="Bill chuyển khoản"
                open={!!previewUrl}
                onCancel={() => setPreviewUrl('')}
                footer={null}
                width={600}
            >
                <Image src={previewUrl} style={{ width: '100%' }} />
                <div style={{ marginTop: 16 }}>
                    <a href={previewUrl} target="_blank" rel="noopener noreferrer">Mở link gốc</a>
                </div>
            </Modal>
        </Card>
    );
};

export default PurchaseRequests;







