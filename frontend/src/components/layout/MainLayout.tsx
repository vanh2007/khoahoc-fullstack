import { Layout, Menu, Tag, Avatar, Dropdown } from 'antd';
import {
    BookOutlined, DashboardOutlined, LogoutOutlined, TeamOutlined,
    ShoppingCartOutlined, HomeOutlined, KeyOutlined, MessageOutlined,
    AppstoreOutlined, FileSearchOutlined, UserOutlined, SettingOutlined,
    FileTextOutlined, BankOutlined, LineChartOutlined, MailOutlined, HeartOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import NotificationDropdown from '../common/NotificationDropdown';
import GlobalSearch from '../GlobalSearch';
import { getAssetUrl } from '../../utils/assetUrl';
import '../../App.css';

const { Header, Sider, Content } = Layout;

const MainLayout: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [collapsed, setCollapsed] = useState(false);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (!userStr) {
            navigate('/auth');
        } else {
            setUser(JSON.parse(userStr));
        }
    }, [navigate]);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/auth');
    };

    const userMenuItems = [
        {
            key: 'profile',
            icon: <SettingOutlined />,
            label: 'Cài đặt tài khoản',
            onClick: () => navigate('/profile'),
        },
        {
            type: 'divider' as const,
        },
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: 'Đăng xuất',
            onClick: handleLogout,
            danger: true,
        },
    ];

    const getMenuItems = () => {
        const items: any[] = [
            {
                key: '/',
                icon: <HomeOutlined />,
                label: 'Trang chủ',
            },
            {
                key: '/dashboard',
                icon: <DashboardOutlined />,
                label: 'Dashboard',
            },
        ];

        if (user?.role === 'admin') {
            items.push(
                {
                    key: '/users',
                    icon: <TeamOutlined />,
                    label: 'Quản lý Users',
                },
                {
                    key: '/manage-courses',
                    icon: <BookOutlined />,
                    label: 'Quản lý Khóa học',
                },
                {
                    key: '/course-review',
                    icon: <FileSearchOutlined />,
                    label: 'Duyệt Khóa học',
                },
                {
                    key: '/categories',
                    icon: <AppstoreOutlined />,
                    label: 'Danh mục',
                },
                {
                    key: '/purchases',
                    icon: <ShoppingCartOutlined />,
                    label: 'Yêu cầu mua',
                },
                {
                    key: '/invoices',
                    icon: <FileTextOutlined />,
                    label: 'Hóa đơn',
                },
                {
                    key: '/revenue-stats',
                    icon: <LineChartOutlined />,
                    label: 'Thống kê Doanh thu',
                },
                {
                    key: '/admin-accounts',
                    icon: <BankOutlined />,
                    label: 'Tài khoản Thanh toán',
                },
                {
                    key: '/gemini-keys',
                    icon: <KeyOutlined />,
                    label: 'Gemini API Keys',
                },
                {
                    key: '/support-chat',
                    icon: <MessageOutlined />,
                    label: 'Hỗ trợ Chat',
                },
                {
                    key: '/contacts',
                    icon: <MailOutlined />,
                    label: 'Tin nhắn Liên hệ',
                }
            );
        } else if (user?.role === 'instructor') {
            items.push(
                {
                    key: '/manage-courses',
                    icon: <BookOutlined />,
                    label: 'Khóa học của tôi',
                },
                {
                    key: '/support-chat',
                    icon: <MessageOutlined />,
                    label: 'Tin nhắn',
                }
            );
        } else if (user?.role === 'student') {
            items.push(
                {
                    key: '/my-courses',
                    icon: <BookOutlined />,
                    label: 'Khóa học của tôi',
                },
                {
                    key: '/favorites',
                    icon: <HeartOutlined />,
                    label: 'Yêu thích',
                },
                {
                    key: '/support-chat',
                    icon: <MessageOutlined />,
                    label: 'Hỗ trợ',
                }
            );
        }

        return items;
    };


    const contentVariants = {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -20 }
    };

    return (
        <Layout style={{ minHeight: '100vh', overflow: 'hidden' }}>
            <Sider
                collapsible
                collapsed={collapsed}
                onCollapse={(value: boolean) => setCollapsed(value)}
                breakpoint="lg"
                collapsedWidth={80}
                width={200}
                style={{
                    background: 'linear-gradient(180deg, rgb(99, 102, 241) 0%, rgb(16, 185, 129) 100%)',
                    boxShadow: '4px 0 20px rgba(0, 86, 210, 0.15)',
                    position: 'fixed',
                    height: '100vh',
                    left: 0,
                    top: 0,
                    zIndex: 100
                }}
            >
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    style={{
                        height: 64,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: collapsed ? 14 : 18,
                        background: 'rgba(255, 255, 255, 0.1)',
                        margin: '8px',
                        borderRadius: 12,
                        backdropFilter: 'blur(10px)'
                    }}
                    className="animate-fade-in-down"
                >
                    {collapsed ? '📚' : '📚 Learning'}
                </motion.div>
                <Menu
                    theme="dark"
                    mode="inline"
                    selectedKeys={[location.pathname]}
                    items={getMenuItems()}
                    onClick={({ key }: { key: string }) => navigate(key)}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        padding: '8px'
                    }}
                />
            </Sider>
            <Layout style={{ marginLeft: collapsed ? 80 : 200, transition: 'margin-left 0.3s ease' }}>
                <motion.header
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    style={{
                        padding: '0 clamp(16px, 3vw, 24px)',
                        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.98) 100%)',
                        backdropFilter: 'blur(10px)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        boxShadow: '0 2px 20px rgba(0, 86, 210, 0.08)',
                        position: 'sticky',
                        top: 0,
                        zIndex: 99,
                        height: 64
                    }}
                    className="animate-fade-in-down"
                >
                    <div style={{ flex: 1, maxWidth: 400, marginLeft: 16 }}>
                        <GlobalSearch />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <motion.div
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            style={{ marginRight: 8 }}
                        >
                            <NotificationDropdown />
                        </motion.div>
                        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
                            <motion.div
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    cursor: 'pointer',
                                    padding: '8px 12px',
                                    borderRadius: 12,
                                    transition: 'all 0.3s ease',
                                    background: 'rgba(0, 86, 210, 0.05)'
                                }}
                                className="hover-lift"
                            >
                                <Avatar
                                    src={(() => {
                                        if (!user?.avatar) return undefined;
                                        const url = getAssetUrl(user.avatar);
                                        console.log('Avatar URL:', { path: user.avatar, url });
                                        return url || undefined;
                                    })()}
                                    icon={!user?.avatar && <UserOutlined />}
                                    style={{
                                        marginRight: 8,
                                        background: user?.avatar ? undefined : 'linear-gradient(135deg, rgb(99, 102, 241) 0%, rgb(16, 185, 129) 100%)',
                                        boxShadow: '0 4px 12px rgba(0, 86, 210, 0.3)'
                                    }}
                                    onError={(e) => {
                                        const avatarUrl = user?.avatar ? getAssetUrl(user.avatar) : null;
                                        console.error('Avatar load error:', {
                                            avatarPath: user?.avatar,
                                            fullUrl: avatarUrl,
                                            error: e
                                        });
                                    }}
                                />
                                <span style={{ marginRight: '8px' }}>
                                    <strong style={{ display: 'block', fontSize: 14 }}>{user?.full_name || user?.username}</strong>
                                    <Tag
                                        color={user?.role === 'admin' ? 'red' : user?.role === 'instructor' ? 'blue' : 'green'}
                                        style={{ marginTop: 4, fontSize: 11 }}
                                    >
                                        {user?.role?.toUpperCase()}
                                    </Tag>
                                </span>
                            </motion.div>
                        </Dropdown>
                    </div>
                </motion.header>
                <Content style={{
                    margin: '12px',
                    background: 'linear-gradient(135deg, rgba(248, 250, 252, 0.5) 0%, rgba(241, 245, 249, 0.5) 100%)',
                    minHeight: 'calc(100vh - 88px)'
                }}>
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={location.pathname}
                            variants={contentVariants}
                            initial="initial"
                            animate="animate"
                            exit="exit"
                            transition={{ duration: 0.3 }}
                            style={{
                                padding: 'clamp(12px, 2vw, 20px)',
                                minHeight: 360,
                                background: 'white',
                                borderRadius: '12px',
                                boxShadow: '0 4px 20px rgba(0, 86, 210, 0.08)'
                            }}
                            className="card-enhanced"
                        >
                            <Outlet />
                        </motion.div>
                    </AnimatePresence>
                </Content>
            </Layout>
        </Layout>
    );
};

export default MainLayout;








