import React, { useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, message } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const AuthPage: React.FC = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const onFinish = async (values: any) => {
        setLoading(true);
        const endpoint = isLogin ? '/auth/login' : '/auth/register';

        try {
            const { data } = await axiosClient.post(endpoint, values);

            if (isLogin) {
                localStorage.setItem('token', data.access_token);
                localStorage.setItem('user', JSON.stringify(data.user));
                message.success('Login successful!');
                navigate('/dashboard');
            } else {
                setIsLogin(true);
                message.success('Registration successful! Please login.');
            }
        } catch (err: any) {
            if (err.response?.data?.error) {
                message.error(err.response.data.error);
            } else {
                message.error('An error occurred. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f0f2f5'
        }}>
            <Card style={{ width: 400, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <Title level={3}>{isLogin ? 'Welcome Back' : 'Create Student Account'}</Title>
                    {!isLogin && <Text type="secondary">Register as a student to access courses</Text>}
                </div>

                <Form
                    name="auth_form"
                    onFinish={onFinish}
                    layout="vertical"
                    size="large"
                >
                    <Form.Item
                        name="username"
                        rules={[{ required: true, message: 'Please input your Username!' }]}
                    >
                        <Input prefix={<UserOutlined />} placeholder="Username" />
                    </Form.Item>

                    {!isLogin && (
                        <Form.Item
                            name="email"
                            rules={[{ required: true, message: 'Please input your Email!' }, { type: 'email', message: 'Invalid email!' }]}
                        >
                            <Input prefix={<MailOutlined />} placeholder="Email" />
                        </Form.Item>
                    )}

                    <Form.Item
                        name="password"
                        rules={[{ required: true, message: 'Please input your Password!' }]}
                    >
                        <Input.Password prefix={<LockOutlined />} placeholder="Password" />
                    </Form.Item>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" block loading={loading}>
                            {isLogin ? 'Log in' : 'Register as Student'}
                        </Button>
                    </Form.Item>
                </Form>

                <div style={{ textAlign: 'center' }}>
                    <Button type="link" onClick={() => setIsLogin(!isLogin)}>
                        {isLogin ? "Don't have an account? Register" : 'Already have an account? Sign In'}
                    </Button>
                </div>
            </Card>
        </div>
    );
};

export default AuthPage;







