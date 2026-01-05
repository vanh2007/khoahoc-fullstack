import React, { useEffect, useState } from 'react';
import { Typography, Input, Row, Col, Card, Tag, Rate, Spin, Empty, Select, Button, Pagination } from 'antd';
import { SearchOutlined, BookOutlined, ClockCircleOutlined, UserOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';
import PublicHeader from '../../components/layout/PublicHeader';
import PublicFooter from '../../components/layout/PublicFooter';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const CourseCatalog: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [courses, setCourses] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState(searchParams.get('category') || 'all');
    const [level, setLevel] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(12);

    useEffect(() => {
        axiosClient.get('/categories').then(res => setCategories(res.data)).catch(() => { });
        axiosClient.get('/courses')
            .then(res => setCourses(res.data))
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    const filteredCourses = courses.filter(course => {
        const matchSearch = course.title?.toLowerCase().includes(search.toLowerCase()) ||
            course.description?.toLowerCase().includes(search.toLowerCase());
        const matchCategory = category === 'all' || String(course.category_id) === category;
        const matchLevel = level === 'all' || course.level === level;
        return matchSearch && matchCategory && matchLevel;
    });

    // Pagination logic
    const totalCourses = filteredCourses.length;
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedCourses = filteredCourses.slice(startIndex, endIndex);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [search, category, level]);

    const containerStyle = { maxWidth: 1200, margin: '0 auto', padding: '0 24px' };

    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh' }}>
            <PublicHeader />

            {/* Hero Section */}
            <section style={{
                background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                paddingTop: 140,
                paddingBottom: 80,
                textAlign: 'center'
            }}>
                <div style={containerStyle}>
                    <Title style={{ color: 'white', marginBottom: 16 }}>
                        Khám Phá Khóa Học
                    </Title>
                    <Paragraph style={{ color: 'rgba(255,255,255,0.9)', fontSize: 18, marginBottom: 32 }}>
                        Hơn 500+ khóa học chất lượng cao từ các chuyên gia hàng đầu
                    </Paragraph>

                    {/* Search & Filters */}
                    <div style={{
                        background: 'white',
                        borderRadius: 12,
                        padding: 24,
                        boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                        maxWidth: 800,
                        margin: '0 auto'
                    }}>
                        <Row gutter={[16, 16]}>
                            <Col xs={24} md={12}>
                                <Input
                                    size="large"
                                    placeholder="Tìm kiếm khóa học..."
                                    prefix={<SearchOutlined />}
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    style={{ borderRadius: 8 }}
                                />
                            </Col>
                            <Col xs={12} md={6}>
                                <Select
                                    size="large"
                                    value={category}
                                    onChange={setCategory}
                                    style={{ width: '100%' }}
                                >
                                    <Option value="all">Tất cả danh mục</Option>
                                    {categories.map(cat => (
                                        <Option key={cat.id} value={String(cat.id)}>{cat.icon} {cat.name}</Option>
                                    ))}
                                </Select>
                            </Col>
                            <Col xs={12} md={6}>
                                <Select
                                    size="large"
                                    value={level}
                                    onChange={setLevel}
                                    style={{ width: '100%' }}
                                >
                                    <Option value="all">Tất cả level</Option>
                                    <Option value="Beginner">Beginner</Option>
                                    <Option value="Intermediate">Intermediate</Option>
                                    <Option value="Advanced">Advanced</Option>
                                </Select>
                            </Col>
                        </Row>
                    </div>
                </div>
            </section>

            {/* Category Filter Buttons */}
            <section style={{ padding: '40px 0', background: 'white' }}>
                <div style={containerStyle}>
                    <div style={{ marginBottom: 16 }}>
                        <Text strong style={{ fontSize: 16, marginRight: 16 }}>Lọc theo danh mục:</Text>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
                        <Button
                            type={category === 'all' ? 'primary' : 'default'}
                            size="large"
                            onClick={() => setCategory('all')}
                            style={{
                                borderRadius: 20,
                                height: 40,
                                ...(category === 'all' ? {
                                    background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                    border: 'none'
                                } : {})
                            }}
                        >
                            Tất cả
                        </Button>
                        {categories.map(cat => (
                            <Button
                                key={cat.id}
                                type={String(cat.id) === category ? 'primary' : 'default'}
                                size="large"
                                onClick={() => setCategory(String(cat.id))}
                                style={{
                                    borderRadius: 20,
                                    height: 40,
                                    ...(String(cat.id) === category ? {
                                        background: cat.color || 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                        border: 'none'
                                    } : {})
                                }}
                            >
                                {cat.icon} {cat.name}
                            </Button>
                        ))}
                    </div>
                </div>
            </section>

            {/* Courses Grid */}
            <section style={{ padding: '60px 0' }}>
                <div style={containerStyle}>
                    <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text type="secondary">
                            Hiển thị {startIndex + 1}-{Math.min(endIndex, totalCourses)} trong tổng số {totalCourses} khóa học
                        </Text>
                    </div>

                    {loading ? (
                        <div style={{ textAlign: 'center', padding: 60 }}>
                            <Spin size="large" />
                        </div>
                    ) : filteredCourses.length === 0 ? (
                        <Empty description="Không tìm thấy khóa học nào" />
                    ) : (
                        <>
                            <Row gutter={[24, 24]}>
                                {paginatedCourses.map(course => (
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
                                            {course.category && <Tag>{course.category}</Tag>}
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
                            {totalCourses > pageSize && (
                                <div style={{ 
                                    marginTop: 48, 
                                    display: 'flex', 
                                    justifyContent: 'center',
                                    paddingBottom: 20
                                }}>
                                    <Pagination
                                        current={currentPage}
                                        total={totalCourses}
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
            </section>

            <PublicFooter />
        </div>
    );
};

export default CourseCatalog;







