import React, { useState, useEffect } from 'react';
import { Button, Drawer } from 'antd';
import { MenuOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import GlobalSearch from '../GlobalSearch';
import NotificationDropdown from '../common/NotificationDropdown';
import '../../App.css';

const PublicHeader: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [scrolled, setScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (userStr) setUser(JSON.parse(userStr));

        const handleScroll = () => {
            setScrolled(window.scrollY > 50);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const menuItems = [
        { key: '/', label: 'Trang chủ' },
        { key: '/courses', label: 'Khóa học' },
        { key: '/instructors', label: 'Giảng viên' },
        { key: '/contact', label: 'Liên hệ' },
    ];

    // Add favorites menu if user is logged in
    if (user) {
        menuItems.push({ key: '/favorites', label: 'Yêu thích' });
    }

    const isActive = (path: string) => location.pathname === path;
    // Màu sắc cố định - luôn là màu trắng với text màu tối
    const textColor = '#333';

    const headerStyle: React.CSSProperties = {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        background: 'rgba(255, 255, 255, 0.98)',
        backdropFilter: 'blur(10px)',
        boxShadow: '0 2px 20px rgba(0, 0, 0, 0.1)',
        transition: 'box-shadow 0.3s ease',
    };

    const containerStyle: React.CSSProperties = {
        maxWidth: 1200,
        margin: '0 auto',
        padding: '16px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
    };

    const logoVariants = {
        hover: { scale: 1.1, rotate: 5 },
        tap: { scale: 0.95 }
    };

    const menuItemVariants = {
        hover: { y: -2, scale: 1.05 },
        tap: { scale: 0.95 }
    };

    return (
        <>
            {/* Main Header */}
            <motion.header
                initial={{ y: -100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                style={headerStyle}
            >
                <div style={containerStyle}>
                    {/* Logo */}
                    <motion.div
                        variants={logoVariants}
                        whileHover="hover"
                        whileTap="tap"
                        onClick={() => navigate('/')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            cursor: 'pointer',
                            gap: 10
                        }}
                        className="animate-fade-in-left"
                    >
                        <motion.div
                            animate={{ rotate: [0, 10, -10, 0] }}
                            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                            style={{
                                width: 45,
                                height: 45,
                                borderRadius: 12,
                                background: 'linear-gradient(135deg, rgb(99, 102, 241) 0%, rgb(16, 185, 129) 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 24,
                                boxShadow: '0 4px 20px rgba(0, 86, 210, 0.4)'
                            }}
                            className="animate-glow"
                        >
                            📚
                        </motion.div>
                        <div>
                            <motion.div
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.2 }}
                                style={{
                                    fontSize: 'clamp(16px, 2.5vw, 20px)',
                                    fontWeight: 700,
                                    color: 'rgb(99, 102, 241)',
                                    lineHeight: 1.2,
                                    background: 'linear-gradient(135deg, rgb(99, 102, 241) 0%, rgb(16, 185, 129) 100%)',
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                    backgroundClip: 'text'
                                }}
                            >
                                EduOnline
                            </motion.div>
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.3 }}
                                style={{
                                    fontSize: 'clamp(9px, 1.2vw, 11px)',
                                    color: '#999',
                                    letterSpacing: 1
                                }}
                            >
                                HỌC MỌI LÚC, MỌI NƠI
                            </motion.div>
                        </div>
                    </motion.div>

                    {/* Desktop Nav */}
                    <nav style={{ display: 'flex', gap: 'clamp(16px, 3vw, 28px)', alignItems: 'center' }} className="hide-mobile">
                        {menuItems.map((item, index) => (
                            <motion.a
                                key={item.key}
                                variants={menuItemVariants}
                                whileHover="hover"
                                whileTap="tap"
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1 * index }}
                                onClick={() => navigate(item.key)}
                                style={{
                                    color: textColor,
                                    fontWeight: isActive(item.key) ? 600 : 500,
                                    cursor: 'pointer',
                                    position: 'relative',
                                    padding: '8px 0',
                                    fontSize: 'clamp(13px, 1.5vw, 15px)',
                                    transition: 'all 0.3s ease',
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.color = 'rgb(99, 102, 241)'}
                                onMouseLeave={(e) => e.currentTarget.style.color = textColor}
                            >
                                {item.label}
                                <AnimatePresence>
                                    {isActive(item.key) && (
                                        <motion.span
                                            initial={{ width: 0 }}
                                            animate={{ width: '100%' }}
                                            exit={{ width: 0 }}
                                            transition={{ duration: 0.3 }}
                                            style={{
                                                position: 'absolute',
                                                bottom: 0,
                                                left: 0,
                                                height: 3,
                                                background: 'linear-gradient(135deg, rgb(99, 102, 241) 0%, rgb(16, 185, 129) 100%)',
                                                borderRadius: 3,
                                            }}
                                        />
                                    )}
                                </AnimatePresence>
                            </motion.a>
                        ))}
                    </nav>

                    {/* Desktop Actions */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.4 }}
                        style={{ display: 'flex', gap: 12, alignItems: 'center' }}
                        className="hide-mobile"
                    >
                        {/* Global Search */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.3 }}
                            style={{ width: 'clamp(200px, 25vw, 280px)' }}
                        >
                            <GlobalSearch />
                        </motion.div>

                        {user ? (
                            <>
                                {/* Notification Dropdown */}
                                <motion.div
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    <NotificationDropdown />
                                </motion.div>
                                <motion.div
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    <Button
                                        type="primary"
                                        icon={<UserOutlined />}
                                        onClick={() => navigate('/dashboard')}
                                        className="btn-animated"
                                        style={{
                                            borderRadius: 20,
                                            background: 'linear-gradient(135deg, rgb(99, 102, 241) 0%, rgb(16, 185, 129) 100%)',
                                            border: 'none',
                                            height: 40,
                                            paddingInline: 20,
                                            boxShadow: '0 4px 15px rgba(0, 86, 210, 0.3)'
                                        }}
                                    >
                                        {user.username}
                                    </Button>
                                </motion.div>
                            </>
                        ) : (
                            <>
                                <motion.div
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    <Button
                                        type="text"
                                        onClick={() => navigate('/auth')}
                                        style={{
                                            color: textColor,
                                            fontWeight: 500,
                                            fontSize: 'clamp(13px, 1.5vw, 15px)'
                                        }}
                                    >
                                        Đăng nhập
                                    </Button>
                                </motion.div>
                                <motion.div
                                    whileHover={{ scale: 1.05, y: -2 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    <Button
                                        onClick={() => navigate('/auth')}
                                        className="btn-animated"
                                        style={{
                                            borderRadius: 20,
                                            background: 'linear-gradient(135deg, rgb(99, 102, 241) 0%, rgb(16, 185, 129) 100%)',
                                            color: 'white',
                                            border: 'none',
                                            fontWeight: 600,
                                            height: 40,
                                            paddingInline: 'clamp(16px, 3vw, 24px)',
                                            boxShadow: '0 4px 20px rgba(0, 86, 210, 0.4)',
                                            fontSize: 'clamp(13px, 1.5vw, 15px)'
                                        }}
                                    >
                                        Bắt đầu học
                                    </Button>
                                </motion.div>
                            </>
                        )}
                    </motion.div>

                    {/* Mobile Menu Button */}
                    <motion.div
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="show-mobile-only"
                    >
                        <Button
                            icon={<MenuOutlined />}
                            onClick={() => setMobileMenuOpen(true)}
                            style={{
                                color: textColor,
                                border: 'none',
                                background: 'transparent',
                                fontSize: 20,
                            }}
                        />
                    </motion.div>

                    {/* Mobile Drawer */}
                    <Drawer
                        title={
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <span style={{ fontSize: 24 }}>📚</span>
                                <span style={{ fontSize: 18, fontWeight: 700, color: '#64748b' }}>EduOnline</span>
                            </div>
                        }
                        placement="right"
                        onClose={() => setMobileMenuOpen(false)}
                        open={mobileMenuOpen}
                        width={300}
                    >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {/* Mobile Search */}
                            <div style={{ marginBottom: 16 }}>
                                <GlobalSearch />
                            </div>

                            {menuItems.map(item => (
                                <Button
                                    key={item.key}
                                    type={isActive(item.key) ? 'primary' : 'text'}
                                    block
                                    onClick={() => { navigate(item.key); setMobileMenuOpen(false); }}
                                    style={{
                                        textAlign: 'left',
                                        height: 50,
                                        fontSize: 16,
                                        borderRadius: 8,
                                    }}
                                >
                                    {item.label}
                                </Button>
                            ))}

                            <div style={{ borderTop: '1px solid #f0f0f0', margin: '16px 0', paddingTop: 16 }}>
                                {user ? (
                                    <Button
                                        type="primary"
                                        block
                                        size="large"
                                        onClick={() => { navigate('/dashboard'); setMobileMenuOpen(false); }}
                                        style={{ borderRadius: 8 }}
                                    >
                                        Vào Dashboard
                                    </Button>
                                ) : (
                                    <>
                                        <Button
                                            type="primary"
                                            block
                                            size="large"
                                            onClick={() => { navigate('/auth'); setMobileMenuOpen(false); }}
                                            style={{
                                                borderRadius: 8,
                                                marginBottom: 8,
                                                background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                                                border: 'none'
                                            }}
                                        >
                                            Đăng ký học
                                        </Button>
                                        <Button
                                            block
                                            size="large"
                                            onClick={() => { navigate('/auth'); setMobileMenuOpen(false); }}
                                            style={{ borderRadius: 8 }}
                                        >
                                            Đăng nhập
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    </Drawer>
                </div>
            </motion.header>

            {/* Responsive CSS */}
            <style>{`
                .hide-mobile { display: flex !important; }
                .show-mobile-only { display: none !important; }
                
                @media (max-width: 992px) {
                    .hide-mobile { display: none !important; }
                    .show-mobile-only { display: flex !important; }
                }
                
                @media (max-width: 768px) {
                    header {
                        padding: 12px 16px !important;
                    }
                }
            `}</style>
        </>
    );
};

export default PublicHeader;
