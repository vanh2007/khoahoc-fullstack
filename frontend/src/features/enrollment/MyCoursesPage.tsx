import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Card, Row, Col, Progress, Typography, Button, Empty, Spin,
    message, Tag, Space, Input
} from 'antd';
import {
    PlayCircleOutlined, BookOutlined, ClockCircleOutlined,
    TrophyOutlined, SearchOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';
import './MyCoursesPage.css';

const { Title, Text } = Typography;
const { Search } = Input;

const MyCoursesPage: React.FC = () => {
    const navigate = useNavigate();
    const [courses, setCourses] = useState<any[]>([]);
    const [filteredCourses, setFilteredCourses] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchText, setSearchText] = useState('');

    useEffect(() => {
        fetchMyCourses();
    }, []);

    useEffect(() => {
        if (searchText) {
            setFilteredCourses(
                courses.filter(c =>
                    c.course.title.toLowerCase().includes(searchText.toLowerCase())
                )
            );
        } else {
            setFilteredCourses(courses);
        }
    }, [searchText, courses]);

    const fetchMyCourses = async () => {
        try {
            const { data } = await axiosClient.get('/progress/my-learning');
            setCourses(data);
            setFilteredCourses(data);
        } catch (error) {
            message.error('Không thể tải danh sách khóa học');
        } finally {
            setLoading(false);
        }
    };

    const getProgressColor = (percent: number) => {
        if (percent >= 100) return '#52c41a';
        if (percent >= 50) return '#64748b';
        return '#64748b';
    };

    if (loading) {
        return (
            <div className="loading-container">
                <Spin size="large" />
            </div>
        );
    }

    return (
        <div className="my-courses-page">
            <div className="page-header">
                <div className="header-content">
                    <Title level={2}>Khóa học của tôi</Title>
                    <Text type="secondary">
                        Bạn đang tham gia {courses.length} khóa học
                    </Text>
                </div>
                <Search
                    placeholder="Tìm kiếm khóa học..."
                    prefix={<SearchOutlined />}
                    style={{ maxWidth: 300 }}
                    onChange={(e) => setSearchText(e.target.value)}
                    allowClear
                />
            </div>

            {filteredCourses.length === 0 ? (
                <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={
                        searchText
                            ? "Không tìm thấy khóa học phù hợp"
                            : "Bạn chưa đăng ký khóa học nào"
                    }
                >
                    {!searchText && (
                        <Button type="primary" onClick={() => navigate('/courses')}>
                            Khám phá khóa học
                        </Button>
                    )}
                </Empty>
            ) : (
                <Row gutter={[24, 24]}>
                    {filteredCourses.map((item, index) => (
                        <Col xs={24} sm={12} lg={8} xl={6} key={item.course.id}>
                            <Card
                                className="course-card animate-fade-in"
                                style={{ animationDelay: `${index * 0.05}s` }}
                                cover={
                                    <div className="course-cover">
                                        {item.course.image_url ? (
                                            <img
                                                alt={item.course.title}
                                                src={getAssetUrl(item.course.image_url) || ''}
                                            />
                                        ) : (
                                            <div className="placeholder-cover">
                                                <BookOutlined />
                                            </div>
                                        )}
                                        <div className="progress-overlay">
                                            <Progress
                                                type="circle"
                                                percent={item.progress_percent}
                                                size={60}
                                                strokeColor={getProgressColor(item.progress_percent)}
                                                format={(percent) => (
                                                    <span style={{ color: 'white', fontWeight: 600 }}>
                                                        {percent}%
                                                    </span>
                                                )}
                                            />
                                        </div>
                                        {item.progress_percent >= 100 && (
                                            <Tag className="completed-tag" color="success">
                                                <TrophyOutlined /> Hoàn thành
                                            </Tag>
                                        )}
                                    </div>
                                }
                                actions={[
                                    <Button
                                        type="primary"
                                        icon={<PlayCircleOutlined />}
                                        onClick={() => navigate(`/learn/${item.course.id}`)}
                                        className="continue-btn"
                                    >
                                        {item.progress_percent > 0 ? 'Tiếp tục học' : 'Bắt đầu học'}
                                    </Button>
                                ]}
                            >
                                <Card.Meta
                                    title={
                                        <Text strong ellipsis={{ tooltip: item.course.title }}>
                                            {item.course.title}
                                        </Text>
                                    }
                                    description={
                                        <Space orientation="vertical" size={4} style={{ width: '100%' }}>
                                            <Text type="secondary" style={{ fontSize: 13 }}>
                                                {item.course.instructor}
                                            </Text>
                                            <div className="progress-info">
                                                <Progress
                                                    percent={item.progress_percent}
                                                    size="small"
                                                    strokeColor={getProgressColor(item.progress_percent)}
                                                    showInfo={false}
                                                />
                                                <Text type="secondary" style={{ fontSize: 12 }}>
                                                    {item.completed_lessons}/{item.total_lessons} bài học
                                                </Text>
                                            </div>
                                            {item.last_accessed && (
                                                <Text type="secondary" style={{ fontSize: 12 }}>
                                                    <ClockCircleOutlined style={{ marginRight: 4 }} />
                                                    Học gần nhất: {new Date(item.last_accessed).toLocaleDateString('vi-VN')}
                                                </Text>
                                            )}
                                        </Space>
                                    }
                                />
                            </Card>
                        </Col>
                    ))}
                </Row>
            )}
        </div>
    );
};

export default MyCoursesPage;







