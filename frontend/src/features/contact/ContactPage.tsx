import React, { useState } from 'react';
import { Typography, Form, Input, Button, Card, Row, Col, message, Space, Divider } from 'antd';
import {
    PhoneOutlined, MailOutlined, EnvironmentOutlined,
    SendOutlined, FacebookOutlined, YoutubeOutlined, LinkedinOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import PublicHeader from '../../components/layout/PublicHeader';
import PublicFooter from '../../components/layout/PublicFooter';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const ContactPage: React.FC = () => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (values: any) => {
        setLoading(true);
        try {
            await axiosClient.post('/contact', values);
            message.success('Gửi liên hệ thành công! Chúng tôi sẽ phản hồi sớm nhất.');
            form.resetFields();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        } finally {
            setLoading(false);
        }
    };

    const containerStyle = { maxWidth: 1200, margin: '0 auto', padding: '0 24px' };

    const contactInfo = [
        { icon: <PhoneOutlined style={{ fontSize: 24 }} />, title: 'Điện thoại', content: '1900 1234 (8:00 - 22:00)', color: '#64748b' },
        { icon: <MailOutlined style={{ fontSize: 24 }} />, title: 'Email', content: 'support@eduonline.vn', color: '#52c41a' },
        { icon: <EnvironmentOutlined style={{ fontSize: 24 }} />, title: 'Địa chỉ', content: '123 Nguyễn Văn Linh, Quận 7, TP.HCM', color: '#faad14' },
    ];

    return (
        <div style={{ background: '#f8f9fa', minHeight: '100vh' }}>
            <PublicHeader />

            {/* Hero */}
            <section style={{
                background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                paddingTop: 140,
                paddingBottom: 80,
                textAlign: 'center'
            }}>
                <div style={containerStyle}>
                    <Title style={{ color: 'white', marginBottom: 16 }}>Liên Hệ Với Chúng Tôi</Title>
                    <Paragraph style={{ color: 'rgba(255,255,255,0.9)', fontSize: 18 }}>
                        Chúng tôi luôn sẵn sàng hỗ trợ bạn 24/7
                    </Paragraph>
                </div>
            </section>

            {/* Contact Info Cards */}
            <section style={{ marginTop: -40, position: 'relative', zIndex: 2 }}>
                <div style={containerStyle}>
                    <Row gutter={[24, 24]}>
                        {contactInfo.map((info, i) => (
                            <Col xs={24} md={8} key={i}>
                                <Card style={{ textAlign: 'center', borderRadius: 12, height: '100%' }}>
                                    <div style={{
                                        width: 60, height: 60, borderRadius: '50%',
                                        background: `${info.color}15`,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        margin: '0 auto 16px', color: info.color
                                    }}>
                                        {info.icon}
                                    </div>
                                    <Title level={5}>{info.title}</Title>
                                    <Text>{info.content}</Text>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                </div>
            </section>

            {/* Contact Form */}
            <section style={{ padding: '60px 0' }}>
                <div style={containerStyle}>
                    <Row gutter={[48, 32]}>
                        <Col xs={24} lg={12}>
                            <Card style={{ borderRadius: 12, height: '100%' }}>
                                <Title level={4}>Gửi Tin Nhắn</Title>
                                <Form form={form} layout="vertical" onFinish={handleSubmit}>
                                    <Row gutter={16}>
                                        <Col xs={24} md={12}>
                                            <Form.Item
                                                name="name"
                                                label="Họ và tên"
                                                rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
                                            >
                                                <Input placeholder="Nguyễn Văn A" size="large" />
                                            </Form.Item>
                                        </Col>
                                        <Col xs={24} md={12}>
                                            <Form.Item
                                                name="email"
                                                label="Email"
                                                rules={[
                                                    { required: true, message: 'Vui lòng nhập email' },
                                                    { type: 'email', message: 'Email không hợp lệ' }
                                                ]}
                                            >
                                                <Input placeholder="email@example.com" size="large" />
                                            </Form.Item>
                                        </Col>
                                    </Row>

                                    <Form.Item name="subject" label="Chủ đề">
                                        <Input placeholder="VD: Hỏi về khóa học Lập trình Web" size="large" />
                                    </Form.Item>

                                    <Form.Item
                                        name="message"
                                        label="Nội dung"
                                        rules={[{ required: true, message: 'Vui lòng nhập nội dung' }]}
                                    >
                                        <TextArea rows={5} placeholder="Nội dung tin nhắn của bạn..." />
                                    </Form.Item>

                                    <Button
                                        type="primary"
                                        htmlType="submit"
                                        size="large"
                                        icon={<SendOutlined />}
                                        loading={loading}
                                        style={{
                                            background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                            border: 'none'
                                        }}
                                    >
                                        Gửi tin nhắn
                                    </Button>
                                </Form>
                            </Card>
                        </Col>

                        <Col xs={24} lg={12}>
                            <Card style={{ borderRadius: 12, height: '100%' }}>
                                <Title level={4}>Câu Hỏi Thường Gặp</Title>

                                <div style={{ marginBottom: 24 }}>
                                    <Title level={5} style={{ marginBottom: 8 }}>
                                        Làm sao để mua khóa học?
                                    </Title>
                                    <Text type="secondary">
                                        Bạn chọn khóa học → Click "Mua khóa học" → Chuyển khoản →
                                        Gửi ảnh chuyển khoản → Admin duyệt → Bắt đầu học!
                                    </Text>
                                </div>

                                <div style={{ marginBottom: 24 }}>
                                    <Title level={5} style={{ marginBottom: 8 }}>
                                        Khóa học có thời hạn không?
                                    </Title>
                                    <Text type="secondary">
                                        Không! Sau khi mua, bạn có thể truy cập khóa học trọn đời,
                                        học đi học lại thoải mái.
                                    </Text>
                                </div>

                                <div style={{ marginBottom: 24 }}>
                                    <Title level={5} style={{ marginBottom: 8 }}>
                                        Có được hoàn tiền không?
                                    </Title>
                                    <Text type="secondary">
                                        Có! Chúng tôi cam kết hoàn tiền 100% trong 30 ngày nếu bạn
                                        không hài lòng với khóa học.
                                    </Text>
                                </div>

                                <Divider />

                                <Title level={5}>Theo dõi chúng tôi</Title>
                                <Space size="large">
                                    <Button type="text" icon={<FacebookOutlined style={{ fontSize: 24 }} />} />
                                    <Button type="text" icon={<YoutubeOutlined style={{ fontSize: 24 }} />} />
                                    <Button type="text" icon={<LinkedinOutlined style={{ fontSize: 24 }} />} />
                                </Space>
                            </Card>
                        </Col>
                    </Row>
                </div>
            </section>

            <PublicFooter />
        </div>
    );
};

export default ContactPage;







