import React, { useState, useEffect } from 'react';
import {
    Card, Table, Button, Modal, Form, Input, Switch, message,
    Popconfirm, Space, Tag, Typography, Image
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, BankOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const { Title, Text } = Typography;
const { TextArea } = Input;

interface AdminAccount {
    id: number;
    bank_name: string;
    account_number: string;
    account_holder: string;
    branch?: string;
    qr_code_url?: string;
    is_active: boolean;
    notes?: string;
}

const AdminAccountsPage: React.FC = () => {
    const [accounts, setAccounts] = useState<AdminAccount[]>([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingAccount, setEditingAccount] = useState<AdminAccount | null>(null);
    const [form] = Form.useForm();

    const fetchAccounts = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get('/admin-accounts/all');
            setAccounts(data);
        } catch (error) {
            message.error('Không thể tải danh sách tài khoản');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAccounts();
    }, []);

    const handleSubmit = async (values: any) => {
        try {
            if (editingAccount) {
                await axiosClient.put(`/admin-accounts/${editingAccount.id}`, values);
                message.success('Cập nhật tài khoản thành công');
            } else {
                await axiosClient.post('/admin-accounts', values);
                message.success('Thêm tài khoản thành công');
            }
            setModalVisible(false);
            form.resetFields();
            setEditingAccount(null);
            fetchAccounts();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await axiosClient.delete(`/admin-accounts/${id}`);
            message.success('Xóa tài khoản thành công');
            fetchAccounts();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Không thể xóa tài khoản');
        }
    };

    const openEditModal = (account: AdminAccount) => {
        setEditingAccount(account);
        form.setFieldsValue(account);
        setModalVisible(true);
    };

    const openAddModal = () => {
        setEditingAccount(null);
        form.resetFields();
        form.setFieldsValue({ is_active: true });
        setModalVisible(true);
    };

    const columns = [
        {
            title: 'ID',
            dataIndex: 'id',
            width: 60,
        },
        {
            title: 'Ngân hàng',
            dataIndex: 'bank_name',
            render: (text: string) => <Text strong>{text}</Text>
        },
        {
            title: 'Số tài khoản',
            dataIndex: 'account_number',
            render: (text: string) => <Text code>{text}</Text>
        },
        {
            title: 'Chủ tài khoản',
            dataIndex: 'account_holder',
        },
        {
            title: 'Chi nhánh',
            dataIndex: 'branch',
            render: (branch: string) => branch || '-'
        },
        {
            title: 'QR Code',
            dataIndex: 'qr_code_url',
            width: 100,
            render: (url: string) => url ? (
                <Image
                    src={url}
                    width={50}
                    height={50}
                    style={{ objectFit: 'cover', borderRadius: 4 }}
                    preview
                />
            ) : '-'
        },
        {
            title: 'Trạng thái',
            dataIndex: 'is_active',
            width: 100,
            render: (active: boolean) => (
                <Tag color={active ? 'green' : 'red'}>
                    {active ? 'Đang dùng' : 'Tắt'}
                </Tag>
            )
        },
        {
            title: 'Thao tác',
            width: 120,
            render: (_: any, record: AdminAccount) => (
                <Space>
                    <Button
                        type="text"
                        icon={<EditOutlined />}
                        onClick={() => openEditModal(record)}
                    />
                    <Popconfirm
                        title="Xóa tài khoản này?"
                        onConfirm={() => handleDelete(record.id)}
                        okText="Xóa"
                        cancelText="Hủy"
                    >
                        <Button type="text" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                </Space>
            )
        }
    ];

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
                <Title level={3} style={{ margin: 0 }}>
                    <BankOutlined style={{ marginRight: 8 }} />
                    Quản lý Tài khoản Thanh toán
                </Title>
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={openAddModal}
                    style={{ background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)', border: 'none' }}
                >
                    Thêm tài khoản
                </Button>
            </div>

            <Card>
                <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
                    Thông tin tài khoản này sẽ được hiển thị cho học viên khi họ mua khóa học. 
                    Chỉ có 1 tài khoản đang hoạt động (is_active = true) sẽ được hiển thị.
                </Text>
                <Table
                    columns={columns}
                    dataSource={accounts}
                    rowKey="id"
                    loading={loading}
                    scroll={{ x: 'max-content', y: 'calc(100vh - 350px)' }}
                    pagination={false}
                />
            </Card>

            <Modal
                title={editingAccount ? 'Sửa tài khoản' : 'Thêm tài khoản mới'}
                open={modalVisible}
                onCancel={() => {
                    setModalVisible(false);
                    setEditingAccount(null);
                    form.resetFields();
                }}
                footer={null}
                width={600}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSubmit}
                    initialValues={{ is_active: true }}
                >
                    <Form.Item
                        name="bank_name"
                        label="Tên ngân hàng"
                        rules={[{ required: true, message: 'Vui lòng nhập tên ngân hàng' }]}
                    >
                        <Input placeholder="VD: Vietcombank" />
                    </Form.Item>

                    <Form.Item
                        name="account_number"
                        label="Số tài khoản"
                        rules={[{ required: true, message: 'Vui lòng nhập số tài khoản' }]}
                    >
                        <Input placeholder="VD: 1234567890" />
                    </Form.Item>

                    <Form.Item
                        name="account_holder"
                        label="Chủ tài khoản"
                        rules={[{ required: true, message: 'Vui lòng nhập tên chủ tài khoản' }]}
                    >
                        <Input placeholder="VD: NGUYEN VAN A" />
                    </Form.Item>

                    <Form.Item
                        name="branch"
                        label="Chi nhánh"
                    >
                        <Input placeholder="VD: Chi nhánh Hà Nội" />
                    </Form.Item>

                    <Form.Item
                        name="qr_code_url"
                        label="URL ảnh QR Code"
                    >
                        <Input placeholder="https://example.com/qr-code.jpg" />
                    </Form.Item>

                    <Form.Item
                        name="notes"
                        label="Ghi chú"
                    >
                        <TextArea rows={3} placeholder="Ghi chú thêm về tài khoản..." />
                    </Form.Item>

                    <Form.Item name="is_active" label="Đang sử dụng" valuePropName="checked">
                        <Switch />
                    </Form.Item>

                    <Form.Item>
                        <Button
                            type="primary"
                            htmlType="submit"
                            block
                            style={{ background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)', border: 'none' }}
                        >
                            {editingAccount ? 'Cập nhật' : 'Thêm mới'}
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default AdminAccountsPage;


