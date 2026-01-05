import React, { useState, useEffect } from 'react';
import {
    Table, Button, Modal, Form, Input, Card, Typography, Tag, Space,
    Popconfirm, message, Switch, Tooltip, Statistic, Row, Col
} from 'antd';
import {
    PlusOutlined, DeleteOutlined, ReloadOutlined, CheckCircleOutlined,
    CloseCircleOutlined, ExclamationCircleOutlined, KeyOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const { Title, Text } = Typography;

const GeminiKeysPage: React.FC = () => {
    const [keys, setKeys] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [form] = Form.useForm();
    const [submitting, setSubmitting] = useState(false);
    const [testingId, setTestingId] = useState<number | null>(null);

    const fetchKeys = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get('/gemini/keys');
            setKeys(data);
        } catch (error) {
            message.error('Failed to load API keys');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchKeys();
    }, []);

    const handleAdd = async (values: any) => {
        setSubmitting(true);
        try {
            await axiosClient.post('/gemini/keys', values);
            message.success('API key added successfully');
            setModalVisible(false);
            form.resetFields();
            fetchKeys();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Failed to add key');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await axiosClient.delete(`/gemini/keys/${id}`);
            message.success('API key deleted');
            fetchKeys();
        } catch (error) {
            message.error('Failed to delete key');
        }
    };

    const handleToggle = async (id: number) => {
        try {
            const { data } = await axiosClient.post(`/gemini/keys/${id}/toggle`);
            message.success(data.message);
            fetchKeys();
        } catch (error) {
            message.error('Failed to toggle key');
        }
    };

    const handleTest = async (id: number) => {
        setTestingId(id);
        try {
            const { data } = await axiosClient.post(`/gemini/keys/${id}/test`);
            if (data.error) {
                message.warning(data.error);
            } else {
                message.success(data.message);
            }
            fetchKeys();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Test failed');
        } finally {
            setTestingId(null);
        }
    };

    const getStatusTag = (status: string) => {
        switch (status) {
            case 'active':
                return <Tag icon={<CheckCircleOutlined />} color="success">Active</Tag>;
            case 'rate_limited':
                return <Tag icon={<ExclamationCircleOutlined />} color="warning">Rate Limited</Tag>;
            case 'invalid':
                return <Tag icon={<CloseCircleOutlined />} color="error">Invalid</Tag>;
            case 'disabled':
                return <Tag color="default">Disabled</Tag>;
            default:
                return <Tag>{status}</Tag>;
        }
    };

    const activeCount = keys.filter(k => k.status === 'active').length;
    const totalUsage = keys.reduce((sum, k) => sum + k.usage_count, 0);

    const columns = [
        {
            title: 'API Key',
            dataIndex: 'key_value',
            key: 'key_value',
            render: (key: string) => (
                <Text code style={{ fontSize: 12 }}>{key}</Text>
            )
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            render: (status: string, record: any) => (
                <Space>
                    {getStatusTag(status)}
                    <Switch
                        size="small"
                        checked={status === 'active'}
                        onChange={() => handleToggle(record.id)}
                    />
                </Space>
            )
        },
        {
            title: 'Usage',
            dataIndex: 'usage_count',
            key: 'usage_count',
            sorter: (a: any, b: any) => a.usage_count - b.usage_count,
        },
        {
            title: 'Fails',
            dataIndex: 'fail_count',
            key: 'fail_count',
            render: (count: number) => count > 0 ? <Tag color="red">{count}</Tag> : count
        },
        {
            title: 'Last Used',
            dataIndex: 'last_used_at',
            key: 'last_used_at',
            render: (date: string) => date ? new Date(date).toLocaleString('vi-VN') : '-'
        },
        {
            title: 'Last Error',
            dataIndex: 'last_error',
            key: 'last_error',
            width: 200,
            render: (error: string) => error ? (
                <Tooltip title={error}>
                    <Text type="danger" ellipsis style={{ maxWidth: 180 }}>{error}</Text>
                </Tooltip>
            ) : '-'
        },
        {
            title: 'Actions',
            key: 'actions',
            width: 120,
            render: (_: any, record: any) => (
                <Space>
                    <Tooltip title="Test API Key">
                        <Button
                            icon={<ReloadOutlined spin={testingId === record.id} />}
                            size="small"
                            onClick={() => handleTest(record.id)}
                            loading={testingId === record.id}
                        />
                    </Tooltip>
                    <Popconfirm
                        title="Delete this API key?"
                        onConfirm={() => handleDelete(record.id)}
                    >
                        <Button danger icon={<DeleteOutlined />} size="small" />
                    </Popconfirm>
                </Space>
            )
        },
    ];

    return (
        <div>
            <Card style={{ marginBottom: 16 }}>
                <Row gutter={24}>
                    <Col span={6}>
                        <Statistic
                            title="Total Keys"
                            value={keys.length}
                            prefix={<KeyOutlined />}
                        />
                    </Col>
                    <Col span={6}>
                        <Statistic
                            title="Active Keys"
                            value={activeCount}
                            valueStyle={{ color: '#52c41a' }}
                        />
                    </Col>
                    <Col span={6}>
                        <Statistic
                            title="Total Usage"
                            value={totalUsage}
                        />
                    </Col>
                    <Col span={6} style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => setModalVisible(true)}
                            style={{
                                background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                border: 'none'
                            }}
                        >
                            Add API Key
                        </Button>
                    </Col>
                </Row>
            </Card>

            <Card>
                <Title level={4}>Gemini API Keys</Title>
                <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
                    Quản lý các API key của Gemini cho chatbot. Key sẽ được xoay vòng tự động.
                </Text>
                <Table
                    columns={columns}
                    dataSource={keys}
                    rowKey="id"
                    loading={loading}
                    scroll={{ x: 'max-content', y: 'calc(100vh - 450px)' }}
                    pagination={{ pageSize: 10 }}
                />
            </Card>

            <Modal
                title="Add Gemini API Key"
                open={modalVisible}
                onCancel={() => setModalVisible(false)}
                footer={null}
            >
                <Form form={form} layout="vertical" onFinish={handleAdd}>
                    <Form.Item
                        name="key_value"
                        label="API Key"
                        rules={[{ required: true, message: 'Vui lòng nhập API key' }]}
                        extra={
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                Lấy API key từ: <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer">
                                    Google AI Studio
                                </a>
                            </Text>
                        }
                    >
                        <Input.Password
                            placeholder="AIzaSy..."
                            size="large"
                        />
                    </Form.Item>

                    <div style={{ textAlign: 'right' }}>
                        <Space>
                            <Button onClick={() => setModalVisible(false)}>Cancel</Button>
                            <Button
                                type="primary"
                                htmlType="submit"
                                loading={submitting}
                            >
                                Add Key
                            </Button>
                        </Space>
                    </div>
                </Form>
            </Modal>
        </div>
    );
};

export default GeminiKeysPage;







