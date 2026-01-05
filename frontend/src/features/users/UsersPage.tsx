import React, { useEffect, useState } from 'react';
import { Table, Card, Tag, message, Button, Modal, Form, Input, Select, Popconfirm, Space } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const { Option } = Select;

const UsersPage: React.FC = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingUser, setEditingUser] = useState<any>(null);
    const [form] = Form.useForm();

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get('/users');
            setUsers(data);
        } catch (error) {
            message.error('Failed to fetch users');
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async (values: any) => {
        try {
            if (editingUser) {
                await axiosClient.put(`/users/${editingUser.id}`, values);
                message.success('User updated successfully');
            } else {
                await axiosClient.post('/users', values);
                message.success('User created successfully');
            }
            setIsModalVisible(false);
            form.resetFields();
            setEditingUser(null);
            fetchUsers();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Operation failed');
        }
    };

    const handleEdit = (user: any) => {
        setEditingUser(user);
        form.setFieldsValue({
            username: user.username,
            email: user.email,
            role: user.role,
        });
        setIsModalVisible(true);
    };

    const handleDelete = async (id: number) => {
        try {
            await axiosClient.delete(`/users/${id}`);
            message.success('User deleted');
            fetchUsers();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Failed to delete user');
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
            title: 'Username',
            dataIndex: 'username',
            key: 'username',
        },
        {
            title: 'Email',
            dataIndex: 'email',
            key: 'email',
        },
        {
            title: 'Role',
            dataIndex: 'role',
            key: 'role',
            render: (role: string) => {
                const color = role === 'admin' ? 'red' : role === 'instructor' ? 'blue' : 'green';
                return <Tag color={color}>{role.toUpperCase()}</Tag>;
            }
        },
        {
            title: 'Actions',
            key: 'actions',
            render: (_: any, record: any) => (
                <Space>
                    <Button icon={<EditOutlined />} size="small" onClick={() => handleEdit(record)} />
                    <Popconfirm title="Sure to delete?" onConfirm={() => handleDelete(record.id)}>
                        <Button danger icon={<DeleteOutlined />} size="small" />
                    </Popconfirm>
                </Space>
            )
        },
    ];

    return (
        <Card
            title="Users Management"
            extra={
                <Button type="primary" icon={<PlusOutlined />} onClick={() => {
                    setEditingUser(null);
                    form.resetFields();
                    setIsModalVisible(true);
                }}>
                    Add User
                </Button>
            }
        >
            <Table
                dataSource={users}
                columns={columns}
                rowKey="id"
                loading={loading}
                scroll={{ x: 'max-content', y: 'calc(100vh - 300px)' }}
            />

            <Modal
                title={editingUser ? 'Edit User' : 'Add New User'}
                open={isModalVisible}
                onCancel={() => {
                    setIsModalVisible(false);
                    setEditingUser(null);
                    form.resetFields();
                }}
                footer={null}
            >
                <Form form={form} layout="vertical" onFinish={handleCreate}>
                    <Form.Item name="username" label="Username" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="role" label="Role" rules={[{ required: true }]}>
                        <Select>
                            <Option value="student">Student</Option>
                            <Option value="instructor">Instructor</Option>
                            <Option value="admin">Admin</Option>
                        </Select>
                    </Form.Item>
                    {!editingUser && (
                        <Form.Item name="password" label="Password" rules={[{ required: true }]}>
                            <Input.Password />
                        </Form.Item>
                    )}
                    {editingUser && (
                        <Form.Item name="password" label="New Password (leave blank to keep current)">
                            <Input.Password />
                        </Form.Item>
                    )}
                    <Form.Item>
                        <Button type="primary" htmlType="submit" block>
                            {editingUser ? 'Update' : 'Create'}
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>
        </Card>
    );
};

export default UsersPage;







