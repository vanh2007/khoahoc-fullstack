import React, { useState, useEffect } from 'react';
import {
    Card, Rate, Button, Input, Typography, Avatar, List, Progress,
    message, Space, Empty, Modal, Form
} from 'antd';
import { UserOutlined, EditOutlined, DeleteOutlined, StarFilled } from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import './CourseRatings.css';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

interface CourseRatingsProps {
    courseId: number;
    canRate?: boolean; // Whether user can submit a rating
}

interface RatingSummary {
    average: number;
    total: number;
    distribution: Record<number, number>;
}

const CourseRatings: React.FC<CourseRatingsProps> = ({ courseId, canRate = false }) => {
    const [ratings, setRatings] = useState<any[]>([]);
    const [summary, setSummary] = useState<RatingSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [myRating, setMyRating] = useState<any>(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [form] = Form.useForm();

    useEffect(() => {
        fetchRatings();
        if (canRate) {
            fetchMyRating();
        }
    }, [courseId, canRate]);

    const fetchRatings = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get(`/ratings/course/${courseId}`);
            setRatings(data.ratings);
            setSummary(data.summary);
        } catch (error) {
            console.error('Failed to fetch ratings');
        } finally {
            setLoading(false);
        }
    };

    const fetchMyRating = async () => {
        try {
            const { data } = await axiosClient.get(`/ratings/course/${courseId}/my-rating`);
            setMyRating(data);
        } catch (error) {
            console.error('Failed to fetch my rating');
        }
    };

    const openRatingModal = () => {
        if (myRating) {
            form.setFieldsValue({
                stars: myRating.stars,
                review_text: myRating.review_text
            });
        } else {
            form.resetFields();
            form.setFieldsValue({ stars: 5 });
        }
        setModalVisible(true);
    };

    const handleSubmitRating = async (values: any) => {
        setSubmitting(true);
        try {
            await axiosClient.post(`/ratings/course/${courseId}`, values);
            message.success(myRating ? 'Đã cập nhật đánh giá!' : 'Đã gửi đánh giá!');
            setModalVisible(false);
            fetchRatings();
            fetchMyRating();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteRating = async () => {
        if (!myRating) return;

        Modal.confirm({
            title: 'Xác nhận xóa đánh giá?',
            onOk: async () => {
                try {
                    await axiosClient.delete(`/ratings/${myRating.id}`);
                    message.success('Đã xóa đánh giá');
                    setMyRating(null);
                    fetchRatings();
                } catch (error) {
                    message.error('Có lỗi xảy ra');
                }
            }
        });
    };

    const getPercentage = (stars: number) => {
        if (!summary || summary.total === 0) return 0;
        return Math.round((summary.distribution[stars] / summary.total) * 100);
    };

    return (
        <div className="course-ratings">
            {/* Summary Section */}
            {summary && summary.total > 0 && (
                <Card className="ratings-summary-card">
                    <div className="ratings-summary">
                        <div className="average-section">
                            <div className="average-number">{summary.average}</div>
                            <Rate disabled allowHalf value={summary.average} />
                            <Text type="secondary">{summary.total} đánh giá</Text>
                        </div>
                        <div className="distribution-section">
                            {[5, 4, 3, 2, 1].map(stars => (
                                <div key={stars} className="distribution-row">
                                    <span className="stars-label">
                                        {stars} <StarFilled style={{ color: '#fadb14', fontSize: 12 }} />
                                    </span>
                                    <Progress
                                        percent={getPercentage(stars)}
                                        showInfo={false}
                                        strokeColor="#fadb14"
                                        trailColor="#f0f0f0"
                                        size="small"
                                    />
                                    <span className="count-label">
                                        {summary.distribution[stars] || 0}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </Card>
            )}

            {/* Rate Button */}
            {canRate && (
                <Card className="rate-action-card">
                    {myRating ? (
                        <div className="my-rating-info">
                            <div>
                                <Text strong>Đánh giá của bạn: </Text>
                                <Rate disabled value={myRating.stars} />
                            </div>
                            <Space>
                                <Button icon={<EditOutlined />} onClick={openRatingModal}>
                                    Sửa đánh giá
                                </Button>
                                <Button icon={<DeleteOutlined />} danger onClick={handleDeleteRating}>
                                    Xóa
                                </Button>
                            </Space>
                        </div>
                    ) : (
                        <div className="rate-prompt">
                            <Text>Bạn đã học khóa này chưa? Hãy chia sẻ đánh giá của bạn!</Text>
                            <Button type="primary" onClick={openRatingModal}>
                                Viết đánh giá
                            </Button>
                        </div>
                    )}
                </Card>
            )}

            {/* Ratings List */}
            <div className="ratings-list">
                <Title level={5}>Đánh giá từ học viên ({summary?.total || 0})</Title>

                {ratings.length === 0 ? (
                    <Empty description="Chưa có đánh giá nào" />
                ) : (
                    <List
                        itemLayout="horizontal"
                        dataSource={ratings}
                        renderItem={(item: any) => (
                            <List.Item className="rating-item">
                                <List.Item.Meta
                                    avatar={
                                        <Avatar
                                            icon={<UserOutlined />}
                                            style={{ background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)' }}
                                        />
                                    }
                                    title={
                                        <div className="rating-header">
                                            <Text strong>{item.username}</Text>
                                            <Rate disabled value={item.stars} style={{ fontSize: 14 }} />
                                        </div>
                                    }
                                    description={
                                        <>
                                            {item.review_text && (
                                                <Paragraph className="review-text">
                                                    {item.review_text}
                                                </Paragraph>
                                            )}
                                            <Text type="secondary" style={{ fontSize: 12 }}>
                                                {new Date(item.created_at).toLocaleDateString('vi-VN')}
                                            </Text>
                                        </>
                                    }
                                />
                            </List.Item>
                        )}
                    />
                )}
            </div>

            {/* Rating Modal */}
            <Modal
                title={myRating ? 'Sửa đánh giá' : 'Viết đánh giá'}
                open={modalVisible}
                onCancel={() => setModalVisible(false)}
                footer={null}
            >
                <Form form={form} layout="vertical" onFinish={handleSubmitRating}>
                    <Form.Item
                        name="stars"
                        label="Số sao"
                        rules={[{ required: true, message: 'Vui lòng chọn số sao' }]}
                    >
                        <Rate style={{ fontSize: 32 }} />
                    </Form.Item>

                    <Form.Item
                        name="review_text"
                        label="Nhận xét (không bắt buộc)"
                    >
                        <TextArea
                            rows={4}
                            placeholder="Chia sẻ trải nghiệm của bạn với khóa học này..."
                            showCount
                            maxLength={500}
                        />
                    </Form.Item>

                    <Form.Item>
                        <Space>
                            <Button type="primary" htmlType="submit" loading={submitting}>
                                {myRating ? 'Cập nhật' : 'Gửi đánh giá'}
                            </Button>
                            <Button onClick={() => setModalVisible(false)}>Hủy</Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default CourseRatings;







