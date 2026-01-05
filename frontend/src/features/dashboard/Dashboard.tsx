import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Typography, Spin } from 'antd';
import {
    UserOutlined, BookOutlined, ShoppingCartOutlined, DollarOutlined,
    RiseOutlined, TeamOutlined, TrophyOutlined, ClockCircleOutlined
} from '@ant-design/icons';
import {
    LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import axiosClient from '../../api/axiosClient';
import './Dashboard.css';

const { Title, Text } = Typography;

const COLORS = ['rgb(0, 86, 210)', 'rgb(139, 92, 246)', 'rgb(236, 72, 153)', '#22c55e', '#faad14', '#06b6d4'];

const Dashboard: React.FC = () => {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<any>(null);
    const [revenueData, setRevenueData] = useState<any[]>([]);
    const [enrollmentData, setEnrollmentData] = useState<any[]>([]);
    const [popularCourses, setPopularCourses] = useState<any[]>([]);
    const [userGrowth, setUserGrowth] = useState<any[]>([]);
    const [learningProgress, setLearningProgress] = useState<any[]>([]);
    const [courseProgress, setCourseProgress] = useState<any[]>([]);

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (userStr) {
            const userData = JSON.parse(userStr);
            setUser(userData);

            if (userData.role === 'admin') {
                fetchAdminStats();
            } else if (userData.role === 'instructor') {
                fetchInstructorStats();
            } else {
                fetchStudentStats();
            }
        }
    }, []);

    const fetchAdminStats = async () => {
        try {
            const [overview, revenue, enrollments, popular, growth] = await Promise.all([
                axiosClient.get('/statistics/overview'),
                axiosClient.get('/statistics/revenue?months=6'),
                axiosClient.get('/statistics/enrollments?months=6'),
                axiosClient.get('/statistics/popular-courses?limit=5'),
                axiosClient.get('/statistics/user-growth?months=6')
            ]);

            setStats(overview.data);
            setRevenueData(revenue.data);
            setEnrollmentData(enrollments.data);
            setPopularCourses(popular.data);
            setUserGrowth(growth.data);
        } catch (error) {
            console.error('Failed to fetch stats');
        } finally {
            setLoading(false);
        }
    };

    const fetchInstructorStats = async () => {
        try {
            const { data } = await axiosClient.get('/profile/stats');
            setStats(data);
        } catch (error) {
            console.error('Failed to fetch stats');
        } finally {
            setLoading(false);
        }
    };

    const fetchStudentStats = async () => {
        try {
            const [statsRes, progressRes, courseRes] = await Promise.all([
                axiosClient.get('/profile/stats'),
                axiosClient.get('/profile/learning-progress?months=6'),
                axiosClient.get('/profile/course-progress')
            ]);
            setStats(statsRes.data);
            setLearningProgress(progressRes.data);
            setCourseProgress(courseRes.data);
        } catch (error) {
            console.error('Failed to fetch stats');
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0
        }).format(value);
    };

    if (!user) return null;

    // Admin Dashboard
    if (user.role === 'admin') {
        return (
            <div className="dashboard-page">
                <Title level={2} className="page-title">
                    Dashboard Quản trị
                </Title>
                <Text type="secondary" className="welcome-text">
                    Xin chào, {user.username}! Đây là tổng quan hệ thống.
                </Text>

                {loading ? (
                    <div className="loading-container">
                        <Spin size="large" />
                    </div>
                ) : (
                    <>
                        {/* Stats Cards */}
                        <Row gutter={[12, 12]} className="stats-row">
                            <Col xs={24} sm={12} lg={6}>
                                <Card className="stat-card users animate-fade-in">
                                    <Statistic
                                        title="Tổng người dùng"
                                        value={stats?.users?.total || 0}
                                        prefix={<UserOutlined />}
                                        suffix={
                                            <span className="stat-change positive">
                                                +{stats?.users?.new_this_month || 0} tháng này
                                            </span>
                                        }
                                    />
                                    <div className="stat-details">
                                        <span><TeamOutlined /> {stats?.users?.students || 0} học viên</span>
                                        <span><BookOutlined /> {stats?.users?.instructors || 0} giảng viên</span>
                                    </div>
                                </Card>
                            </Col>
                            <Col xs={24} sm={12} lg={6}>
                                <Card className="stat-card courses animate-fade-in" style={{ animationDelay: '0.1s' }}>
                                    <Statistic
                                        title="Khóa học"
                                        value={stats?.courses?.published || 0}
                                        prefix={<BookOutlined />}
                                        suffix={`/ ${stats?.courses?.total || 0} tổng`}
                                    />
                                    <div className="stat-details">
                                        <span className="pending">
                                            {stats?.courses?.pending || 0} chờ duyệt
                                        </span>
                                    </div>
                                </Card>
                            </Col>
                            <Col xs={24} sm={12} lg={6}>
                                <Card className="stat-card enrollments animate-fade-in" style={{ animationDelay: '0.2s' }}>
                                    <Statistic
                                        title="Lượt đăng ký"
                                        value={stats?.enrollments?.total || 0}
                                        prefix={<ShoppingCartOutlined />}
                                        suffix={
                                            <span className="stat-change positive">
                                                +{stats?.enrollments?.new_this_month || 0}
                                            </span>
                                        }
                                    />
                                </Card>
                            </Col>
                            <Col xs={24} sm={12} lg={6}>
                                <Card className="stat-card revenue animate-fade-in" style={{ animationDelay: '0.3s' }}>
                                    <Statistic
                                        title="Doanh thu tháng này"
                                        value={stats?.revenue?.this_month || 0}
                                        formatter={(value) => formatCurrency(Number(value))}
                                        prefix={<DollarOutlined />}
                                    />
                                    <div className="stat-details">
                                        <span>Tổng: {formatCurrency(stats?.revenue?.total || 0)}</span>
                                    </div>
                                </Card>
                            </Col>
                        </Row>

                        {/* Charts Row */}
                        <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
                            {/* Revenue Chart */}
                            <Col xs={24} lg={12}>
                                <Card title="Doanh thu theo tháng" className="chart-card animate-fade-in">
                                    <ResponsiveContainer width="100%" height={300}>
                                        <AreaChart data={revenueData}>
                                            <defs>
                                                <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="rgb(0, 86, 210)" stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor="rgb(0, 86, 210)" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                            <XAxis dataKey="label" stroke="#999" />
                                            <YAxis
                                                stroke="#999"
                                                tickFormatter={(value) => `${(value / 1000000).toFixed(0)}M`}
                                            />
                                            <Tooltip
                                                formatter={(value) => [formatCurrency(Number(value || 0)), 'Doanh thu']}
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="revenue"
                                                stroke="rgb(0, 86, 210)"
                                                strokeWidth={3}
                                                fill="url(#revenueGradient)"
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </Card>
                            </Col>

                            {/* Enrollment Chart */}
                            <Col xs={24} lg={12}>
                                <Card title="Lượt đăng ký theo tháng" className="chart-card animate-fade-in">
                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart data={enrollmentData}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                            <XAxis dataKey="label" stroke="#999" />
                                            <YAxis stroke="#999" />
                                            <Tooltip />
                                            <Bar
                                                dataKey="count"
                                                name="Đăng ký"
                                                fill="url(#barGradient)"
                                                radius={[4, 4, 0, 0]}
                                            />
                                            <defs>
                                                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="rgb(139, 92, 246)" />
                                                    <stop offset="100%" stopColor="rgb(0, 86, 210)" />
                                                </linearGradient>
                                            </defs>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </Card>
                            </Col>
                        </Row>

                        {/* More Charts */}
                        <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
                            {/* Popular Courses */}
                            <Col xs={24} lg={12}>
                                <Card title="Khóa học phổ biến" className="chart-card animate-fade-in">
                                    <ResponsiveContainer width="100%" height={300}>
                                        <PieChart>
                                            <Pie
                                                data={popularCourses}
                                                dataKey="enrollment_count"
                                                nameKey="title"
                                                cx="50%"
                                                cy="50%"
                                                outerRadius={100}
                                                label={({ name, percent }: { name?: string; percent?: number }) =>
                                                    `${(name || '').substring(0, 15)}... (${((percent || 0) * 100).toFixed(0)}%)`
                                                }
                                            >
                                                {popularCourses.map((_, index) => (
                                                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </Card>
                            </Col>

                            {/* User Growth */}
                            <Col xs={24} lg={12}>
                                <Card title="Tăng trưởng người dùng" className="chart-card animate-fade-in">
                                    <ResponsiveContainer width="100%" height={300}>
                                        <LineChart data={userGrowth}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                            <XAxis dataKey="label" stroke="#999" />
                                            <YAxis stroke="#999" />
                                            <Tooltip />
                                            <Legend />
                                            <Line
                                                type="monotone"
                                                dataKey="students"
                                                name="Học viên"
                                                stroke="#52c41a"
                                                strokeWidth={2}
                                                dot={{ fill: '#52c41a' }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="instructors"
                                                name="Giảng viên"
                                                stroke="rgb(139, 92, 246)"
                                                strokeWidth={2}
                                                dot={{ fill: 'rgb(139, 92, 246)' }}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </Card>
                            </Col>
                        </Row>
                    </>
                )}
            </div>
        );
    }

    // Instructor Dashboard
    if (user.role === 'instructor') {
        return (
            <div className="dashboard-page">
                <Title level={2} className="page-title">
                    Dashboard Giảng viên
                </Title>
                <Text type="secondary" className="welcome-text">
                    Xin chào, {user.full_name || user.username}! Quản lý khóa học của bạn.
                </Text>

                {loading ? (
                    <div className="loading-container">
                        <Spin size="large" />
                    </div>
                ) : (
                    <>
                        <Row gutter={[16, 16]} className="stats-row">
                            <Col xs={24} sm={12} lg={6}>
                                <Card className="stat-card courses animate-fade-in">
                                    <Statistic
                                        title="Khóa học đã tạo"
                                        value={stats?.created_courses || 0}
                                        prefix={<BookOutlined />}
                                        suffix={`(${stats?.published_courses || 0} đã xuất bản)`}
                                    />
                                    {stats?.pending_courses > 0 && (
                                        <div className="stat-details">
                                            <span className="pending">{stats.pending_courses} chờ duyệt</span>
                                        </div>
                                    )}
                                </Card>
                            </Col>
                            <Col xs={24} sm={12} lg={6}>
                                <Card className="stat-card enrollments animate-fade-in" style={{ animationDelay: '0.1s' }}>
                                    <Statistic
                                        title="Tổng học viên"
                                        value={stats?.total_students || 0}
                                        prefix={<TeamOutlined />}
                                    />
                                </Card>
                            </Col>
                            <Col xs={24} sm={12} lg={6}>
                                <Card className="stat-card revenue animate-fade-in" style={{ animationDelay: '0.2s' }}>
                                    <Statistic
                                        title="Doanh thu"
                                        value={stats?.total_revenue || 0}
                                        formatter={(value) => formatCurrency(Number(value))}
                                        prefix={<DollarOutlined />}
                                    />
                                </Card>
                            </Col>
                            <Col xs={24} sm={12} lg={6}>
                                <Card className="stat-card score animate-fade-in" style={{ animationDelay: '0.3s' }}>
                                    <Statistic
                                        title="Đánh giá trung bình"
                                        value={stats?.average_rating || 0}
                                        suffix="/ 5 ⭐"
                                        prefix={<TrophyOutlined />}
                                    />
                                    <div className="stat-details">
                                        <span>{stats?.total_reviews || 0} đánh giá</span>
                                    </div>
                                </Card>
                            </Col>
                        </Row>
                    </>
                )}
            </div>
        );
    }

    // Student Dashboard
    return (
        <div className="dashboard-page">
            <Title level={2} className="page-title">
                Dashboard
            </Title>
            <Text type="secondary" className="welcome-text">
                Xin chào, {user.full_name || user.username}! Tiếp tục học tập nào!
            </Text>

            {loading ? (
                <div className="loading-container">
                    <Spin size="large" />
                </div>
            ) : (
                <>
                    <Row gutter={[16, 16]} className="stats-row">
                        <Col xs={24} sm={12} lg={6}>
                            <Card className="stat-card enrolled animate-fade-in">
                                <Statistic
                                    title="Khóa học đã đăng ký"
                                    value={stats?.enrolled_courses || 0}
                                    prefix={<BookOutlined />}
                                />
                            </Card>
                        </Col>
                        <Col xs={24} sm={12} lg={6}>
                            <Card className="stat-card completed animate-fade-in" style={{ animationDelay: '0.1s' }}>
                                <Statistic
                                    title="Bài học đã hoàn thành"
                                    value={stats?.lessons_completed || 0}
                                    prefix={<TrophyOutlined />}
                                />
                            </Card>
                        </Col>
                        <Col xs={24} sm={12} lg={6}>
                            <Card className="stat-card quizzes animate-fade-in" style={{ animationDelay: '0.2s' }}>
                                <Statistic
                                    title="Bài kiểm tra đã làm"
                                    value={stats?.quizzes_taken || 0}
                                    prefix={<ClockCircleOutlined />}
                                />
                            </Card>
                        </Col>
                        <Col xs={24} sm={12} lg={6}>
                            <Card className="stat-card score animate-fade-in" style={{ animationDelay: '0.3s' }}>
                                <Statistic
                                    title="Điểm trung bình"
                                    value={stats?.average_quiz_score || 0}
                                    suffix="%"
                                    prefix={<RiseOutlined />}
                                />
                            </Card>
                        </Col>
                    </Row>

                    {/* Learning Progress Charts */}
                    <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
                        {/* Lessons Completed Over Time */}
                        <Col xs={24} lg={12}>
                            <Card title="Tiến độ học tập theo thời gian" className="chart-card animate-fade-in">
                                <ResponsiveContainer width="100%" height={300}>
                                    <AreaChart data={learningProgress}>
                                        <defs>
                                            <linearGradient id="lessonGradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="rgb(0, 86, 210)" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="rgb(0, 86, 210)" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                        <XAxis
                                            dataKey="label"
                                            stroke="#999"
                                            angle={-45}
                                            textAnchor="end"
                                            height={80}
                                        />
                                        <YAxis stroke="#999" />
                                        <Tooltip />
                                        <Area
                                            type="monotone"
                                            dataKey="lessons_completed"
                                            name="Bài học hoàn thành"
                                            stroke="rgb(0, 86, 210)"
                                            strokeWidth={3}
                                            fill="url(#lessonGradient)"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </Card>
                        </Col>

                        {/* Quiz Scores Over Time */}
                        <Col xs={24} lg={12}>
                            <Card title="Điểm kiểm tra theo thời gian" className="chart-card animate-fade-in">
                                <ResponsiveContainer width="100%" height={300}>
                                    <LineChart data={learningProgress.filter(d => d.quizzes_taken > 0)}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                        <XAxis
                                            dataKey="label"
                                            stroke="#999"
                                            angle={-45}
                                            textAnchor="end"
                                            height={80}
                                        />
                                        <YAxis
                                            stroke="#999"
                                            domain={[0, 100]}
                                            label={{ value: 'Điểm (%)', angle: -90, position: 'insideLeft' }}
                                        />
                                        <Tooltip />
                                        <Legend />
                                        <Line
                                            type="monotone"
                                            dataKey="avg_quiz_score"
                                            name="Điểm trung bình"
                                            stroke="rgb(139, 92, 246)"
                                            strokeWidth={3}
                                            dot={{ fill: 'rgb(139, 92, 246)', r: 4 }}
                                            activeDot={{ r: 6 }}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </Card>
                        </Col>
                    </Row>

                    {/* Course Progress Chart */}
                    {courseProgress.length > 0 && (
                        <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
                            <Col xs={24}>
                                <Card title="Tiến độ theo khóa học" className="chart-card animate-fade-in">
                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart
                                            data={courseProgress.slice(0, 10)}
                                            layout="vertical"
                                            margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                            <XAxis
                                                type="number"
                                                domain={[0, 100]}
                                                stroke="#999"
                                                label={{ value: 'Tiến độ (%)', position: 'insideBottom', offset: -5 }}
                                            />
                                            <YAxis
                                                type="category"
                                                dataKey="course_title"
                                                stroke="#999"
                                                width={90}
                                                tick={{ fontSize: 12 }}
                                            />
                                            <Tooltip
                                                formatter={(value: any) => [`${value}%`, 'Tiến độ']}
                                            />
                                            <Bar
                                                dataKey="progress_percent"
                                                name="Tiến độ"
                                                fill="url(#barGradient)"
                                                radius={[0, 4, 4, 0]}
                                            >
                                                {courseProgress.slice(0, 10).map((entry: any, index: number) => (
                                                    <Cell
                                                        key={`cell-${index}`}
                                                        fill={
                                                            entry.progress_percent >= 80 ? '#52c41a' :
                                                                entry.progress_percent >= 50 ? '#faad14' :
                                                                    entry.progress_percent >= 25 ? '#1890ff' :
                                                                        '#d9d9d9'
                                                        }
                                                    />
                                                ))}
                                            </Bar>
                                            <defs>
                                                <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                                                    <stop offset="0%" stopColor="rgb(139, 92, 246)" />
                                                    <stop offset="100%" stopColor="rgb(0, 86, 210)" />
                                                </linearGradient>
                                            </defs>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </Card>
                            </Col>
                        </Row>
                    )}

                    {/* Completion Distribution */}
                    {courseProgress.length > 0 && (
                        <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
                            <Col xs={24} lg={12}>
                                <Card title="Phân bổ tiến độ khóa học" className="chart-card animate-fade-in">
                                    <ResponsiveContainer width="100%" height={300}>
                                        <PieChart>
                                            <Pie
                                                data={[
                                                    {
                                                        name: 'Hoàn thành (≥80%)',
                                                        value: courseProgress.filter((c: any) => c.progress_percent >= 80).length,
                                                        color: '#52c41a'
                                                    },
                                                    {
                                                        name: 'Đang học (50-79%)',
                                                        value: courseProgress.filter((c: any) => c.progress_percent >= 50 && c.progress_percent < 80).length,
                                                        color: '#faad14'
                                                    },
                                                    {
                                                        name: 'Mới bắt đầu (25-49%)',
                                                        value: courseProgress.filter((c: any) => c.progress_percent >= 25 && c.progress_percent < 50).length,
                                                        color: '#1890ff'
                                                    },
                                                    {
                                                        name: 'Chưa bắt đầu (<25%)',
                                                        value: courseProgress.filter((c: any) => c.progress_percent < 25).length,
                                                        color: '#d9d9d9'
                                                    }
                                                ]}
                                                cx="50%"
                                                cy="50%"
                                                labelLine={false}
                                                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                                outerRadius={100}
                                                fill="#8884d8"
                                                dataKey="value"
                                            >
                                                {[
                                                    { name: 'Hoàn thành', value: courseProgress.filter((c: any) => c.progress_percent >= 80).length, color: '#52c41a' },
                                                    { name: 'Đang học', value: courseProgress.filter((c: any) => c.progress_percent >= 50 && c.progress_percent < 80).length, color: '#faad14' },
                                                    { name: 'Mới bắt đầu', value: courseProgress.filter((c: any) => c.progress_percent >= 25 && c.progress_percent < 50).length, color: '#1890ff' },
                                                    { name: 'Chưa bắt đầu', value: courseProgress.filter((c: any) => c.progress_percent < 25).length, color: '#d9d9d9' }
                                                ].map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                            <Legend />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </Card>
                            </Col>

                            {/* Study Activity Summary */}
                            <Col xs={24} lg={12}>
                                <Card title="Tóm tắt hoạt động học tập" className="chart-card animate-fade-in">
                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart data={[
                                            {
                                                name: 'Bài học',
                                                completed: stats?.lessons_completed || 0,
                                                total: courseProgress.reduce((sum: number, c: any) => sum + (c.total_lessons || 0), 0)
                                            },
                                            {
                                                name: 'Bài kiểm tra',
                                                completed: stats?.quizzes_taken || 0,
                                                total: stats?.quizzes_taken || 0
                                            }
                                        ]}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                            <XAxis dataKey="name" stroke="#999" />
                                            <YAxis stroke="#999" />
                                            <Tooltip />
                                            <Legend />
                                            <Bar dataKey="completed" name="Đã hoàn thành" fill="rgb(0, 86, 210)" radius={[4, 4, 0, 0]} />
                                            <Bar dataKey="total" name="Tổng số" fill="#d9d9d9" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </Card>
                            </Col>
                        </Row>
                    )}
                </>
            )}
        </div>
    );
};

export default Dashboard;







