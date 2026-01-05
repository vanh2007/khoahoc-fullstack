import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Typography, Button, Card, Row, Col, Tag, Rate, Spin, Space,
    message, Divider, List, Avatar, Modal, Form, Input, Image
} from 'antd';
import {
    PlayCircleOutlined, ClockCircleOutlined, UserOutlined,
    CheckCircleOutlined, TrophyOutlined, SafetyCertificateOutlined,
    ShoppingCartOutlined, HeartOutlined, ShareAltOutlined, HeartFilled
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';
import PublicHeader from '../../components/layout/PublicHeader';
import PublicFooter from '../../components/layout/PublicFooter';
import CourseRatings from '../../components/CourseRatings';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const CourseDetail: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [course, setCourse] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [purchaseModal, setPurchaseModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [user, setUser] = useState<any>(null);
    const [ratingSummary, setRatingSummary] = useState<any>(null);
    const [isEnrolled, setIsEnrolled] = useState(false);
    const [form] = Form.useForm();
    const [adminAccount, setAdminAccount] = useState<any>(null);
    const [isFavorited, setIsFavorited] = useState(false);
    const [favoriteLoading, setFavoriteLoading] = useState(false);

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (userStr) setUser(JSON.parse(userStr));

        axiosClient.get(`/courses/${id}`)
            .then(res => setCourse(res.data))
            .catch(() => message.error('Không tìm thấy khóa học'))
            .finally(() => setLoading(false));

        // Fetch rating summary
        axiosClient.get(`/ratings/course/${id}/summary`)
            .then(res => setRatingSummary(res.data))
            .catch(() => { });

        // Check enrollment if logged in
        if (userStr) {
            axiosClient.get('/progress/my-learning')
                .then(res => {
                    const enrolled = res.data.some((item: any) => item.course.id === Number(id));
                    setIsEnrolled(enrolled);
                })
                .catch(() => { });
        }

        // Fetch admin account info
        axiosClient.get('/admin-accounts')
            .then(res => setAdminAccount(res.data))
            .catch(() => {
                // Fallback to default
                setAdminAccount({
                    bank_name: 'Vietcombank',
                    account_number: '1234567890',
                    account_holder: 'NGUYEN VAN A',
                    branch: 'Chi nhánh Hà Nội',
                    notes: 'Vui lòng chuyển khoản với nội dung: KHOAHOC [Mã khóa học] - [Tên đăng nhập]'
                });
            });

        // Check if course is favorited (if logged in)
        if (userStr) {
            axiosClient.get(`/favorites/check/${id}`)
                .then(res => setIsFavorited(res.data.is_favorited))
                .catch(() => { });
        }
    }, [id]);

    const handlePurchase = async (values: any) => {
        if (!user) {
            message.warning('Vui lòng đăng nhập để mua khóa học');
            navigate('/auth');
            return;
        }

        setSubmitting(true);
        try {
            await axiosClient.post('/purchases', {
                course_id: course.id,
                payment_proof: values.payment_proof,
                note: values.note
            });
            message.success('Yêu cầu mua khóa học đã được gửi! Vui lòng chờ admin xác nhận.');
            setPurchaseModal(false);
            form.resetFields();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        } finally {
            setSubmitting(false);
        }
    };

    const containerStyle = { maxWidth: 1200, margin: '0 auto', padding: '0 24px' };

    const features = [
        { icon: <PlayCircleOutlined />, text: 'Video chất lượng 4K' },
        { icon: <ClockCircleOutlined />, text: 'Truy cập trọn đời' },
        { icon: <TrophyOutlined />, text: 'Chứng chỉ hoàn thành' },
        { icon: <SafetyCertificateOutlined />, text: 'Hoàn tiền 30 ngày' },
    ];

    if (loading) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Spin size="large" />
            </div>
        );
    }

    if (!course) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Text>Không tìm thấy khóa học</Text>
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
                    <Row gutter={[48, 32]}>
                        <Col xs={24} lg={14}>
                            <div style={{ marginBottom: 16 }}>
                                <Tag color={course.level === 'Beginner' ? 'green' : course.level === 'Intermediate' ? 'blue' : 'red'}>
                                    {course.level || 'Beginner'}
                                </Tag>
                                {course.category && <Tag color="purple">{course.category}</Tag>}
                            </div>

                            <Title style={{ color: 'white', marginBottom: 16 }}>
                                {course.title}
                            </Title>

                            <Paragraph style={{ color: 'rgba(255,255,255,0.85)', fontSize: 16, marginBottom: 24 }}>
                                {course.description}
                            </Paragraph>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
                                <Rate disabled allowHalf value={ratingSummary?.average || 0} style={{ color: '#fadb14' }} />
                                <Text style={{ color: 'rgba(255,255,255,0.8)' }}>({ratingSummary?.total || 0} đánh giá)</Text>
                                <Text style={{ color: 'rgba(255,255,255,0.8)' }}>|</Text>
                                <Text style={{ color: 'rgba(255,255,255,0.8)' }}>
                                    <UserOutlined /> 1,234 học viên
                                </Text>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <Avatar 
                                    src={course.instructor_avatar ? getAssetUrl(course.instructor_avatar) : undefined}
                                    icon={!course.instructor_avatar && <UserOutlined />}
                                    style={{ background: course.instructor_avatar ? undefined : '#64748b' }}
                                >
                                    {!course.instructor_avatar && course.instructor?.charAt(0).toUpperCase()}
                                </Avatar>
                                <div>
                                    <Text style={{ color: 'rgba(255,255,255,0.6)' }}>Giảng viên</Text>
                                    <br />
                                    <Text strong style={{ color: 'white' }}>{course.instructor}</Text>
                                </div>
                            </div>
                        </Col>

                        <Col xs={24} lg={10}>
                            {/* Course Card */}
                            <Card style={{ borderRadius: 16, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
                                {/* Video/Image Preview */}
                                <div style={{
                                    height: 200,
                                    margin: -24,
                                    marginBottom: 24,
                                    position: 'relative',
                                    overflow: 'hidden',
                                    background: !course.image_url ? 'linear-gradient(135deg, #64748b 0%, #475569 100%)' : '#000'
                                }}>
                                    {course.image_url && (
                                        <img
                                            src={getAssetUrl(course.image_url) || ''}
                                            alt={course.title}
                                            style={{
                                                width: '100%',
                                                height: '100%',
                                                objectFit: 'cover',
                                                position: 'absolute',
                                                top: 0,
                                                left: 0
                                            }}
                                            onError={(e) => {
                                                // Fallback nếu ảnh lỗi
                                                const target = e.target as HTMLImageElement;
                                                target.style.display = 'none';
                                                if (target.parentElement) {
                                                    target.parentElement.style.background = 'linear-gradient(135deg, #64748b 0%, #475569 100%)';
                                                }
                                            }}
                                        />
                                    )}
                                    <div style={{
                                        position: 'absolute',
                                        top: '50%',
                                        left: '50%',
                                        transform: 'translate(-50%, -50%)',
                                        zIndex: 1
                                    }}>
                                        <Button
                                            type="primary"
                                            shape="circle"
                                            size="large"
                                            icon={<PlayCircleOutlined style={{ fontSize: 24 }} />}
                                            style={{
                                                width: 64,
                                                height: 64,
                                                background: 'rgba(255,255,255,0.9)',
                                                color: '#64748b',
                                                border: 'none'
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Price */}
                                <div style={{ marginBottom: 24 }}>
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
                                        <Title level={2} style={{ margin: 0, color: '#f5222d' }}>
                                            {course.price > 0 ? `${course.price.toLocaleString()}đ` : 'Miễn phí'}
                                        </Title>
                                        {course.original_price > course.price && (
                                            <Text delete type="secondary" style={{ fontSize: 18 }}>
                                                {course.original_price.toLocaleString()}đ
                                            </Text>
                                        )}
                                    </div>
                                    {course.original_price > course.price && (
                                        <Tag color="red" style={{ marginTop: 8 }}>
                                            Tiết kiệm {((1 - course.price / course.original_price) * 100).toFixed(0)}%
                                        </Tag>
                                    )}
                                </div>

                                {/* CTA Buttons */}
                                <Space orientation="vertical" style={{ width: '100%' }} size="middle">
                                    {!course.is_published || course.status !== 'approved' || course.is_active === false ? (
                                        <Button
                                            type="default"
                                            size="large"
                                            block
                                            disabled
                                            style={{
                                                height: 50,
                                                fontSize: 16
                                            }}
                                        >
                                            Khóa học hiện không khả dụng
                                        </Button>
                                    ) : isEnrolled ? (
                                        <Button
                                            type="primary"
                                            size="large"
                                            block
                                            icon={<PlayCircleOutlined />}
                                            onClick={() => navigate(`/learn/${course.id}`)}
                                            style={{
                                                height: 50,
                                                background: 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)',
                                                border: 'none',
                                                fontSize: 16,
                                                fontWeight: 600
                                            }}
                                        >
                                            Vào học ngay
                                        </Button>
                                    ) : (
                                        <Button
                                            type="primary"
                                            size="large"
                                            block
                                            icon={<ShoppingCartOutlined />}
                                            onClick={() => {
                                                if (!user) {
                                                    message.warning('Vui lòng đăng nhập để mua khóa học');
                                                    navigate('/auth');
                                                } else if (course.price === 0) {
                                                    // Free course - enroll directly
                                                    message.info('Đang xử lý đăng ký...');
                                                    axiosClient.post(`/enrollment/enroll/${course.id}`)
                                                        .then(() => {
                                                            message.success('Đăng ký thành công!');
                                                            window.location.reload();
                                                        })
                                                        .catch((err: any) => message.error(err.response?.data?.error || 'Lỗi đăng ký'));
                                                } else {
                                                    setPurchaseModal(true);
                                                }
                                            }}
                                            style={{
                                                height: 50,
                                                background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                                border: 'none',
                                                fontSize: 16,
                                                fontWeight: 600
                                            }}
                                        >
                                            {course.price > 0 ? 'Mua khóa học' : 'Đăng ký miễn phí'}
                                        </Button>
                                    )}

                                    <div style={{ display: 'flex', gap: 12 }}>
                                        <Button 
                                            size="large" 
                                            style={{ flex: 1 }} 
                                            icon={isFavorited ? <HeartFilled style={{ color: '#f5222d' }} /> : <HeartOutlined />}
                                            onClick={async () => {
                                                if (!user) {
                                                    message.warning('Vui lòng đăng nhập để thêm vào yêu thích');
                                                    navigate('/auth');
                                                    return;
                                                }
                                                setFavoriteLoading(true);
                                                try {
                                                    await axiosClient.post(`/favorites/toggle/${course.id}`);
                                                    setIsFavorited(!isFavorited);
                                                    message.success(isFavorited ? 'Đã xóa khỏi yêu thích' : 'Đã thêm vào yêu thích');
                                                } catch (error: any) {
                                                    message.error(error.response?.data?.error || 'Có lỗi xảy ra');
                                                } finally {
                                                    setFavoriteLoading(false);
                                                }
                                            }}
                                            loading={favoriteLoading}
                                        >
                                            {isFavorited ? 'Đã yêu thích' : 'Yêu thích'}
                                        </Button>
                                        <Button size="large" style={{ flex: 1 }} icon={<ShareAltOutlined />}>
                                            Chia sẻ
                                        </Button>
                                    </div>
                                </Space>

                                <Divider />

                                {/* Features */}
                                <List
                                    dataSource={features}
                                    renderItem={item => (
                                        <List.Item style={{ border: 'none', padding: '8px 0' }}>
                                            <Space>
                                                <span style={{ color: '#52c41a' }}>{item.icon}</span>
                                                <Text>{item.text}</Text>
                                            </Space>
                                        </List.Item>
                                    )}
                                />

                                {course.duration && (
                                    <div style={{ marginTop: 16, padding: 12, background: '#f5f5f5', borderRadius: 8 }}>
                                        <ClockCircleOutlined style={{ marginRight: 8 }} />
                                        <Text>Thời lượng: <strong>{course.duration}</strong></Text>
                                    </div>
                                )}
                            </Card>
                        </Col>
                    </Row>
                </div>
            </section>

            {/* Course Content */}
            <section style={{ padding: '60px 0' }}>
                <div style={containerStyle}>
                    <Row gutter={[48, 32]}>
                        <Col xs={24} lg={16}>
                            {/* What you'll learn */}
                            <Card style={{ marginBottom: 24, borderRadius: 12 }}>
                                <Title level={4}>Bạn sẽ học được gì?</Title>
                                <Row gutter={[16, 12]}>
                                    {['Nắm vững kiến thức nền tảng', 'Thực hành qua dự án thực tế',
                                        'Kỹ năng làm việc chuyên nghiệp', 'Tư duy giải quyết vấn đề'].map((item, i) => (
                                            <Col xs={24} md={12} key={i}>
                                                <Space>
                                                    <CheckCircleOutlined style={{ color: '#52c41a' }} />
                                                    <Text>{item}</Text>
                                                </Space>
                                            </Col>
                                        ))}
                                </Row>
                            </Card>

                            {/* Course Description */}
                            <Card style={{ marginBottom: 24, borderRadius: 12 }}>
                                <Title level={4}>Mô tả khóa học</Title>
                                <Paragraph style={{ whiteSpace: 'pre-wrap' }}>
                                    {course.content || course.description || 'Nội dung chi tiết sẽ được cập nhật.'}
                                </Paragraph>
                            </Card>

                            {/* Instructor */}
                            <Card style={{ borderRadius: 12, marginBottom: 24 }}>
                                <Title level={4}>Giảng viên</Title>
                                <div style={{ display: 'flex', gap: 16 }}>
                                    <Avatar size={80} style={{ background: '#64748b' }}>
                                        {course.instructor?.charAt(0).toUpperCase()}
                                    </Avatar>
                                    <div>
                                        <Title level={5} style={{ margin: 0 }}>{course.instructor}</Title>
                                        <Text type="secondary">Chuyên gia đào tạo</Text>
                                        <Paragraph style={{ marginTop: 8 }}>
                                            Giảng viên với nhiều năm kinh nghiệm trong lĩnh vực đào tạo và thực chiến.
                                        </Paragraph>
                                    </div>
                                </div>
                            </Card>

                            {/* Course Ratings */}
                            <Card style={{ borderRadius: 12 }}>
                                <Title level={4}>Đánh giá khóa học</Title>
                                <CourseRatings courseId={Number(id)} canRate={isEnrolled} />
                            </Card>
                        </Col>

                        <Col xs={24} lg={8}>
                            {/* Related courses placeholder */}
                            <Card style={{ borderRadius: 12 }}>
                                <Title level={5}>Khóa học liên quan</Title>
                                <Text type="secondary">Đang cập nhật...</Text>
                            </Card>
                        </Col>
                    </Row>
                </div>
            </section>

            {/* Purchase Modal */}
            <Modal
                title="Xác nhận mua khóa học"
                open={purchaseModal}
                onCancel={() => setPurchaseModal(false)}
                footer={null}
            >
                <div style={{ marginBottom: 24 }}>
                    <Card style={{ background: '#f5f5f5' }}>
                        <div style={{ display: 'flex', gap: 16 }}>
                            <div style={{
                                width: 80,
                                height: 60,
                                borderRadius: 8,
                                backgroundImage: course.image_url ? `url(${getAssetUrl(course.image_url)})` : undefined,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                backgroundRepeat: 'no-repeat',
                                background: !course.image_url ? 'linear-gradient(135deg, #64748b 0%, #475569 100%)' : undefined
                            }} />
                            <div>
                                <Text strong>{course.title}</Text>
                                <br />
                                <Text type="danger" strong style={{ fontSize: 18 }}>
                                    {course.price.toLocaleString()}đ
                                </Text>
                            </div>
                        </div>
                    </Card>
                </div>

                <Card style={{ marginBottom: 24, background: '#e6f7ff', border: '1px solid #91d5ff' }}>
                    <Title level={5}>📱 Thông tin thanh toán</Title>
                    {adminAccount ? (
                        <div>
                            <Paragraph style={{ marginBottom: 8 }}>
                                <strong>Ngân hàng:</strong> {adminAccount.bank_name}<br />
                                <strong>Số tài khoản:</strong> <Text code>{adminAccount.account_number}</Text><br />
                                <strong>Chủ tài khoản:</strong> {adminAccount.account_holder}<br />
                                {adminAccount.branch && (
                                    <>
                                        <strong>Chi nhánh:</strong> {adminAccount.branch}<br />
                                    </>
                                )}
                                <strong>Nội dung chuyển khoản:</strong><br />
                                <Text code style={{ background: '#fff', padding: '4px 8px', borderRadius: 4, display: 'inline-block', marginTop: 4 }}>
                                    KHOAHOC {course.id} - {user?.username}
                                </Text>
                            </Paragraph>
                            {adminAccount.qr_code_url && (
                                <div style={{ marginTop: 16, textAlign: 'center' }}>
                                    <Image
                                        src={adminAccount.qr_code_url}
                                        width={200}
                                        alt="QR Code"
                                        preview={false}
                                    />
                                    <br />
                                    <Text type="secondary" style={{ fontSize: 12 }}>Quét mã QR để chuyển khoản</Text>
                                </div>
                            )}
                            {adminAccount.notes && (
                                <div style={{ marginTop: 12, padding: 8, background: '#fff', borderRadius: 4 }}>
                                    <Text type="secondary" style={{ fontSize: 12 }}>{adminAccount.notes}</Text>
                                </div>
                            )}
                        </div>
                    ) : (
                        <Paragraph>
                            <strong>Ngân hàng:</strong> Vietcombank<br />
                            <strong>Số TK:</strong> 1234567890<br />
                            <strong>Chủ TK:</strong> NGUYEN VAN A<br />
                            <strong>Nội dung:</strong> KHOAHOC {course.id} - {user?.username}
                        </Paragraph>
                    )}
                </Card>

                <Form form={form} layout="vertical" onFinish={handlePurchase}>
                    <Form.Item
                        name="payment_proof"
                        label="Link ảnh chứng minh thanh toán"
                        rules={[{ required: true, message: 'Vui lòng dán link ảnh chuyển khoản' }]}
                    >
                        <Input placeholder="https://i.imgur.com/xxx.jpg" />
                    </Form.Item>

                    <Form.Item name="note" label="Ghi chú (tùy chọn)">
                        <TextArea rows={2} placeholder="Ghi chú thêm..." />
                    </Form.Item>

                    <Button
                        type="primary"
                        htmlType="submit"
                        block
                        size="large"
                        loading={submitting}
                        style={{
                            background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                            border: 'none'
                        }}
                    >
                        Gửi yêu cầu mua
                    </Button>
                </Form>
            </Modal>

            <PublicFooter />
        </div>
    );
};

export default CourseDetail;







