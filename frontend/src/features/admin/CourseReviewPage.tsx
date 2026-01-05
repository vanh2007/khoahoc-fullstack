import React, { useState, useEffect } from 'react';
import {
    Card, Table, Button, Modal, Input, message, Tag, Space, Typography,
    Descriptions, Image, Statistic, Row, Col
} from 'antd';
import { CheckOutlined, CloseOutlined, EyeOutlined, BookOutlined, UserOutlined, DollarOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

interface Course {
    id: number;
    title: string;
    description: string;
    price: number;
    instructor: string;
    category_name: string;
    image_url: string;
    status: string;
    created_at: string;
    section_count: number;
    lesson_count: number;
}

const CourseReviewPage: React.FC = () => {
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(false);
    const [previewModal, setPreviewModal] = useState(false);
    const [rejectModal, setRejectModal] = useState(false);
    const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
    const [rejectReason, setRejectReason] = useState('');

    const fetchPendingCourses = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get('/courses/pending');
            setCourses(data);
        } catch (error) {
            message.error('Không thể tải danh sách khóa học');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPendingCourses();
    }, []);

    const handleApprove = async (courseId: number) => {
        try {
            await axiosClient.post(`/courses/${courseId}/approve`);
            message.success('Đã duyệt và xuất bản khóa học');
            fetchPendingCourses();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        }
    };

    const handleReject = async () => {
        if (!selectedCourse) return;
        try {
            await axiosClient.post(`/courses/${selectedCourse.id}/reject`, { reason: rejectReason });
            message.success('Đã từ chối khóa học');
            setRejectModal(false);
            setRejectReason('');
            setSelectedCourse(null);
            fetchPendingCourses();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        }
    };

    const openRejectModal = (course: Course) => {
        setSelectedCourse(course);
        setRejectModal(true);
    };

    const openPreviewModal = (course: Course) => {
        setSelectedCourse(course);
        setPreviewModal(true);
    };

    const columns = [
        {
            title: 'Khóa học',
            dataIndex: 'title',
            render: (title: string, record: Course) => (
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <Image
                        src={getAssetUrl(record.image_url) || 'https://via.placeholder.com/60x40'}
                        alt={title}
                        width={60}
                        height={40}
                        style={{ borderRadius: 4, objectFit: 'cover' }}
                        preview={false}
                    />
                    <div>
                        <Text strong>{title}</Text>
                        <br />
                        <Text type="secondary" style={{ fontSize: 12 }}>{record.category_name || 'Chưa phân loại'}</Text>
                    </div>
                </div>
            )
        },
        {
            title: 'Giảng viên',
            dataIndex: 'instructor',
        },
        {
            title: 'Giá',
            dataIndex: 'price',
            render: (price: number) => `${price?.toLocaleString() || 0}đ`
        },
        {
            title: 'Nội dung',
            render: (_: any, record: Course) => (
                <Text type="secondary">
                    {record.section_count} chương, {record.lesson_count} bài
                </Text>
            )
        },
        {
            title: 'Ngày gửi',
            dataIndex: 'created_at',
            render: (date: string) => new Date(date).toLocaleDateString('vi-VN')
        },
        {
            title: 'Thao tác',
            width: 200,
            render: (_: any, record: Course) => (
                <Space>
                    <Button
                        type="text"
                        icon={<EyeOutlined />}
                        onClick={() => openPreviewModal(record)}
                    />
                    <Button
                        type="primary"
                        icon={<CheckOutlined />}
                        onClick={() => handleApprove(record.id)}
                        style={{ background: '#52c41a', borderColor: '#52c41a' }}
                    >
                        Duyệt
                    </Button>
                    <Button
                        danger
                        icon={<CloseOutlined />}
                        onClick={() => openRejectModal(record)}
                    >
                        Từ chối
                    </Button>
                </Space>
            )
        }
    ];

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
                <Title level={3} style={{ margin: 0 }}>
                    <BookOutlined style={{ marginRight: 8 }} />
                    Duyệt Khóa Học
                </Title>
                <Tag color="orange" style={{ fontSize: 14, padding: '4px 12px' }}>
                    {courses.length} khóa học đang chờ duyệt
                </Tag>
            </div>

            <Card>
                <Table
                    columns={columns}
                    dataSource={courses}
                    rowKey="id"
                    loading={loading}
                    scroll={{ x: 'max-content', y: 'calc(100vh - 350px)' }}
                    pagination={false}
                    locale={{ emptyText: 'Không có khóa học nào cần duyệt 🎉' }}
                />
            </Card>

            {/* Preview Modal */}
            <Modal
                title="Xem trước khóa học"
                open={previewModal}
                onCancel={() => setPreviewModal(false)}
                footer={[
                    <Button key="close" onClick={() => setPreviewModal(false)}>Đóng</Button>,
                    <Button key="reject" danger onClick={() => {
                        setPreviewModal(false);
                        openRejectModal(selectedCourse!);
                    }}>Từ chối</Button>,
                    <Button key="approve" type="primary" style={{ background: '#52c41a' }}
                        onClick={() => {
                            handleApprove(selectedCourse!.id);
                            setPreviewModal(false);
                        }}>
                        Duyệt & Xuất bản
                    </Button>
                ]}
                width={700}
            >
                {selectedCourse && (
                    <>
                        <Image
                            src={getAssetUrl(selectedCourse.image_url) || 'https://via.placeholder.com/600x200'}
                            alt={selectedCourse.title}
                            style={{ width: '100%', height: 200, objectFit: 'cover', borderRadius: 8, marginBottom: 16 }}
                            preview={false}
                        />
                        <Title level={4}>{selectedCourse.title}</Title>
                        <Paragraph type="secondary">{selectedCourse.description}</Paragraph>

                        <Row gutter={16} style={{ marginTop: 16 }}>
                            <Col span={8}>
                                <Statistic
                                    title="Giảng viên"
                                    value={selectedCourse.instructor}
                                    prefix={<UserOutlined />}
                                />
                            </Col>
                            <Col span={8}>
                                <Statistic
                                    title="Giá"
                                    value={selectedCourse.price?.toLocaleString() || 0}
                                    suffix="đ"
                                    prefix={<DollarOutlined />}
                                />
                            </Col>
                            <Col span={8}>
                                <Statistic
                                    title="Nội dung"
                                    value={`${selectedCourse.section_count} chương`}
                                    prefix={<BookOutlined />}
                                />
                            </Col>
                        </Row>
                    </>
                )}
            </Modal>

            {/* Reject Modal */}
            <Modal
                title="Từ chối khóa học"
                open={rejectModal}
                onCancel={() => {
                    setRejectModal(false);
                    setRejectReason('');
                }}
                onOk={handleReject}
                okText="Xác nhận từ chối"
                okButtonProps={{ danger: true }}
                cancelText="Hủy"
            >
                <Text>Lý do từ chối khóa học "{selectedCourse?.title}":</Text>
                <TextArea
                    rows={4}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="VD: Nội dung chưa đầy đủ, cần bổ sung video bài giảng..."
                    style={{ marginTop: 12 }}
                />
            </Modal>
        </div>
    );
};

export default CourseReviewPage;







