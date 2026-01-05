import React, { useState, useEffect } from 'react';
import {
    Card, Form, Input, Button, Upload, Avatar, message, Tabs,
    Typography, Row, Col, Divider, Statistic, Space
} from 'antd';
import {
    UserOutlined, MailOutlined, PhoneOutlined, LockOutlined,
    CameraOutlined, BookOutlined, TrophyOutlined, ClockCircleOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';
import './ProfileSettings.css';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const ProfileSettingsPage: React.FC = () => {
    const [user, setUser] = useState<any>(null);
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [avatarLoading, setAvatarLoading] = useState(false);
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [profileForm] = Form.useForm();
    const [passwordForm] = Form.useForm();

    useEffect(() => {
        fetchProfile();
        fetchStats();
    }, []);

    const fetchProfile = async () => {
        try {
            const { data } = await axiosClient.get('/profile');
            setUser(data);
            profileForm.setFieldsValue(data);
        } catch (error) {
            message.error('Không thể tải thông tin profile');
        }
    };

    const fetchStats = async () => {
        try {
            const { data } = await axiosClient.get('/profile/stats');
            setStats(data);
        } catch (error) {
            console.error('Failed to fetch stats');
        }
    };

    const handleUpdateProfile = async (values: any) => {
        setLoading(true);
        try {
            const { data } = await axiosClient.put('/profile', values);
            setUser(data.user);
            localStorage.setItem('user', JSON.stringify(data.user));
            message.success('Cập nhật thông tin thành công!');
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        } finally {
            setLoading(false);
        }
    };

    const handleChangePassword = async (values: any) => {
        if (values.new_password !== values.confirm_password) {
            message.error('Mật khẩu xác nhận không khớp');
            return;
        }

        setPasswordLoading(true);
        try {
            await axiosClient.put('/profile/password', {
                current_password: values.current_password,
                new_password: values.new_password
            });
            message.success('Đổi mật khẩu thành công!');
            passwordForm.resetFields();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        } finally {
            setPasswordLoading(false);
        }
    };

    const handleAvatarUpload = async (file: File) => {
        const formData = new FormData();
        formData.append('avatar', file);

        setAvatarLoading(true);
        try {
            const { data } = await axiosClient.post('/profile/avatar', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setUser(data.user);
            localStorage.setItem('user', JSON.stringify(data.user));
            message.success('Cập nhật avatar thành công!');
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Có lỗi xảy ra');
        } finally {
            setAvatarLoading(false);
        }
        return false;
    };

    const tabItems = [
        {
            key: 'profile',
            label: 'Thông tin cá nhân',
            children: (
                <Form
                    form={profileForm}
                    layout="vertical"
                    onFinish={handleUpdateProfile}
                    className="profile-form"
                >
                    <Row gutter={24}>
                        <Col xs={24} md={12}>
                            <Form.Item
                                name="full_name"
                                label="Họ và tên"
                            >
                                <Input
                                    prefix={<UserOutlined />}
                                    placeholder="Nhập họ và tên"
                                    size="large"
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item
                                name="email"
                                label="Email"
                                rules={[{ type: 'email', message: 'Email không hợp lệ' }]}
                            >
                                <Input
                                    prefix={<MailOutlined />}
                                    placeholder="Nhập email"
                                    size="large"
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={24}>
                        <Col xs={24} md={12}>
                            <Form.Item
                                name="phone"
                                label="Số điện thoại"
                            >
                                <Input
                                    prefix={<PhoneOutlined />}
                                    placeholder="Nhập số điện thoại"
                                    size="large"
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item
                                name="username"
                                label="Tên đăng nhập"
                            >
                                <Input
                                    prefix={<UserOutlined />}
                                    disabled
                                    size="large"
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Form.Item
                        name="bio"
                        label="Giới thiệu bản thân"
                    >
                        <TextArea
                            rows={4}
                            placeholder="Viết đôi điều về bản thân..."
                            showCount
                            maxLength={500}
                        />
                    </Form.Item>

                    <Form.Item>
                        <Button
                            type="primary"
                            htmlType="submit"
                            loading={loading}
                            size="large"
                            className="save-btn"
                        >
                            Lưu thay đổi
                        </Button>
                    </Form.Item>
                </Form>
            )
        },
        {
            key: 'password',
            label: 'Đổi mật khẩu',
            children: (
                <Form
                    form={passwordForm}
                    layout="vertical"
                    onFinish={handleChangePassword}
                    className="password-form"
                >
                    <Form.Item
                        name="current_password"
                        label="Mật khẩu hiện tại"
                        rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}
                    >
                        <Input.Password
                            prefix={<LockOutlined />}
                            placeholder="Nhập mật khẩu hiện tại"
                            size="large"
                        />
                    </Form.Item>

                    <Form.Item
                        name="new_password"
                        label="Mật khẩu mới"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                            { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự' }
                        ]}
                    >
                        <Input.Password
                            prefix={<LockOutlined />}
                            placeholder="Nhập mật khẩu mới"
                            size="large"
                        />
                    </Form.Item>

                    <Form.Item
                        name="confirm_password"
                        label="Xác nhận mật khẩu mới"
                        rules={[{ required: true, message: 'Vui lòng xác nhận mật khẩu mới' }]}
                    >
                        <Input.Password
                            prefix={<LockOutlined />}
                            placeholder="Nhập lại mật khẩu mới"
                            size="large"
                        />
                    </Form.Item>

                    <Form.Item>
                        <Button
                            type="primary"
                            htmlType="submit"
                            loading={passwordLoading}
                            size="large"
                            className="save-btn"
                        >
                            Đổi mật khẩu
                        </Button>
                    </Form.Item>
                </Form>
            )
        }
    ];

    return (
        <div className="profile-settings-page">
            <Row gutter={[24, 24]}>
                {/* Left Column - Avatar & Stats */}
                <Col xs={24} lg={8}>
                    <Card className="avatar-card animate-fade-in">
                        <div className="avatar-section">
                            <Upload
                                accept="image/*"
                                showUploadList={false}
                                beforeUpload={handleAvatarUpload}
                            >
                                <div className="avatar-wrapper">
                                    <Avatar
                                        size={120}
                                        src={(() => {
                                            if (!user?.avatar) return undefined;
                                            const url = getAssetUrl(user.avatar);
                                            console.log('Profile Avatar URL:', { path: user.avatar, url });
                                            return url || undefined;
                                        })()}
                                        icon={!user?.avatar && <UserOutlined />}
                                        className="user-avatar"
                                        onError={(e) => {
                                            const avatarUrl = user?.avatar ? getAssetUrl(user.avatar) : null;
                                            console.error('Avatar load error:', {
                                                avatarPath: user?.avatar,
                                                fullUrl: avatarUrl,
                                                error: e
                                            });
                                        }}
                                    />
                                    <div className="avatar-overlay">
                                        <CameraOutlined />
                                    </div>
                                </div>
                            </Upload>
                            <Title level={4} style={{ marginTop: 16, marginBottom: 4 }}>
                                {user?.full_name || user?.username}
                            </Title>
                            <Text type="secondary">{user?.email}</Text>
                            <div className="role-badge" data-role={user?.role}>
                                {user?.role?.toUpperCase()}
                            </div>
                        </div>

                        {user?.bio && (
                            <Paragraph className="bio-text">
                                {user.bio}
                            </Paragraph>
                        )}
                    </Card>

                    {/* Stats Card */}
                    {stats && (
                        <Card className="stats-card animate-fade-in" style={{ marginTop: 16 }}>
                            <Title level={5}>Thống kê</Title>
                            <Space orientation="vertical" style={{ width: '100%' }} size="middle">
                                {user?.role === 'student' && (
                                    <>
                                        <Statistic
                                            title="Khóa học đã đăng ký"
                                            value={stats.enrolled_courses}
                                            prefix={<BookOutlined />}
                                        />
                                        <Divider style={{ margin: '12px 0' }} />
                                        <Statistic
                                            title="Bài học đã hoàn thành"
                                            value={stats.lessons_completed}
                                            prefix={<TrophyOutlined />}
                                        />
                                        <Divider style={{ margin: '12px 0' }} />
                                        <Statistic
                                            title="Bài kiểm tra đã làm"
                                            value={stats.quizzes_taken}
                                            prefix={<ClockCircleOutlined />}
                                        />
                                        {stats.average_quiz_score > 0 && (
                                            <>
                                                <Divider style={{ margin: '12px 0' }} />
                                                <Statistic
                                                    title="Điểm trung bình"
                                                    value={stats.average_quiz_score}
                                                    suffix="%"
                                                />
                                            </>
                                        )}
                                    </>
                                )}
                                {user?.role === 'instructor' && (
                                    <>
                                        <Statistic
                                            title="Khóa học đã tạo"
                                            value={stats.created_courses}
                                            prefix={<BookOutlined />}
                                        />
                                        <Divider style={{ margin: '12px 0' }} />
                                        <Statistic
                                            title="Tổng học viên"
                                            value={stats.total_students}
                                            prefix={<UserOutlined />}
                                        />
                                    </>
                                )}
                            </Space>
                        </Card>
                    )}
                </Col>

                {/* Right Column - Settings Tabs */}
                <Col xs={24} lg={16}>
                    <Card className="settings-card animate-fade-in">
                        <Title level={4}>Cài đặt tài khoản</Title>
                        <Tabs items={tabItems} />
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default ProfileSettingsPage;







