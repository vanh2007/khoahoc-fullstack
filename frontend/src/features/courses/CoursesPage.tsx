import React, { useState, useEffect } from 'react';
import {
    Table, Button, Modal, Form, Input, InputNumber, Select, Upload,
    message, Space, Tag, Popconfirm, Card, Typography, Switch, Tabs
} from 'antd';
import {
    PlusOutlined, EditOutlined, DeleteOutlined, UploadOutlined,
    EyeOutlined, EyeInvisibleOutlined, PlayCircleOutlined, CheckCircleOutlined, CloseCircleOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';
import CurriculumBuilder from './CurriculumBuilder';
import StudentList from './StudentList';
import QuizManager from './components/QuizManager';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const levels = ['Beginner', 'Intermediate', 'Advanced'];

const CoursesPage: React.FC = () => {
    const [courses, setCourses] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingCourse, setEditingCourse] = useState<any>(null);
    const [form] = Form.useForm();
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [activeTab, setActiveTab] = useState('basic');

    const fetchCourses = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get('/courses');
            setCourses(data);
        } catch (error) {
            message.error('Failed to load courses');
        } finally {
            setLoading(false);
        }
    };

    const fetchCategories = async () => {
        try {
            const { data } = await axiosClient.get('/categories');
            setCategories(data);
        } catch (error) {
            console.error('Failed to load categories');
        }
    };

    useEffect(() => {
        fetchCourses();
        fetchCategories();
    }, []);

    const openModal = (course?: any) => {
        setEditingCourse(course || null);
        setImageFile(null);
        setVideoFile(null);
        setActiveTab('basic'); // Reset tab

        if (course) {
            form.setFieldsValue({
                ...course,
                category_id: course.category_id, // Use category_id
                is_published: course.is_published
            });
        } else {
            form.resetFields();
        }
        setModalVisible(true);
    };

    const handleSubmit = async (values: any) => {
        setSubmitting(true);
        try {
            const formData = new FormData();

            // Add all form fields
            Object.keys(values).forEach(key => {
                if (values[key] !== undefined && values[key] !== null) {
                    formData.append(key, values[key].toString());
                }
            });

            // Add files if selected
            if (imageFile) {
                formData.append('image', imageFile);
            }
            if (videoFile) {
                formData.append('video', videoFile);
            }

            if (editingCourse) {
                await axiosClient.put(`/courses/${editingCourse.id}`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                message.success('Cập nhật khóa học thành công!');
            } else {
                await axiosClient.post('/courses', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                message.success('Tạo khóa học thành công!');
            }

            setModalVisible(false);
            fetchCourses();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Failed to save course');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await axiosClient.delete(`/courses/${id}`);
            message.success('Đã xóa khóa học');
            fetchCourses();
        } catch (error) {
            message.error('Failed to delete course');
        }
    };

    const handlePublish = async (id: number) => {
        try {
            const { data } = await axiosClient.post(`/courses/${id}/publish`);
            message.success(data.message);
            fetchCourses();
        } catch (error) {
            message.error('Failed to update publish status');
        }
    };

    const handleToggleVisibility = async (id: number, currentStatus: boolean) => {
        try {
            const { data } = await axiosClient.post(`/courses/${id}/toggle-visibility`);
            message.success(data.message);
            fetchCourses();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Không thể thay đổi trạng thái hiển thị');
        }
    };

    const columns = [
        {
            title: 'Hình ảnh',
            dataIndex: 'image_url',
            key: 'image_url',
            width: 100,
            render: (url: string) => url ? (
                <img
                    src={getAssetUrl(url) || undefined}
                    alt="Course"
                    style={{ width: 80, height: 50, objectFit: 'cover', borderRadius: 4 }}
                />
            ) : (
                <div style={{
                    width: 80, height: 50, background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                    borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                    <PlayCircleOutlined style={{ color: 'white', fontSize: 20 }} />
                </div>
            )
        },
        {
            title: 'Tiêu đề',
            dataIndex: 'title',
            key: 'title',
            render: (text: string, record: any) => (
                <div>
                    <Text strong>{text}</Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        {record.category_name || 'Chưa phân loại'}
                    </Text>
                </div>
            )
        },
        {
            title: 'Giá',
            dataIndex: 'price',
            key: 'price',
            width: 120,
            render: (price: number, record: any) => (
                <div>
                    <Text strong style={{ color: '#f5222d' }}>
                        {price > 0 ? `${price.toLocaleString()}đ` : 'Miễn phí'}
                    </Text>
                    {record.original_price > price && (
                        <><br /><Text delete type="secondary">{record.original_price.toLocaleString()}đ</Text></>
                    )}
                </div>
            )
        },
        {
            title: 'Level',
            dataIndex: 'level',
            key: 'level',
            width: 100,
            render: (level: string) => (
                <Tag color={level === 'Beginner' ? 'green' : level === 'Intermediate' ? 'blue' : 'red'}>
                    {level}
                </Tag>
            )
        },
        {
            title: 'Trạng thái',
            key: 'status',
            width: 220,
            render: (_: any, record: any) => (
                <Space orientation="vertical" size={8} style={{ width: '100%' }}>
                    <Tag color={
                        record.status === 'approved' ? 'green' :
                            record.status === 'rejected' ? 'red' :
                                record.status === 'pending' ? 'orange' : 'default'
                    }>
                        {record.status === 'approved' ? 'Đã duyệt' :
                            record.status === 'rejected' ? 'Bị từ chối' :
                                record.status === 'pending' ? 'Chờ duyệt' : 'Chưa gửi duyệt'}
                    </Tag>
                    {record.status === 'approved' && (
                        <>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <Switch
                                    checked={record.is_published}
                                    onChange={() => handleToggleVisibility(record.id, record.is_published)}
                                    checkedChildren={<EyeOutlined />}
                                    unCheckedChildren={<EyeInvisibleOutlined />}
                                    style={{ minWidth: 50 }}
                                />
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                    {record.is_published ? 'Đang hiển thị' : 'Đang ẩn'}
                                </Text>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <Switch
                                    checked={record.is_active !== false}
                                    onChange={async (checked) => {
                                        try {
                                            const { data } = await axiosClient.post(`/courses/${record.id}/toggle-active`);
                                            message.success(data.message);
                                            fetchCourses();
                                        } catch (error: any) {
                                            message.error(error.response?.data?.error || 'Không thể thay đổi trạng thái');
                                        }
                                    }}
                                    checkedChildren="✓"
                                    unCheckedChildren="✗"
                                    style={{ minWidth: 50 }}
                                />
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                    {record.is_active !== false ? 'Hoạt động' : 'Vô hiệu hóa'}
                                </Text>
                            </div>
                        </>
                    )}
                    {record.status === 'rejected' && record.reject_reason && (
                        <div style={{ marginTop: 4 }}>
                            <Text type="danger" style={{ fontSize: 11 }}>
                                <strong>Lý do từ chối:</strong> {record.reject_reason}
                            </Text>
                        </div>
                    )}
                </Space>
            )
        },
        {
            title: 'Hành động',
            key: 'actions',
            width: 150,
            render: (_: any, record: any) => (
                <Space>
                    <Button
                        type="primary"
                        icon={<EditOutlined />}
                        size="small"
                        onClick={() => openModal(record)}
                    />
                    <Popconfirm
                        title="Xác nhận xóa khóa học này?"
                        onConfirm={() => handleDelete(record.id)}
                    >
                        <Button danger icon={<DeleteOutlined />} size="small" />
                    </Popconfirm>
                    {record.status === 'draft' ? (
                        <Button
                            size="small"
                            type="primary"
                            style={{ background: '#faad14', borderColor: '#faad14' }}
                            onClick={async () => {
                                try {
                                    await axiosClient.post(`/courses/${record.id}/submit`);
                                    message.success('Đã gửi duyệt');
                                    fetchCourses();
                                } catch (e: any) {
                                    message.error(e.response?.data?.error || 'Lỗi');
                                }
                            }}
                        >
                            Gửi duyệt
                        </Button>
                    ) : record.status === 'rejected' ? (
                        <Button
                            size="small"
                            type="primary"
                            style={{ background: '#1890ff', borderColor: '#1890ff' }}
                            onClick={async () => {
                                try {
                                    // First update to clear reject reason, then submit
                                    await axiosClient.post(`/courses/${record.id}/submit`);
                                    message.success('Đã gửi lại để duyệt');
                                    fetchCourses();
                                } catch (e: any) {
                                    message.error(e.response?.data?.error || 'Lỗi');
                                }
                            }}
                        >
                            Sửa và gửi lại
                        </Button>
                    ) : null}
                </Space>
            )
        },
    ];

    return (
        <div>
            <Card style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <Title level={4} style={{ margin: 0 }}>Quản lý Khóa học</Title>
                        <Text type="secondary">Tạo và quản lý các khóa học của bạn</Text>
                    </div>
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={() => openModal()}
                        style={{
                            background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                            border: 'none'
                        }}
                    >
                        Tạo khóa học mới
                    </Button>
                </div>
            </Card>

            <Card>
                <Table
                    columns={columns}
                    dataSource={courses}
                    rowKey="id"
                    loading={loading}
                    scroll={{ x: 'max-content', y: 'calc(100vh - 350px)' }}
                />
            </Card>

            <Modal
                title={editingCourse ? `Chỉnh sửa: ${editingCourse.title}` : 'Tạo khóa học mới'}
                open={modalVisible}
                onCancel={() => setModalVisible(false)}
                footer={null}
                width={1000} // Widen modal for curriculum
                style={{ top: 20 }}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSubmit}
                >
                    <Tabs
                        activeKey={activeTab}
                        onChange={setActiveTab}
                        items={[
                            {
                                key: 'basic',
                                label: 'Thông tin chung',
                                children: (
                                    <>
                                        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
                                            <div>
                                                <Form.Item
                                                    name="title"
                                                    label="Tiêu đề khóa học"
                                                    rules={[{ required: true, message: 'Vui lòng nhập tiêu đề' }]}
                                                >
                                                    <Input placeholder="VD: Khóa học Lập trình Web từ A-Z" />
                                                </Form.Item>

                                                <Form.Item name="description" label="Mô tả ngắn">
                                                    <TextArea rows={3} placeholder="Mô tả ngắn gọn..." />
                                                </Form.Item>

                                                <Form.Item name="content" label="Giới thiệu chi tiết">
                                                    <TextArea rows={6} placeholder="Nội dung chi tiết..." />
                                                </Form.Item>
                                            </div>
                                            <div>
                                                <Form.Item name="category_id" label="Danh mục" rules={[{ required: true, message: 'Chọn danh mục' }]}>
                                                    <Select placeholder="Chọn danh mục">
                                                        {categories.map(cat => (
                                                            <Option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</Option>
                                                        ))}
                                                    </Select>
                                                </Form.Item>

                                                <Form.Item name="level" label="Trình độ">
                                                    <Select placeholder="Chọn trình độ">
                                                        {levels.map(level => (
                                                            <Option key={level} value={level}>{level}</Option>
                                                        ))}
                                                    </Select>
                                                </Form.Item>

                                                <Form.Item name="duration" label="Thời lượng (dự kiến)">
                                                    <Input placeholder="VD: 20 giờ" />
                                                </Form.Item>

                                                {/* Removed is_published switch from here */}
                                            </div>
                                        </div>

                                        <div style={{ textAlign: 'right', marginTop: 16 }}>
                                            <Button type="primary" htmlType="submit" loading={submitting}>
                                                {editingCourse ? 'Lưu thông tin' : 'Tạo khóa học'}
                                            </Button>
                                        </div>
                                    </>
                                )
                            },
                            {
                                key: 'status',
                                label: 'Trạng thái',
                                disabled: !editingCourse,
                                children: editingCourse ? (
                                    <>
                                        <Card style={{ marginBottom: 16 }}>
                                            <Space orientation="vertical" style={{ width: '100%' }} size="large">
                                                <div>
                                                    <Text strong>Trạng thái hiện tại: </Text>
                                                    <Tag color={
                                                        editingCourse.status === 'approved' ? 'green' :
                                                        editingCourse.status === 'rejected' ? 'red' :
                                                        editingCourse.status === 'pending' ? 'orange' : 'default'
                                                    }>
                                                        {editingCourse.status === 'approved' ? 'Đã duyệt' :
                                                            editingCourse.status === 'rejected' ? 'Bị từ chối' :
                                                            editingCourse.status === 'pending' ? 'Chờ duyệt' : 'Chưa gửi duyệt'}
                                                    </Tag>
                                                </div>
                                                
                                                {editingCourse.status === 'approved' && (
                                                    <>
                                                        <div style={{ padding: '12px', background: '#f5f5f5', borderRadius: 6, marginBottom: 12 }}>
                                                            <div style={{ marginBottom: 8 }}>
                                                                <Text strong>Hiển thị khóa học (is_published): </Text>
                                                                <Switch
                                                                    checked={editingCourse.is_published}
                                                                    onChange={(checked) => {
                                                                        handleToggleVisibility(editingCourse.id, !checked);
                                                                    }}
                                                                    checkedChildren={<EyeOutlined />}
                                                                    unCheckedChildren={<EyeInvisibleOutlined />}
                                                                />
                                                                <Text type={editingCourse.is_published ? 'success' : 'secondary'} style={{ marginLeft: 8 }}>
                                                                    {editingCourse.is_published ? 'Đang hiển thị' : 'Đang ẩn'}
                                                                </Text>
                                                            </div>
                                                            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
                                                                <strong>Chức năng:</strong> Ẩn/hiện khóa học trên trang web. Khi ẩn, khóa học không xuất hiện trong danh sách công khai nhưng vẫn có thể truy cập qua link trực tiếp (nếu đã đăng ký).
                                                            </Text>
                                                        </div>
                                                        
                                                        <div style={{ padding: '12px', background: '#fff7e6', borderRadius: 6, border: '1px solid #ffd591' }}>
                                                            <div style={{ marginBottom: 8 }}>
                                                                <Text strong>Trạng thái hoạt động (is_active): </Text>
                                                                <Switch
                                                                    checked={editingCourse.is_active !== false}
                                                                    onChange={async (checked) => {
                                                                        try {
                                                                            const { data } = await axiosClient.post(`/courses/${editingCourse.id}/toggle-active`);
                                                                            message.success(data.message);
                                                                            fetchCourses();
                                                                            setEditingCourse({ ...editingCourse, is_active: checked });
                                                                        } catch (error: any) {
                                                                            message.error(error.response?.data?.error || 'Không thể thay đổi trạng thái');
                                                                        }
                                                                    }}
                                                                    checkedChildren="✓"
                                                                    unCheckedChildren="✗"
                                                                />
                                                                <Text type={editingCourse.is_active !== false ? 'success' : 'danger'} style={{ marginLeft: 8 }}>
                                                                    {editingCourse.is_active !== false ? 'Đang hoạt động' : 'Đã vô hiệu hóa'}
                                                                </Text>
                                                            </div>
                                                            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
                                                                <strong>Chức năng:</strong> Bật/tắt hoàn toàn khóa học. Khi vô hiệu hóa, khóa học sẽ:
                                                                <ul style={{ marginTop: 4, marginBottom: 0, paddingLeft: 20 }}>
                                                                    <li>Không hiển thị trên website</li>
                                                                    <li>Không thể mua/đăng ký</li>
                                                                    <li>Không thể học (kể cả đã đăng ký trước)</li>
                                                                    <li>Không thể làm quiz</li>
                                                                </ul>
                                                            </Text>
                                                        </div>
                                                        
                                                        <div style={{ padding: '12px', background: '#e6f7ff', borderRadius: 6, border: '1px solid #91d5ff' }}>
                                                            <Text strong style={{ display: 'block', marginBottom: 8 }}>📌 Sự khác biệt:</Text>
                                                            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
                                                                • <strong>Đang ẩn (is_published = false):</strong> Chỉ ẩn khỏi danh sách công khai, nhưng học viên đã đăng ký vẫn có thể học.
                                                                <br />
                                                                • <strong>Vô hiệu hóa (is_active = false):</strong> Tắt hoàn toàn khóa học, không ai có thể truy cập hoặc sử dụng.
                                                            </Text>
                                                        </div>
                                                    </>
                                                )}
                                                
                                                {editingCourse.status === 'rejected' && editingCourse.reject_reason && (
                                                    <div>
                                                        <Text strong type="danger">Lý do từ chối: </Text>
                                                        <Text type="danger">{editingCourse.reject_reason}</Text>
                                                    </div>
                                                )}
                                                
                                                {(editingCourse.status === 'draft' || editingCourse.status === 'rejected') && (
                                                    <Button
                                                        type="primary"
                                                        onClick={async () => {
                                                            try {
                                                                await axiosClient.post(`/courses/${editingCourse.id}/submit`);
                                                                message.success('Đã gửi duyệt');
                                                                fetchCourses();
                                                                setModalVisible(false);
                                                            } catch (e: any) {
                                                                message.error(e.response?.data?.error || 'Lỗi');
                                                            }
                                                        }}
                                                    >
                                                        Gửi duyệt
                                                    </Button>
                                                )}
                                            </Space>
                                        </Card>
                                    </>
                                ) : null
                            },
                            {
                                key: 'pricing',
                                label: 'Giá & Media',
                                disabled: !editingCourse, // Disable if creating new
                                children: (
                                    <>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                                            <Form.Item name="price" label="Giá bán (VND)">
                                                <InputNumber
                                                    style={{ width: '100%' }}
                                                    min={0}
                                                    step={10000}
                                                    formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                                    placeholder="0 = Miễn phí"
                                                />
                                            </Form.Item>

                                            <Form.Item name="original_price" label="Giá gốc (VND)">
                                                <InputNumber
                                                    style={{ width: '100%' }}
                                                    min={0}
                                                    step={10000}
                                                    formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                                    placeholder="Để trống nếu không có"
                                                />
                                            </Form.Item>
                                        </div>

                                        <Form.Item label="Ảnh bìa khóa học">
                                            <Upload
                                                accept="image/*"
                                                maxCount={1}
                                                beforeUpload={(file) => {
                                                    setImageFile(file);
                                                    return false;
                                                }}
                                                onRemove={() => setImageFile(null)}
                                            >
                                                <Button icon={<UploadOutlined />}>Chọn ảnh</Button>
                                            </Upload>
                                            {editingCourse?.image_url && !imageFile && (
                                                <Text type="secondary" style={{ fontSize: 12 }}>
                                                    Đã có ảnh. Upload ảnh mới để thay thế.
                                                </Text>
                                            )}
                                        </Form.Item>

                                        <Form.Item name="image_url" label="Hoặc nhập URL ảnh">
                                            <Input placeholder="https://example.com/image.jpg" />
                                        </Form.Item>

                                        <Form.Item label="Video giới thiệu">
                                            <Upload
                                                accept="video/*"
                                                maxCount={1}
                                                beforeUpload={(file) => {
                                                    setVideoFile(file);
                                                    return false;
                                                }}
                                                onRemove={() => setVideoFile(null)}
                                            >
                                                <Button icon={<UploadOutlined />}>Chọn video</Button>
                                            </Upload>
                                            {editingCourse?.video_url && !videoFile && (
                                                <Text type="secondary" style={{ fontSize: 12 }}>
                                                    Đã có video. Upload video mới để thay thế.
                                                </Text>
                                            )}
                                        </Form.Item>

                                        <Form.Item name="video_url" label="Hoặc nhập URL video (YouTube, Vimeo...)">
                                            <Input placeholder="https://youtube.com/watch?v=..." />
                                        </Form.Item>

                                        <div style={{ textAlign: 'right', marginTop: 16 }}>
                                            <Button type="primary" htmlType="submit" loading={submitting}>
                                                Lưu thay đổi
                                            </Button>
                                        </div>
                                    </>
                                )
                            },
                            {
                                key: 'curriculum',
                                label: 'Nội dung khóa học',
                                disabled: !editingCourse,
                                children: editingCourse ? <CurriculumBuilder courseId={editingCourse.id} /> : null
                            },
                            {
                                key: 'students',
                                label: 'Học viên',
                                disabled: !editingCourse,
                                children: editingCourse ? <StudentList courseId={editingCourse.id} /> : null
                            },
                            {
                                key: 'quizzes',
                                label: 'Bài kiểm tra',
                                disabled: !editingCourse,
                                children: editingCourse ? <QuizManager courseId={editingCourse.id} /> : null
                            }
                        ]}
                    />
                </Form>
            </Modal>
        </div>
    );
};

export default CoursesPage;







