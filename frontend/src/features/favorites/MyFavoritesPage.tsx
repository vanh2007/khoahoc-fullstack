import React, { useEffect, useState } from 'react';
import { Typography, Row, Col, Card, Tag, Rate, Spin, Empty, Button, message, Pagination } from 'antd';
import { BookOutlined, ClockCircleOutlined, UserOutlined, PlayCircleOutlined, HeartFilled } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';

const { Title, Text } = Typography;

const MyFavoritesPage: React.FC = () => {
    const navigate = useNavigate();
    const [favorites, setFavorites] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(12);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        fetchFavorites();
    }, [currentPage, pageSize]);

    const fetchFavorites = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: currentPage.toString(),
                per_page: pageSize.toString(),
            });
            const { data } = await axiosClient.get(`/favorites?${params}`);
            setFavorites(data.favorites.map((fav: any) => fav.course).filter(Boolean));
            setTotal(data.total);
        } catch (error: any) {
            if (error.response?.status !== 401) {
                message.error('Không thể tải danh sách yêu thích');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleRemoveFavorite = async (courseId: number) => {
        try {
            await axiosClient.delete(`/favorites/${courseId}`);
            message.success('Đã xóa khỏi yêu thích');
            fetchFavorites();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        }
    };

    const containerStyle = { maxWidth: 1200, margin: '0 auto', padding: '0 24px' };

    if (loading) {
        return (
            <div style={{ textAlign: 'center', padding: 60 }}>
                <Spin size="large" />
            </div>
        );
    }

    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh', padding: '40px 0' }}>
            <div style={containerStyle}>
                <div style={{ marginBottom: 32 }}>
                    <Title level={2} style={{ marginBottom: 8 }}>
                        <HeartFilled style={{ color: '#f5222d', marginRight: 12 }} />
                        Khóa Học Yêu Thích Của Tôi
                    </Title>
                    <Text type="secondary">
                        {total > 0 ? `Bạn có ${total} khóa học yêu thích` : 'Bạn chưa có khóa học yêu thích nào'}
                    </Text>
                </div>

                {favorites.length === 0 ? (
                    <Empty
                        description="Chưa có khóa học yêu thích"
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                    >
                        <Button type="primary" onClick={() => navigate('/courses')}>
                            Khám phá khóa học
                        </Button>
                    </Empty>
                ) : (
                    <>
                        <Row gutter={[24, 24]}>
                            {favorites.map(course => (
                                <Col xs={24} sm={12} lg={8} xl={6} key={course.id}>
                                    <Card
                                        hoverable
                                        cover={
                                            <div style={{
                                                height: 160,
                                                background: course.image_url
                                                    ? `url(${getAssetUrl(course.image_url)}) center/cover`
                                                    : 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                position: 'relative'
                                            }}>
                                                {!course.image_url && <BookOutlined style={{ fontSize: 40, color: 'white' }} />}
                                                {course.video_url && (
                                                    <div style={{
                                                        position: 'absolute',
                                                        bottom: 10,
                                                        right: 10,
                                                        background: 'rgba(0,0,0,0.7)',
                                                        borderRadius: 4,
                                                        padding: '2px 8px'
                                                    }}>
                                                        <PlayCircleOutlined style={{ color: 'white' }} />
                                                    </div>
                                                )}
                                                <Button
                                                    type="text"
                                                    icon={<HeartFilled style={{ color: '#f5222d' }} />}
                                                    style={{
                                                        position: 'absolute',
                                                        top: 10,
                                                        right: 10,
                                                        background: 'rgba(255,255,255,0.9)',
                                                        borderRadius: '50%',
                                                        width: 36,
                                                        height: 36,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center'
                                                    }}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleRemoveFavorite(course.id);
                                                    }}
                                                />
                                                {course.original_price > course.price && (
                                                    <Tag color="red" style={{ position: 'absolute', top: 10, left: 10 }}>
                                                        SALE
                                                    </Tag>
                                                )}
                                            </div>
                                        }
                                        onClick={() => navigate(`/course/${course.id}`)}
                                        style={{ borderRadius: 12, overflow: 'hidden' }}
                                        bodyStyle={{ padding: 16 }}
                                    >
                                        <div style={{ marginBottom: 8 }}>
                                            <Tag color={course.level === 'Beginner' ? 'green' : course.level === 'Intermediate' ? 'blue' : 'red'}>
                                                {course.level || 'Beginner'}
                                            </Tag>
                                            {course.category_name && <Tag>{course.category_name}</Tag>}
                                        </div>

                                        <Title level={5} ellipsis={{ rows: 2 }} style={{ marginBottom: 8, minHeight: 48 }}>
                                            {course.title}
                                        </Title>

                                        <div style={{ marginBottom: 8 }}>
                                            <UserOutlined style={{ marginRight: 4 }} />
                                            <Text type="secondary" style={{ fontSize: 12 }}>{course.instructor}</Text>
                                        </div>

                                        {course.duration && (
                                            <div style={{ marginBottom: 8 }}>
                                                <ClockCircleOutlined style={{ marginRight: 4 }} />
                                                <Text type="secondary" style={{ fontSize: 12 }}>{course.duration}</Text>
                                            </div>
                                        )}

                                        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
                                            <Rate disabled defaultValue={5} style={{ fontSize: 12 }} />
                                            <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>(128)</Text>
                                        </div>

                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div>
                                                <Text strong style={{ color: '#f5222d', fontSize: 18 }}>
                                                    {course.price > 0 ? `${course.price.toLocaleString()}đ` : 'Miễn phí'}
                                                </Text>
                                                {course.original_price > course.price && (
                                                    <Text delete type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>
                                                        {course.original_price.toLocaleString()}đ
                                                    </Text>
                                                )}
                                            </div>
                                        </div>
                                    </Card>
                                </Col>
                            ))}
                        </Row>

                        {/* Pagination */}
                        {total > pageSize && (
                            <div style={{
                                marginTop: 48,
                                display: 'flex',
                                justifyContent: 'center',
                                paddingBottom: 20
                            }}>
                                <Pagination
                                    current={currentPage}
                                    total={total}
                                    pageSize={pageSize}
                                    showSizeChanger
                                    showQuickJumper
                                    showTotal={(total, range) => `${range[0]}-${range[1]} của ${total} khóa học`}
                                    pageSizeOptions={['12', '24', '36', '48']}
                                    onChange={(page, size) => {
                                        setCurrentPage(page);
                                        setPageSize(size);
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                    onShowSizeChange={(current, size) => {
                                        setCurrentPage(1);
                                        setPageSize(size);
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                />
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default MyFavoritesPage;


