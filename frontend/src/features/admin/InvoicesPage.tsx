import React, { useState, useEffect } from 'react';
import {
    Card, Table, Tag, Button, Typography, Space, Select,
    message, Modal, Descriptions, Popconfirm, Statistic, Row, Col
} from 'antd';
import {
    FileTextOutlined, SearchOutlined, DollarOutlined,
    RollbackOutlined, EyeOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import './InvoicesPage.css';

const { Title, Text } = Typography;
const { Option } = Select;

const InvoicesPage: React.FC = () => {
    const [invoices, setInvoices] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState<any>(null);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
    const [filter, setFilter] = useState({ status: '', search: '' });
    const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
    const [detailsVisible, setDetailsVisible] = useState(false);

    useEffect(() => {
        fetchInvoices();
        fetchStats();
    }, [pagination.current, filter.status]);

    const fetchInvoices = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: pagination.current.toString(),
                per_page: pagination.pageSize.toString(),
            });
            if (filter.status) params.append('status', filter.status);

            const { data } = await axiosClient.get(`/invoices?${params}`);
            setInvoices(data.invoices);
            setPagination(prev => ({ ...prev, total: data.total }));
        } catch (error) {
            message.error('Không thể tải danh sách hóa đơn');
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const { data } = await axiosClient.get('/invoices/stats');
            setStats(data);
        } catch (error) {
            console.error('Failed to fetch stats');
        }
    };

    const handleRefund = async (invoiceId: number) => {
        try {
            await axiosClient.post(`/invoices/${invoiceId}/refund`);
            message.success('Hoàn tiền thành công');
            fetchInvoices();
            fetchStats();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        }
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0
        }).format(value);
    };

    const columns = [
        {
            title: 'Mã hóa đơn',
            dataIndex: 'invoice_number',
            key: 'invoice_number',
            render: (text: string) => (
                <Text strong copyable style={{ fontFamily: 'monospace' }}>
                    {text}
                </Text>
            )
        },
        {
            title: 'Khách hàng',
            key: 'customer',
            render: (_: any, record: any) => (
                <div>
                    <Text strong>{record.username}</Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 12 }}>{record.user_email}</Text>
                </div>
            )
        },
        {
            title: 'Khóa học',
            dataIndex: 'course_title',
            key: 'course_title',
            ellipsis: true,
        },
        {
            title: 'Số tiền',
            dataIndex: 'amount',
            key: 'amount',
            render: (amount: number, record: any) => (
                <div>
                    <Text strong style={{ color: '#52c41a' }}>
                        {formatCurrency(amount)}
                    </Text>
                    {record.discount_amount > 0 && (
                        <>
                            <br />
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                Giảm: {formatCurrency(record.discount_amount)}
                            </Text>
                        </>
                    )}
                </div>
            )
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => (
                <Tag color={status === 'paid' ? 'success' : status === 'refunded' ? 'warning' : 'default'}>
                    {status === 'paid' ? 'Đã thanh toán' : status === 'refunded' ? 'Đã hoàn tiền' : status}
                </Tag>
            )
        },
        {
            title: 'Ngày tạo',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (date: string) => new Date(date).toLocaleDateString('vi-VN')
        },
        {
            title: 'Hành động',
            key: 'actions',
            render: (_: any, record: any) => (
                <Space>
                    <Button
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => {
                            setSelectedInvoice(record);
                            setDetailsVisible(true);
                        }}
                    >
                        Chi tiết
                    </Button>
                    {record.status === 'paid' && (
                        <Popconfirm
                            title="Xác nhận hoàn tiền?"
                            description="Đồng nghĩa với việc hủy đăng ký khóa học của người dùng."
                            onConfirm={() => handleRefund(record.id)}
                        >
                            <Button size="small" icon={<RollbackOutlined />} danger>
                                Hoàn tiền
                            </Button>
                        </Popconfirm>
                    )}
                </Space>
            )
        }
    ];

    return (
        <div className="invoices-page">
            <div className="page-header">
                <Title level={3}>Quản lý Hóa đơn</Title>
            </div>

            {/* Stats */}
            {stats && (
                <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                    <Col xs={24} sm={8}>
                        <Card className="stat-card">
                            <Statistic
                                title="Tổng hóa đơn"
                                value={stats.total_invoices}
                                prefix={<FileTextOutlined />}
                            />
                        </Card>
                    </Col>
                    <Col xs={24} sm={8}>
                        <Card className="stat-card success">
                            <Statistic
                                title="Tổng doanh thu"
                                value={stats.total_revenue}
                                formatter={(value) => formatCurrency(Number(value))}
                                prefix={<DollarOutlined />}
                            />
                        </Card>
                    </Col>
                    <Col xs={24} sm={8}>
                        <Card className="stat-card warning">
                            <Statistic
                                title="Đã hoàn tiền"
                                value={stats.refunded_amount}
                                formatter={(value) => formatCurrency(Number(value))}
                                prefix={<RollbackOutlined />}
                            />
                        </Card>
                    </Col>
                </Row>
            )}

            {/* Filters */}
            <Card className="filter-card" style={{ marginBottom: 16 }}>
                <Space wrap>
                    <Select
                        placeholder="Trạng thái"
                        allowClear
                        style={{ width: 150 }}
                        onChange={(value) => setFilter(prev => ({ ...prev, status: value || '' }))}
                    >
                        <Option value="paid">Đã thanh toán</Option>
                        <Option value="refunded">Đã hoàn tiền</Option>
                    </Select>
                    <Button type="primary" icon={<SearchOutlined />} onClick={fetchInvoices}>
                        Tìm kiếm
                    </Button>
                </Space>
            </Card>

            {/* Table */}
            <Card>
                <Table
                    columns={columns}
                    dataSource={invoices}
                    rowKey="id"
                    loading={loading}
                    scroll={{ x: 'max-content', y: 'calc(100vh - 450px)' }}
                    tableLayout="auto"
                    pagination={{
                        ...pagination,
                        showSizeChanger: true,
                        showTotal: (total) => `Tổng ${total} hóa đơn`,
                        onChange: (page, pageSize) => setPagination({ ...pagination, current: page, pageSize })
                    }}
                />
            </Card>

            {/* Invoice Details Modal */}
            <Modal
                title="Chi tiết hóa đơn"
                open={detailsVisible}
                onCancel={() => setDetailsVisible(false)}
                footer={[
                    <Button key="close" onClick={() => setDetailsVisible(false)}>
                        Đóng
                    </Button>
                ]}
                width={600}
            >
                {selectedInvoice && (
                    <Descriptions bordered column={1}>
                        <Descriptions.Item label="Mã hóa đơn">
                            <Text strong copyable>{selectedInvoice.invoice_number}</Text>
                        </Descriptions.Item>
                        <Descriptions.Item label="Khách hàng">
                            {selectedInvoice.username} ({selectedInvoice.user_email})
                        </Descriptions.Item>
                        <Descriptions.Item label="Khóa học">
                            {selectedInvoice.course_title}
                        </Descriptions.Item>
                        <Descriptions.Item label="Giảng viên">
                            {selectedInvoice.instructor_name || 'N/A'}
                        </Descriptions.Item>
                        <Descriptions.Item label="Giá gốc">
                            {formatCurrency(selectedInvoice.original_amount || selectedInvoice.amount)}
                        </Descriptions.Item>
                        <Descriptions.Item label="Giảm giá">
                            {formatCurrency(selectedInvoice.discount_amount || 0)}
                        </Descriptions.Item>
                        <Descriptions.Item label="Thành tiền">
                            <Text strong style={{ color: '#52c41a', fontSize: 18 }}>
                                {formatCurrency(selectedInvoice.amount)}
                            </Text>
                        </Descriptions.Item>
                        <Descriptions.Item label="Phương thức">
                            {selectedInvoice.payment_method || 'Bank Transfer'}
                        </Descriptions.Item>
                        <Descriptions.Item label="Trạng thái">
                            <Tag color={selectedInvoice.status === 'paid' ? 'success' : 'warning'}>
                                {selectedInvoice.status === 'paid' ? 'Đã thanh toán' : 'Đã hoàn tiền'}
                            </Tag>
                        </Descriptions.Item>
                        <Descriptions.Item label="Ngày tạo">
                            {new Date(selectedInvoice.created_at).toLocaleString('vi-VN')}
                        </Descriptions.Item>
                    </Descriptions>
                )}
            </Modal>
        </div>
    );
};

export default InvoicesPage;







