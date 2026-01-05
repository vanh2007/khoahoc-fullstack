import React, { useState, useEffect } from 'react';
import {
    Card, Table, Typography, Statistic, Row, Col, Tag, Space, Spin, message,
    Tabs, Select, DatePicker
} from 'antd';
import {
    DollarOutlined, ShoppingCartOutlined, UserOutlined,
    BookOutlined, TrophyOutlined, LineChartOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import './RevenueStatsPage.css';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

interface CourseRevenue {
    course_id: number;
    course_title: string;
    instructor_id: number;
    instructor_name: string;
    sales_count: number;
    revenue: number;
    avg_price: number;
}

interface InstructorRevenue {
    instructor_id: number;
    instructor_name: string;
    instructor_email: string;
    total_sales: number;
    total_revenue: number;
    courses_count: number;
}

interface RevenueSummary {
    total_invoices: number;
    total_revenue: number;
    refunded_amount: number;
    net_revenue: number;
}

const RevenueStatsPage: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [summary, setSummary] = useState<RevenueSummary | null>(null);
    const [coursesData, setCoursesData] = useState<CourseRevenue[]>([]);
    const [instructorsData, setInstructorsData] = useState<InstructorRevenue[]>([]);
    const [activeTab, setActiveTab] = useState('summary');

    const fetchRevenueData = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get('/invoices/revenue/detailed');
            setSummary(data.summary);
            setCoursesData(data.by_course);
            setInstructorsData(data.by_instructor);
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Không thể tải dữ liệu thống kê');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRevenueData();
    }, []);

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0
        }).format(value);
    };

    const courseColumns = [
        {
            title: 'Khóa học',
            dataIndex: 'course_title',
            key: 'course_title',
            render: (text: string, record: CourseRevenue) => (
                <div>
                    <Text strong>{text}</Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        ID: {record.course_id} | Giảng viên: {record.instructor_name}
                    </Text>
                </div>
            )
        },
        {
            title: 'Giảng viên',
            dataIndex: 'instructor_name',
            key: 'instructor_name',
        },
        {
            title: 'Số lượt bán',
            dataIndex: 'sales_count',
            key: 'sales_count',
            render: (count: number) => <Tag color="blue">{count}</Tag>,
            sorter: (a: CourseRevenue, b: CourseRevenue) => a.sales_count - b.sales_count,
        },
        {
            title: 'Doanh thu',
            dataIndex: 'revenue',
            key: 'revenue',
            render: (revenue: number) => (
                <Text strong style={{ color: '#52c41a' }}>
                    {formatCurrency(revenue)}
                </Text>
            ),
            sorter: (a: CourseRevenue, b: CourseRevenue) => a.revenue - b.revenue,
        },
        {
            title: 'Giá trung bình',
            dataIndex: 'avg_price',
            key: 'avg_price',
            render: (price: number) => formatCurrency(price),
        }
    ];

    const instructorColumns = [
        {
            title: 'Giảng viên',
            key: 'instructor',
            render: (_: any, record: InstructorRevenue) => (
                <div>
                    <Text strong>{record.instructor_name}</Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 12 }}>{record.instructor_email}</Text>
                </div>
            )
        },
        {
            title: 'Số khóa học',
            dataIndex: 'courses_count',
            key: 'courses_count',
            render: (count: number) => <Tag>{count}</Tag>,
            sorter: (a: InstructorRevenue, b: InstructorRevenue) => a.courses_count - b.courses_count,
        },
        {
            title: 'Tổng lượt bán',
            dataIndex: 'total_sales',
            key: 'total_sales',
            render: (count: number) => <Tag color="blue">{count}</Tag>,
            sorter: (a: InstructorRevenue, b: InstructorRevenue) => a.total_sales - b.total_sales,
        },
        {
            title: 'Tổng doanh thu',
            dataIndex: 'total_revenue',
            key: 'total_revenue',
            render: (revenue: number) => (
                <Text strong style={{ color: '#52c41a', fontSize: 16 }}>
                    {formatCurrency(revenue)}
                </Text>
            ),
            sorter: (a: InstructorRevenue, b: InstructorRevenue) => a.total_revenue - b.total_revenue,
        }
    ];

    return (
        <div className="revenue-stats-page">
            <div style={{ marginBottom: 24 }}>
                <Title level={3} style={{ margin: 0 }}>
                    <LineChartOutlined style={{ marginRight: 8 }} />
                    Thống kê Doanh thu
                </Title>
                <Text type="secondary">Theo dõi doanh thu theo khóa học và giảng viên</Text>
            </div>

            {loading ? (
                <div style={{ textAlign: 'center', padding: 60 }}>
                    <Spin size="large" />
                </div>
            ) : (
                <>
                    {/* Summary Cards */}
                    {summary && (
                        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                            <Col xs={24} sm={12} lg={6}>
                                <Card className="stat-card">
                                    <Statistic
                                        title="Tổng hóa đơn"
                                        value={summary.total_invoices}
                                        prefix={<ShoppingCartOutlined />}
                                    />
                                </Card>
                            </Col>
                            <Col xs={24} sm={12} lg={6}>
                                <Card className="stat-card success">
                                    <Statistic
                                        title="Tổng doanh thu"
                                        value={summary.total_revenue}
                                        formatter={(value) => formatCurrency(Number(value))}
                                        prefix={<DollarOutlined />}
                                    />
                                </Card>
                            </Col>
                            <Col xs={24} sm={12} lg={6}>
                                <Card className="stat-card warning">
                                    <Statistic
                                        title="Đã hoàn tiền"
                                        value={summary.refunded_amount}
                                        formatter={(value) => formatCurrency(Number(value))}
                                        prefix={<TrophyOutlined />}
                                    />
                                </Card>
                            </Col>
                            <Col xs={24} sm={12} lg={6}>
                                <Card className="stat-card info">
                                    <Statistic
                                        title="Doanh thu thực"
                                        value={summary.net_revenue}
                                        formatter={(value) => formatCurrency(Number(value))}
                                        prefix={<LineChartOutlined />}
                                    />
                                </Card>
                            </Col>
                        </Row>
                    )}

                    {/* Tabs */}
                    <Card>
                        <Tabs
                            activeKey={activeTab}
                            onChange={setActiveTab}
                            items={[
                                {
                                    key: 'courses',
                                    label: (
                                        <span>
                                            <BookOutlined /> Theo khóa học
                                        </span>
                                    ),
                                    children: (
                                        <Table
                                            columns={courseColumns}
                                            dataSource={coursesData}
                                            rowKey="course_id"
                                            scroll={{ x: 'max-content', y: 'calc(100vh - 500px)' }}
                                            pagination={{
                                                pageSize: 20,
                                                showSizeChanger: true,
                                                showTotal: (total) => `Tổng ${total} khóa học`
                                            }}
                                        />
                                    )
                                },
                                {
                                    key: 'instructors',
                                    label: (
                                        <span>
                                            <UserOutlined /> Theo giảng viên
                                        </span>
                                    ),
                                    children: (
                                        <Table
                                            columns={instructorColumns}
                                            dataSource={instructorsData}
                                            rowKey="instructor_id"
                                            scroll={{ x: 'max-content', y: 'calc(100vh - 500px)' }}
                                            pagination={{
                                                pageSize: 20,
                                                showSizeChanger: true,
                                                showTotal: (total) => `Tổng ${total} giảng viên`
                                            }}
                                        />
                                    )
                                }
                            ]}
                        />
                    </Card>
                </>
            )}
        </div>
    );
};

export default RevenueStatsPage;

