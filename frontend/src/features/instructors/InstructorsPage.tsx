import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Typography, Row, Col, Card, Avatar, Spin, Empty, Tag } from 'antd';
import { UserOutlined, BookOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';
import PublicHeader from '../../components/layout/PublicHeader';
import PublicFooter from '../../components/layout/PublicFooter';

const { Title, Text, Paragraph } = Typography;

interface Instructor {
    id: number;
    username: string;
    full_name: string | null;
    avatar: string | null;
    bio: string | null;
    course_count: number;
}

const InstructorsPage: React.FC = () => {
    const navigate = useNavigate();
    const [instructors, setInstructors] = useState<Instructor[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        axiosClient.get('/users/instructors')
            .then(res => setInstructors(res.data))
            .catch(err => console.error('Failed to fetch instructors', err))
            .finally(() => setLoading(false));
    }, []);

    const containerStyle = { maxWidth: 1200, margin: '0 auto', padding: '0 24px' };

    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh' }}>
            <PublicHeader />

            {/* Hero Section */}
            <section style={{
                background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
                paddingTop: 120,
                paddingBottom: 60,
                textAlign: 'center'
            }}>
                <div style={containerStyle}>
                    <Title style={{ color: 'white', marginBottom: 16 }}>
                        Đội ngũ giảng viên
                    </Title>
                    <Paragraph style={{ color: 'rgba(255,255,255,0.8)', fontSize: 18, maxWidth: 600, margin: '0 auto' }}>
                        Học hỏi từ những chuyên gia hàng đầu với nhiều năm kinh nghiệm thực chiến trong ngành
                    </Paragraph>
                </div>
            </section>

            {/* Instructors Grid */}
            <section style={{ padding: '60px 0' }}>
                <div style={containerStyle}>
                    {loading ? (
                        <div style={{ textAlign: 'center', padding: 60 }}>
                            <Spin size="large" />
                        </div>
                    ) : instructors.length === 0 ? (
                        <Empty description="Chưa có giảng viên nào" />
                    ) : (
                        <Row gutter={[24, 24]}>
                            {instructors.map(instructor => (
                                <Col xs={24} sm={12} md={8} lg={6} key={instructor.id}>
                                    <Card
                                        hoverable
                                        onClick={() => navigate(`/instructor/${instructor.id}`)}
                                        style={{
                                            borderRadius: 16,
                                            textAlign: 'center',
                                            height: '100%'
                                        }}
                                        bodyStyle={{ padding: 24 }}
                                    >
                                        <Avatar
                                            size={100}
                                            src={instructor.avatar ? getAssetUrl(instructor.avatar) : undefined}
                                            icon={!instructor.avatar && <UserOutlined />}
                                            style={{
                                                marginBottom: 16,
                                                background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                                border: '4px solid #f0f0f0'
                                            }}
                                        />
                                        <Title level={5} style={{ marginBottom: 4 }}>
                                            {instructor.full_name || instructor.username}
                                        </Title>
                                        <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
                                            @{instructor.username}
                                        </Text>

                                        {instructor.bio && (
                                            <Paragraph
                                                ellipsis={{ rows: 2 }}
                                                style={{ color: '#666', marginBottom: 16, minHeight: 44 }}
                                            >
                                                {instructor.bio}
                                            </Paragraph>
                                        )}

                                        <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
                                            <Tag color="blue" style={{ margin: 0 }}>
                                                <BookOutlined /> {instructor.course_count} khóa học
                                            </Tag>
                                        </div>
                                    </Card>
                                </Col>
                            ))}
                        </Row>
                    )}
                </div>
            </section>

            {/* CTA Section */}
            <section style={{
                background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                padding: '60px 0',
                textAlign: 'center'
            }}>
                <div style={containerStyle}>
                    <Title level={2} style={{ color: 'white', marginBottom: 16 }}>
                        Bạn muốn trở thành giảng viên?
                    </Title>
                    <Paragraph style={{ color: 'rgba(255,255,255,0.9)', fontSize: 16, marginBottom: 24 }}>
                        Chia sẻ kiến thức của bạn và kiếm thu nhập với EduOnline
                    </Paragraph>
                </div>
            </section>

            <PublicFooter />
        </div>
    );
};

export default InstructorsPage;
