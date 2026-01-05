import React from 'react';
import { Row, Col, Typography, Space, Divider } from 'antd';
import { FacebookOutlined, YoutubeOutlined, InstagramOutlined, MailOutlined, PhoneOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import './PublicLayout.css';

const { Title, Text, Link } = Typography;

const PublicFooter: React.FC = () => {
    const navigate = useNavigate();

    return (
        <footer className="public-footer">
            <div className="footer-main">
                <div className="footer-container">
                    <Row gutter={[48, 32]}>
                        <Col xs={24} sm={12} lg={6}>
                            <div className="footer-brand">
                                <div className="footer-logo">
                                    <span className="logo-icon">📚</span>
                                    <span className="logo-text">EduOnline</span>
                                </div>
                                <Text className="footer-desc">
                                    Nền tảng học trực tuyến hàng đầu Việt Nam. Học mọi lúc, mọi nơi với các khóa học chất lượng cao.
                                </Text>
                            </div>
                        </Col>

                        <Col xs={24} sm={12} lg={6}>
                            <Title level={5} className="footer-title">Liên kết nhanh</Title>
                            <ul className="footer-links">
                                <li><a onClick={() => navigate('/')}>Trang chủ</a></li>
                                <li><a onClick={() => navigate('/courses')}>Khóa học</a></li>
                                <li><a onClick={() => navigate('/about')}>Giới thiệu</a></li>
                                <li><a onClick={() => navigate('/contact')}>Liên hệ</a></li>
                            </ul>
                        </Col>

                        <Col xs={24} sm={12} lg={6}>
                            <Title level={5} className="footer-title">Chính sách</Title>
                            <ul className="footer-links">
                                <li><a>Điều khoản sử dụng</a></li>
                                <li><a>Chính sách bảo mật</a></li>
                                <li><a>Hướng dẫn thanh toán</a></li>
                                <li><a>Câu hỏi thường gặp</a></li>
                            </ul>
                        </Col>

                        <Col xs={24} sm={12} lg={6}>
                            <Title level={5} className="footer-title">Liên hệ</Title>
                            <ul className="footer-contact">
                                <li><EnvironmentOutlined /> 123 Đường ABC, Quận 1, TP.HCM</li>
                                <li><PhoneOutlined /> 0123 456 789</li>
                                <li><MailOutlined /> contact@eduonline.vn</li>
                            </ul>
                            <Space size="large" className="social-links">
                                <a href="#" className="social-link"><FacebookOutlined /></a>
                                <a href="#" className="social-link"><YoutubeOutlined /></a>
                                <a href="#" className="social-link"><InstagramOutlined /></a>
                            </Space>
                        </Col>
                    </Row>
                </div>
            </div>

            <div className="footer-bottom">
                <div className="footer-container">
                    <Text>© 2026 EduOnline. All rights reserved.</Text>
                </div>
            </div>
        </footer>
    );
};

export default PublicFooter;







