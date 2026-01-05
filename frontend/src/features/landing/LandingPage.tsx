import React, { useEffect, useState } from 'react';
import { Typography, Button, Card, Row, Col, Space, Avatar, Rate, Carousel, Tag } from 'antd';
import {
    RocketOutlined, BookOutlined, TeamOutlined, TrophyOutlined,
    PlayCircleOutlined, SafetyCertificateOutlined,
    CheckCircleOutlined, StarFilled, ArrowRightOutlined,
    LaptopOutlined, CustomerServiceOutlined, ThunderboltOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';
import PublicHeader from '../../components/layout/PublicHeader';
import PublicFooter from '../../components/layout/PublicFooter';

const { Title, Paragraph, Text } = Typography;

const LandingPage: React.FC = () => {
    const navigate = useNavigate();
    const [courses, setCourses] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);

    useEffect(() => {
        axiosClient.get('/courses').then(res => setCourses(res.data.slice(0, 6))).catch(() => { });
        axiosClient.get('/categories').then(res => setCategories(res.data)).catch(() => { });
    }, []);

    const stats = [
        { number: '50,000+', label: 'Học viên đang học', icon: <TeamOutlined /> },
        { number: '500+', label: 'Khóa học', icon: <BookOutlined /> },
        { number: '200+', label: 'Giảng viên', icon: <SafetyCertificateOutlined /> },
        { number: '98%', label: 'Học viên hài lòng', icon: <StarFilled /> },
    ];

    const features = [
        {
            icon: <PlayCircleOutlined style={{ fontSize: 48 }} />,
            title: 'Video 4K',
            desc: 'Chất lượng hình ảnh sắc nét, âm thanh chuẩn studio',
            color: 'rgb(99, 102, 241)'
        },
        {
            icon: <LaptopOutlined style={{ fontSize: 48 }} />,
            title: 'Học mọi nơi',
            desc: 'Tương thích tất cả thiết bị: máy tính, tablet, điện thoại',
            color: 'rgb(16, 185, 129)'
        },
        {
            icon: <TrophyOutlined style={{ fontSize: 48 }} />,
            title: 'Chứng chỉ',
            desc: 'Cấp chứng chỉ hoàn thành có giá trị',
            color: '#faad14'
        },
        {
            icon: <CustomerServiceOutlined style={{ fontSize: 48 }} />,
            title: 'Hỗ trợ 24/7',
            desc: 'Đội ngũ CSKH luôn sẵn sàng giải đáp',
            color: '#f5222d'
        },
    ];


    const testimonials = [
        { name: 'Nguyễn Văn A', role: 'Frontend Developer', avatar: '👨‍💻', content: 'Khóa học rất chi tiết và dễ hiểu. Sau 3 tháng học, tôi đã có thể tự làm được website hoàn chỉnh.', rating: 5 },
        { name: 'Trần Thị B', role: 'Digital Marketer', avatar: '👩‍💼', content: 'Giảng viên nhiệt tình, nội dung cập nhật theo xu hướng mới nhất. Rất đáng đồng tiền bát gạo!', rating: 5 },
        { name: 'Lê Văn C', role: 'UI/UX Designer', avatar: '👨‍🎨', content: 'Từ zero đến hero, EduOnline đã giúp tôi có được công việc mơ ước tại công ty lớn.', rating: 5 },
    ];

    const instructors = [
        { name: 'ThS. Nguyễn Minh', specialty: 'Full-stack Developer', students: '12,000+', rating: 4.9, avatar: '👨‍🏫' },
        { name: 'MBA. Trần Hương', specialty: 'Digital Marketing', students: '8,500+', rating: 4.8, avatar: '👩‍🏫' },
        { name: 'TS. Lê Quang', specialty: 'Data Science', students: '6,200+', rating: 4.9, avatar: '👨‍🔬' },
    ];

    const sectionStyle = { padding: '80px 0' };
    const containerStyle = { maxWidth: 1200, margin: '0 auto', padding: '0 24px' };

    return (
        <div style={{ background: '#fff' }}>
            <PublicHeader />

            {/* Hero Carousel Section */}
            <Carousel autoplay autoplaySpeed={5000} effect="fade" dots={{ className: 'hero-dots' }}>
                {/* Slide 1 */}
                <div>
                    <section style={{
                        background: 'linear-gradient(135deg, rgb(99, 102, 241) 0%, rgb(16, 185, 129) 100%)',
                        minHeight: '100vh',
                        display: 'flex',
                        alignItems: 'center',
                        paddingTop: 120,
                        position: 'relative',
                        overflow: 'hidden'
                    }}>
                        <div style={{ position: 'absolute', top: '10%', right: '5%', width: 300, height: 300, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', filter: 'blur(60px)' }} />
                        <div style={{ position: 'absolute', bottom: '20%', left: '10%', width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.08)', filter: 'blur(40px)' }} />
                        <div style={containerStyle}>
                            <Row gutter={[48, 48]} align="middle">
                                <Col xs={24} lg={12}>
                                    <Tag color="gold" style={{ marginBottom: 16, padding: '4px 12px' }}>🔥 Ưu đãi 50% - Chỉ trong tuần này</Tag>
                                    <Title style={{ color: 'white', fontSize: 52, marginBottom: 24, lineHeight: 1.2 }}>
                                        Học Kỹ Năng Mới,<br />
                                        <span style={{ background: 'linear-gradient(90deg, #ffd700, #ff6b6b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                                            Thay Đổi Tương Lai
                                        </span>
                                    </Title>
                                    <Paragraph style={{ color: 'rgba(255,255,255,0.9)', fontSize: 18, marginBottom: 32, lineHeight: 1.8 }}>
                                        Nền tảng học trực tuyến #1 Việt Nam với hơn 500+ khóa học từ cơ bản đến nâng cao.
                                    </Paragraph>
                                    <Space size="large" wrap style={{ marginBottom: 40 }}>
                                        <Button size="large" onClick={() => navigate('/courses')} style={{ height: 56, paddingInline: 36, fontSize: 16, background: 'white', color: 'rgb(99, 102, 241)', border: 'none', borderRadius: 28, fontWeight: 600, boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
                                            <BookOutlined /> Khám phá khóa học
                                        </Button>
                                        <Button size="large" onClick={() => navigate('/auth')} style={{ height: 56, paddingInline: 36, fontSize: 16, background: 'transparent', color: 'white', borderColor: 'white', borderRadius: 28, fontWeight: 600 }}>
                                            <PlayCircleOutlined /> Xem demo miễn phí
                                        </Button>
                                    </Space>
                                    <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
                                        {['Học thử miễn phí', 'Hoàn tiền 30 ngày', 'Hỗ trợ 24/7'].map((txt, i) => (
                                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 20 }} />
                                                <Text style={{ color: 'rgba(255,255,255,0.9)' }}>{txt}</Text>
                                            </div>
                                        ))}
                                    </div>
                                </Col>
                                <Col xs={24} lg={12}>
                                    <div style={{ position: 'relative' }}>
                                        <Card style={{ borderRadius: 20, boxShadow: '0 30px 60px rgba(0,0,0,0.3)', overflow: 'hidden' }}>
                                            <div style={{ height: 300, background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                                                <PlayCircleOutlined style={{ fontSize: 80, color: 'white', opacity: 0.9 }} />
                                                <div style={{ position: 'absolute', bottom: 20, left: 20, right: 20, color: 'white' }}>
                                                    <Text style={{ color: 'rgba(255,255,255,0.7)' }}>Đang xem</Text>
                                                    <div style={{ fontWeight: 600, fontSize: 16 }}>Khóa học Lập trình Web</div>
                                                </div>
                                            </div>
                                        </Card>
                                        <Card style={{ position: 'absolute', top: -20, right: -20, borderRadius: 16, boxShadow: '0 10px 30px rgba(0,0,0,0.2)', padding: '4px 8px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <Avatar.Group>
                                                    <Avatar style={{ background: 'rgb(99, 102, 241)' }}>A</Avatar>
                                                    <Avatar style={{ background: '#52c41a' }}>B</Avatar>
                                                    <Avatar style={{ background: '#faad14' }}>C</Avatar>
                                                </Avatar.Group>
                                                <Text strong>+50k học viên</Text>
                                            </div>
                                        </Card>
                                    </div>
                                </Col>
                            </Row>
                        </div>
                    </section>
                </div>

                {/* Slide 2 */}
                <div>
                    <section style={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        minHeight: '100vh',
                        display: 'flex',
                        alignItems: 'center',
                        paddingTop: 120,
                        position: 'relative',
                        overflow: 'hidden'
                    }}>
                        <div style={{ position: 'absolute', top: '15%', left: '8%', width: 250, height: 250, borderRadius: '50%', background: 'rgba(255,255,255,0.12)', filter: 'blur(50px)' }} />
                        <div style={{ position: 'absolute', bottom: '15%', right: '8%', width: 180, height: 180, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', filter: 'blur(35px)' }} />
                        <div style={containerStyle}>
                            <Row gutter={[48, 48]} align="middle">
                                <Col xs={24} lg={12}>
                                    <Tag color="cyan" style={{ marginBottom: 16, padding: '4px 12px' }}>🚀 Học từ chuyên gia</Tag>
                                    <Title style={{ color: 'white', fontSize: 52, marginBottom: 24, lineHeight: 1.2 }}>
                                        Nâng Cao Kỹ Năng,<br />
                                        <span style={{ background: 'linear-gradient(90deg, #00f5d4, #00bbf9)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                                            Phát Triển Sự Nghiệp
                                        </span>
                                    </Title>
                                    <Paragraph style={{ color: 'rgba(255,255,255,0.9)', fontSize: 18, marginBottom: 32, lineHeight: 1.8 }}>
                                        200+ giảng viên hàng đầu sẵn sàng chia sẻ kiến thức và kinh nghiệm thực chiến.
                                    </Paragraph>
                                    <Space size="large" wrap style={{ marginBottom: 40 }}>
                                        <Button size="large" onClick={() => navigate('/instructors')} style={{ height: 56, paddingInline: 36, fontSize: 16, background: 'white', color: '#667eea', border: 'none', borderRadius: 28, fontWeight: 600, boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
                                            <TeamOutlined /> Xem giảng viên
                                        </Button>
                                        <Button size="large" onClick={() => navigate('/courses')} style={{ height: 56, paddingInline: 36, fontSize: 16, background: 'transparent', color: 'white', borderColor: 'white', borderRadius: 28, fontWeight: 600 }}>
                                            <BookOutlined /> Tất cả khóa học
                                        </Button>
                                    </Space>
                                    <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
                                        {['Video chất lượng 4K', 'Chứng chỉ hoàn thành', 'Cập nhật thường xuyên'].map((txt, i) => (
                                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 20 }} />
                                                <Text style={{ color: 'rgba(255,255,255,0.9)' }}>{txt}</Text>
                                            </div>
                                        ))}
                                    </div>
                                </Col>
                                <Col xs={24} lg={12}>
                                    <div style={{ position: 'relative' }}>
                                        <Card style={{ borderRadius: 20, boxShadow: '0 30px 60px rgba(0,0,0,0.3)', overflow: 'hidden' }}>
                                            <div style={{ height: 300, background: 'linear-gradient(135deg, #2d3436 0%, #000000 100%)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                                                <TrophyOutlined style={{ fontSize: 80, color: '#ffd700', opacity: 0.9 }} />
                                                <div style={{ position: 'absolute', bottom: 20, left: 20, right: 20, color: 'white' }}>
                                                    <Text style={{ color: 'rgba(255,255,255,0.7)' }}>Thành tựu</Text>
                                                    <div style={{ fontWeight: 600, fontSize: 16 }}>98% học viên hài lòng</div>
                                                </div>
                                            </div>
                                        </Card>
                                        <Card style={{ position: 'absolute', bottom: -20, left: -20, borderRadius: 16, boxShadow: '0 10px 30px rgba(0,0,0,0.2)', padding: '4px 8px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <Rate disabled defaultValue={5} style={{ fontSize: 14 }} />
                                                <Text strong>4.9/5</Text>
                                            </div>
                                        </Card>
                                    </div>
                                </Col>
                            </Row>
                        </div>
                    </section>
                </div>

                {/* Slide 3 */}
                <div>
                    <section style={{
                        background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                        minHeight: '100vh',
                        display: 'flex',
                        alignItems: 'center',
                        paddingTop: 120,
                        position: 'relative',
                        overflow: 'hidden'
                    }}>
                        <div style={{ position: 'absolute', top: '5%', right: '15%', width: 280, height: 280, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', filter: 'blur(55px)' }} />
                        <div style={{ position: 'absolute', bottom: '25%', left: '5%', width: 220, height: 220, borderRadius: '50%', background: 'rgba(255,255,255,0.08)', filter: 'blur(45px)' }} />
                        <div style={containerStyle}>
                            <Row gutter={[48, 48]} align="middle">
                                <Col xs={24} lg={12}>
                                    <Tag color="lime" style={{ marginBottom: 16, padding: '4px 12px' }}>💰 Tiết kiệm tới 70%</Tag>
                                    <Title style={{ color: 'white', fontSize: 52, marginBottom: 24, lineHeight: 1.2 }}>
                                        Học Không Giới Hạn,<br />
                                        <span style={{ background: 'linear-gradient(90deg, #fff, #e0e0e0)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                                            Giá Cực Hấp Dẫn
                                        </span>
                                    </Title>
                                    <Paragraph style={{ color: 'rgba(255,255,255,0.9)', fontSize: 18, marginBottom: 32, lineHeight: 1.8 }}>
                                        Nhiều khóa học chất lượng với mức giá phải chăng. Đầu tư cho tương lai của bạn!
                                    </Paragraph>
                                    <Space size="large" wrap style={{ marginBottom: 40 }}>
                                        <Button size="large" onClick={() => navigate('/auth')} style={{ height: 56, paddingInline: 36, fontSize: 16, background: 'white', color: '#11998e', border: 'none', borderRadius: 28, fontWeight: 600, boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
                                            <RocketOutlined /> Đăng ký ngay
                                        </Button>
                                        <Button size="large" onClick={() => navigate('/contact')} style={{ height: 56, paddingInline: 36, fontSize: 16, background: 'transparent', color: 'white', borderColor: 'white', borderRadius: 28, fontWeight: 600 }}>
                                            <CustomerServiceOutlined /> Liên hệ tư vấn
                                        </Button>
                                    </Space>
                                    <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
                                        {['Thanh toán linh hoạt', 'Hoá đơn ngay lập tức', 'Bảo hành trọn đời'].map((txt, i) => (
                                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <CheckCircleOutlined style={{ color: '#fff', fontSize: 20 }} />
                                                <Text style={{ color: 'rgba(255,255,255,0.9)' }}>{txt}</Text>
                                            </div>
                                        ))}
                                    </div>
                                </Col>
                                <Col xs={24} lg={12}>
                                    <div style={{ position: 'relative' }}>
                                        <Card style={{ borderRadius: 20, boxShadow: '0 30px 60px rgba(0,0,0,0.3)', overflow: 'hidden' }}>
                                            <div style={{ height: 300, background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                                                <ThunderboltOutlined style={{ fontSize: 80, color: 'white', opacity: 0.9 }} />
                                                <div style={{ position: 'absolute', bottom: 20, left: 20, right: 20, color: 'white' }}>
                                                    <Text style={{ color: 'rgba(255,255,255,0.7)' }}>Flash Sale</Text>
                                                    <div style={{ fontWeight: 600, fontSize: 16 }}>Giảm giá tới 70%!</div>
                                                </div>
                                            </div>
                                        </Card>
                                        <Card style={{ position: 'absolute', top: -15, left: -15, borderRadius: 16, boxShadow: '0 10px 30px rgba(0,0,0,0.2)', padding: '8px 16px', background: '#ff6b6b' }}>
                                            <Text strong style={{ color: 'white', fontSize: 18 }}>-70%</Text>
                                        </Card>
                                    </div>
                                </Col>
                            </Row>
                        </div>
                    </section>
                </div>
            </Carousel>

            {/* Stats Section */}
            <section style={{ background: '#fff', padding: '40px 0', marginTop: -60, position: 'relative', zIndex: 2 }}>
                <div style={containerStyle}>
                    <Card style={{ borderRadius: 20, boxShadow: '0 20px 60px rgba(0,0,0,0.08)' }}>
                        <Row gutter={[32, 24]}>
                            {stats.map((stat, i) => (
                                <Col xs={12} md={6} key={i} style={{ textAlign: 'center' }}>
                                    <div style={{ color: 'rgb(99, 102, 241)', marginBottom: 8 }}>{stat.icon}</div>
                                    <Title level={2} style={{ margin: 0, background: 'linear-gradient(135deg, rgb(99, 102, 241) 0%, rgb(16, 185, 129) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{stat.number}</Title>
                                    <Text type="secondary">{stat.label}</Text>
                                </Col>
                            ))}
                        </Row>
                    </Card>
                </div>
            </section>

            {/* Categories Section */}
            <section style={sectionStyle}>
                <div style={containerStyle}>
                    <div style={{ textAlign: 'center', marginBottom: 48 }}>
                        <Tag color="purple" style={{ marginBottom: 16 }}>DANH MỤC</Tag>
                        <Title level={2}>Khám Phá Lĩnh Vực Học Tập</Title>
                        <Paragraph style={{ fontSize: 16, color: '#666', maxWidth: 600, margin: '0 auto' }}>
                            Đa dạng các lĩnh vực từ công nghệ, kinh doanh đến nghệ thuật
                        </Paragraph>
                    </div>
                    <Row gutter={[24, 24]}>
                        {categories.map((cat, i) => (
                            <Col xs={12} sm={8} md={4} key={i}>
                                <Card
                                    hoverable
                                    style={{
                                        textAlign: 'center',
                                        borderRadius: 16,
                                        transition: 'all 0.3s ease'
                                    }}
                                    onClick={() => navigate(`/courses?category=${cat.id}`)}
                                >
                                    <div style={{ fontSize: 40, marginBottom: 12 }}>{cat.icon || '📚'}</div>
                                    <Text strong style={{ display: 'block' }}>{cat.name}</Text>
                                    <Text type="secondary">{cat.course_count} khóa học</Text>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                </div>
            </section>

            {/* Features Section */}
            <section style={{ ...sectionStyle, background: '#f8f9fa' }}>
                <div style={containerStyle}>
                    <Row gutter={[48, 48]} align="middle">
                        <Col xs={24} lg={10}>
                            <Tag color="blue" style={{ marginBottom: 16 }}>TẠI SAO CHỌN CHÚNG TÔI</Tag>
                            <Title level={2}>Trải Nghiệm Học Tập Hoàn Hảo</Title>
                            <Paragraph style={{ fontSize: 16, color: '#666', marginBottom: 24 }}>
                                EduOnline mang đến nền tảng học tập hiện đại với đầy đủ công cụ và tính năng
                                giúp bạn đạt được mục tiêu học tập nhanh nhất.
                            </Paragraph>
                            <Button
                                type="primary"
                                size="large"
                                onClick={() => navigate('/courses')}
                                style={{
                                    borderRadius: 8,
                                    background: 'linear-gradient(135deg, rgb(99, 102, 241) 0%, rgb(16, 185, 129) 100%)',
                                    border: 'none'
                                }}
                            >
                                Bắt đầu ngay <ArrowRightOutlined />
                            </Button>
                        </Col>
                        <Col xs={24} lg={14}>
                            <Row gutter={[16, 16]}>
                                {features.map((f, i) => (
                                    <Col xs={12} key={i}>
                                        <Card style={{
                                            height: '100%',
                                            borderRadius: 16,
                                            border: 'none',
                                            boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
                                        }}>
                                            <div style={{ color: f.color, marginBottom: 16 }}>{f.icon}</div>
                                            <Title level={5}>{f.title}</Title>
                                            <Text type="secondary">{f.desc}</Text>
                                        </Card>
                                    </Col>
                                ))}
                            </Row>
                        </Col>
                    </Row>
                </div>
            </section>

            {/* Featured Courses */}
            <section style={sectionStyle}>
                <div style={containerStyle}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 48, flexWrap: 'wrap', gap: 16 }}>
                        <div>
                            <Tag color="green" style={{ marginBottom: 8 }}>KHÓA HỌC</Tag>
                            <Title level={2} style={{ margin: 0 }}>Khóa Học Nổi Bật</Title>
                        </div>
                        <Button type="primary" ghost onClick={() => navigate('/courses')}>
                            Xem tất cả <ArrowRightOutlined />
                        </Button>
                    </div>
                    <Row gutter={[24, 24]}>
                        {courses.map((course) => (
                            <Col xs={24} sm={12} lg={8} key={course.id}>
                                <Card
                                    hoverable
                                    cover={
                                        <div style={{
                                            height: 180,
                                            background: course.image_url
                                                ? `url(${getAssetUrl(course.image_url)}) center/cover`
                                                : `linear-gradient(135deg, rgb(99, 102, 241) 0%, rgb(16, 185, 129) 100%)`,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            position: 'relative'
                                        }}>
                                            {!course.image_url && <BookOutlined style={{ fontSize: 48, color: 'white' }} />}
                                            <Tag color="red" style={{ position: 'absolute', top: 12, left: 12 }}>HOT</Tag>
                                        </div>
                                    }
                                    onClick={() => navigate(`/course/${course.id}`)}
                                    style={{ borderRadius: 16, overflow: 'hidden' }}
                                >
                                    <div style={{ marginBottom: 8 }}>
                                        <Rate disabled defaultValue={5} style={{ fontSize: 14 }} />
                                        <Text type="secondary" style={{ marginLeft: 8 }}>(128)</Text>
                                    </div>
                                    <Title level={5} ellipsis style={{ marginBottom: 8 }}>{course.title}</Title>
                                    <Text type="secondary">{course.instructor}</Text>
                                    <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Text strong style={{ color: '#f5222d', fontSize: 18 }}>
                                            {course.price > 0 ? `${course.price.toLocaleString()}đ` : 'Miễn phí'}
                                        </Text>
                                        <Button type="primary" size="small" style={{ borderRadius: 4 }}>
                                            Xem chi tiết
                                        </Button>
                                    </div>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                </div>
            </section>

            {/* Instructors Section */}
            <section style={{ ...sectionStyle, background: '#f8f9fa' }}>
                <div style={containerStyle}>
                    <div style={{ textAlign: 'center', marginBottom: 48 }}>
                        <Tag color="orange" style={{ marginBottom: 16 }}>GIẢNG VIÊN</Tag>
                        <Title level={2}>Đội Ngũ Giảng Viên Hàng Đầu</Title>
                    </div>
                    <Row gutter={[24, 24]} justify="center">
                        {instructors.map((ins, i) => (
                            <Col xs={24} sm={12} md={8} key={i}>
                                <Card style={{ textAlign: 'center', borderRadius: 16 }}>
                                    <div style={{ fontSize: 64, marginBottom: 16 }}>{ins.avatar}</div>
                                    <Title level={4}>{ins.name}</Title>
                                    <Tag color="purple">{ins.specialty}</Tag>
                                    <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center', gap: 24 }}>
                                        <div>
                                            <Text strong style={{ display: 'block' }}>{ins.students}</Text>
                                            <Text type="secondary">Học viên</Text>
                                        </div>
                                        <div>
                                            <Text strong style={{ display: 'block' }}>⭐ {ins.rating}</Text>
                                            <Text type="secondary">Đánh giá</Text>
                                        </div>
                                    </div>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                </div>
            </section>

            {/* Testimonials */}
            <section style={sectionStyle}>
                <div style={containerStyle}>
                    <div style={{ textAlign: 'center', marginBottom: 48 }}>
                        <Tag color="cyan" style={{ marginBottom: 16 }}>ĐÁNH GIÁ</Tag>
                        <Title level={2}>Học Viên Nói Gì?</Title>
                    </div>
                    <Row gutter={[24, 24]}>
                        {testimonials.map((t, i) => (
                            <Col xs={24} md={8} key={i}>
                                <Card style={{ height: '100%', borderRadius: 16 }}>
                                    <Rate disabled defaultValue={t.rating} style={{ marginBottom: 16 }} />
                                    <Paragraph style={{ fontSize: 15, fontStyle: 'italic', color: '#666' }}>
                                        "{t.content}"
                                    </Paragraph>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 24 }}>
                                        <div style={{ fontSize: 40 }}>{t.avatar}</div>
                                        <div>
                                            <Text strong>{t.name}</Text>
                                            <br />
                                            <Text type="secondary">{t.role}</Text>
                                        </div>
                                    </div>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                </div>
            </section>

            {/* CTA Section */}
            <section style={{
                background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                padding: '80px 0',
                textAlign: 'center'
            }}>
                <div style={containerStyle}>
                    <Title level={2} style={{ color: 'white', marginBottom: 16 }}>
                        Sẵn Sàng Bắt Đầu Hành Trình?
                    </Title>
                    <Paragraph style={{ color: 'rgba(255,255,255,0.9)', fontSize: 18, marginBottom: 32 }}>
                        Đăng ký ngay hôm nay và nhận ưu đãi 50% cho khóa học đầu tiên
                    </Paragraph>
                    <Space size="large">
                        <Button
                            size="large"
                            onClick={() => navigate('/auth')}
                            style={{
                                height: 56,
                                paddingInline: 48,
                                fontSize: 16,
                                background: 'white',
                                color: '#11998e',
                                border: 'none',
                                borderRadius: 28,
                                fontWeight: 600,
                            }}
                        >
                            <RocketOutlined /> Đăng ký miễn phí
                        </Button>
                        <Button
                            size="large"
                            ghost
                            onClick={() => navigate('/contact')}
                            style={{
                                height: 56,
                                paddingInline: 48,
                                fontSize: 16,
                                borderRadius: 28,
                                color: 'white',
                                borderColor: 'white'
                            }}
                        >
                            Liên hệ tư vấn
                        </Button>
                    </Space>
                </div>
            </section>

            <PublicFooter />
        </div>
    );
};

export default LandingPage;







