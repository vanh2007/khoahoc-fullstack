import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Typography, Row, Col, Card, Avatar, Spin, Empty, Tag, Button } from 'antd';
import { UserOutlined, BookOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';
import PublicHeader from '../../components/layout/PublicHeader';
import PublicFooter from '../../components/layout/PublicFooter';

const { Title, Text, Paragraph } = Typography;

interface Course {
    id: number;
    title: string;
    description: string;
    image_url: string | null;
    price: number;
    level: string;
}

interface InstructorProfile {
    id: number;
    username: string;
    full_name: string | null;
    avatar: string | null;
    bio: string | null;
    courses: Course[];
}

const InstructorProfilePage: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [instructor, setInstructor] = useState<InstructorProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        axiosClient.get(`/users/instructors/${id}`)
            .then(res => setInstructor(res.data))
            .catch(err => console.error('Failed to fetch instructor', err))
            .finally(() => setLoading(false));
    }, [id]);

    const containerStyle = { maxWidth: 1200, margin: '0 auto', padding: '0 24px' };

    if (loading) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Spin size="large" />
            </div>
        );
    }

    if (!instructor) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Empty description="Không tìm thấy giảng viên" />
            </div>
        );
    }

    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh' }}>
            <PublicHeader />

            {/* Hero Section */}
            <section style={{
                background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
                paddingTop: 120,
                paddingBottom: 60,
            }}>
                <div style={containerStyle}>
                    <Button
                        icon={<ArrowLeftOutlined />}
                        onClick={() => navigate('/instructors')}
                        style={{
                            marginBottom: 24,
                            color: 'white',
                            borderColor: 'rgba(255,255,255,0.3)',
                            background: 'transparent'
                        }}
                    >
                        Quay lại
                    </Button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 32, flexWrap: 'wrap' }}>
                        <Avatar
                            size={150}
                            src={instructor.avatar ? (getAssetUrl(instructor.avatar) || undefined) : undefined}
                            icon={!instructor.avatar && <UserOutlined />}
                            style={{
                                background: instructor.avatar ? undefined : 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                border: '4px solid rgba(255,255,255,0.2)'
                            }}
                            onError={(e) => {
                                console.error('Avatar load error:', instructor.avatar, 'URL:', getAssetUrl(instructor.avatar || ''));
                                const target = e.target as HTMLImageElement;
                                if (target) {
                                    target.style.display = 'none';
                                }
                            }}
                        />
                        <div>
                            <Title style={{ color: 'white', marginBottom: 8 }}>
                                {instructor.full_name || instructor.username}
                            </Title>
                            <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 16 }}>
                                @{instructor.username}
                            </Text>
                            <div style={{ marginTop: 16 }}>
                                <Tag color="blue" style={{ fontSize: 14, padding: '4px 12px' }}>
                                    <BookOutlined /> {instructor.courses.length} khóa học
                                </Tag>
                            </div>
                            {instructor.bio && (
                                <Paragraph style={{
                                    color: 'rgba(255,255,255,0.85)',
                                    marginTop: 16,
                                    maxWidth: 600,
                                    fontSize: 15
                                }}>
                                    {instructor.bio}
                                </Paragraph>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Courses Section */}
            <section style={{ padding: '60px 0' }}>
                <div style={containerStyle}>
                    <Title level={3} style={{ marginBottom: 24 }}>
                        Khóa học của {instructor.full_name || instructor.username}
                    </Title>

                    {instructor.courses.length === 0 ? (
                        <Empty description="Giảng viên chưa có khóa học nào" />
                    ) : (
                        <Row gutter={[24, 24]}>
                            {instructor.courses.map(course => (
                                <Col xs={24} sm={12} lg={8} key={course.id}>
                                    <Card
                                        hoverable
                                        onClick={() => navigate(`/course/${course.id}`)}
                                        cover={
                                            <div style={{
                                                height: 180,
                                                background: course.image_url
                                                    ? `url(${getAssetUrl(course.image_url)}) center/cover`
                                                    : 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                            }}>
                                                {!course.image_url && (
                                                    <BookOutlined style={{ fontSize: 48, color: 'rgba(255,255,255,0.5)' }} />
                                                )}
                                            </div>
                                        }
                                        style={{ borderRadius: 12, overflow: 'hidden' }}
                                    >
                                        <Tag color={
                                            course.level === 'Beginner' ? 'green' :
                                                course.level === 'Intermediate' ? 'blue' : 'red'
                                        } style={{ marginBottom: 8 }}>
                                            {course.level || 'Beginner'}
                                        </Tag>
                                        <Title level={5} ellipsis={{ rows: 2 }} style={{ marginBottom: 8 }}>
                                            {course.title}
                                        </Title>
                                        <Paragraph ellipsis={{ rows: 2 }} type="secondary" style={{ marginBottom: 12 }}>
                                            {course.description || 'Chưa có mô tả'}
                                        </Paragraph>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Text strong style={{ color: '#f5222d', fontSize: 16 }}>
                                                {course.price > 0 ? `${course.price.toLocaleString()}đ` : 'Miễn phí'}
                                            </Text>
                                        </div>
                                    </Card>
                                </Col>
                            ))}
                        </Row>
                    )}
                </div>
            </section>

            <PublicFooter />
        </div>
    );
};

export default InstructorProfilePage;
