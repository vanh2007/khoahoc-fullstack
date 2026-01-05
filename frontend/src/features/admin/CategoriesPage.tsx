import React, { useState, useEffect } from 'react';
import {
    Card, Table, Button, Modal, Form, Input, Switch, ColorPicker,
    message, Popconfirm, Space, Tag, Typography, InputNumber
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const { Title, Text } = Typography;

interface Category {
    id: number;
    name: string;
    slug: string;
    description?: string;
    icon?: string;
    color?: string;
    sort_order: number;
    is_active: boolean;
    course_count: number;
}

const CategoriesPage: React.FC = () => {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [form] = Form.useForm();

    const fetchCategories = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get('/categories/all');
            setCategories(data);
        } catch (error) {
            message.error('Không thể tải danh mục');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    const handleSubmit = async (values: any) => {
        try {
            const payload = {
                ...values,
                color: typeof values.color === 'string' ? values.color : values.color?.toHexString()
            };

            if (editingCategory) {
                await axiosClient.put(`/categories/${editingCategory.id}`, payload);
                message.success('Cập nhật danh mục thành công');
            } else {
                await axiosClient.post('/categories', payload);
                message.success('Thêm danh mục thành công');
            }
            setModalVisible(false);
            form.resetFields();
            setEditingCategory(null);
            fetchCategories();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await axiosClient.delete(`/categories/${id}`);
            message.success('Xóa danh mục thành công');
            fetchCategories();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Không thể xóa danh mục');
        }
    };

    const openEditModal = (category: Category) => {
        setEditingCategory(category);
        form.setFieldsValue(category);
        setModalVisible(true);
    };

    const openAddModal = () => {
        setEditingCategory(null);
        form.resetFields();
        setModalVisible(true);
    };

    const columns = [
        {
            title: 'ID',
            dataIndex: 'id',
            width: 60,
        },
        {
            title: 'Biểu tượng',
            dataIndex: 'icon',
            width: 80,
            render: (icon: string) => <span style={{ fontSize: 24 }}>{icon || '📚'}</span>
        },
        {
            title: 'Tên danh mục',
            dataIndex: 'name',
            render: (name: string, record: Category) => (
                <div>
                    <Text strong>{name}</Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 12 }}>{record.slug}</Text>
                </div>
            )
        },
        {
            title: 'Màu sắc',
            dataIndex: 'color',
            width: 100,
            render: (color: string) => (
                <div style={{
                    width: 24,
                    height: 24,
                    background: color || '#64748b',
                    borderRadius: 4
                }} />
            )
        },
        {
            title: 'Số khóa học',
            dataIndex: 'course_count',
            width: 100,
            render: (count: number) => <Tag>{count}</Tag>
        },
        {
            title: 'Thứ tự',
            dataIndex: 'sort_order',
            width: 80,
        },
        {
            title: 'Trạng thái',
            dataIndex: 'is_active',
            width: 100,
            render: (active: boolean) => (
                <Tag color={active ? 'green' : 'red'}>
                    {active ? 'Hiện' : 'Ẩn'}
                </Tag>
            )
        },
        {
            title: 'Thao tác',
            width: 120,
            render: (_: any, record: Category) => (
                <Space>
                    <Button
                        type="text"
                        icon={<EditOutlined />}
                        onClick={() => openEditModal(record)}
                    />
                    <Popconfirm
                        title="Xóa danh mục này?"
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
                <Title level={3} style={{ margin: 0 }}>Quản lý Danh mục</Title>
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={openAddModal}
                    style={{ background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)', border: 'none' }}
                >
                    Thêm danh mục
                </Button>
            </div>

            <Card>
                <Table
                    columns={columns}
                    dataSource={categories}
                    rowKey="id"
                    loading={loading}
                    scroll={{ x: 'max-content', y: 'calc(100vh - 350px)' }}
                    pagination={false}
                />
            </Card>

            <Modal
                title={editingCategory ? 'Sửa danh mục' : 'Thêm danh mục mới'}
                open={modalVisible}
                onCancel={() => {
                    setModalVisible(false);
                    setEditingCategory(null);
                    form.resetFields();
                }}
                footer={null}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSubmit}
                    initialValues={{ is_active: true, sort_order: 0 }}
                >
                    <Form.Item
                        name="name"
                        label="Tên danh mục"
                        rules={[{ required: true, message: 'Vui lòng nhập tên' }]}
                    >
                        <Input placeholder="VD: Lập trình" />
                    </Form.Item>

                    <Form.Item name="description" label="Mô tả">
                        <Input.TextArea rows={2} placeholder="Mô tả ngắn về danh mục" />
                    </Form.Item>

                    <Form.Item name="icon" label="Biểu tượng (Emoji)">
                        <Input placeholder="VD: 💻" maxLength={2} style={{ width: 80 }} />
                    </Form.Item>

                    <Form.Item name="color" label="Màu sắc">
                        <ColorPicker defaultValue="#64748b" />
                    </Form.Item>

                    <Form.Item name="sort_order" label="Thứ tự hiển thị">
                        <InputNumber min={0} />
                    </Form.Item>

                    <Form.Item name="is_active" label="Hiển thị" valuePropName="checked">
                        <Switch />
                    </Form.Item>

                    <Form.Item>
                        <Button
                            type="primary"
                            htmlType="submit"
                            block
                            style={{ background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)', border: 'none' }}
                        >
                            {editingCategory ? 'Cập nhật' : 'Thêm mới'}
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default CategoriesPage;







