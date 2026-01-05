import React, { useState, useEffect } from 'react';
import { Table, Avatar, Typography, Tag, message, Progress } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const { Title, Text } = Typography;

interface Student {
    id: number;
    username: string;
    email: string;
    enrolled_at: string;
    progress: number;
}

interface StudentListProps {
    courseId: number;
}

const StudentList: React.FC<StudentListProps> = ({ courseId }) => {
    const [students, setStudents] = useState<Student[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchStudents = async () => {
        if (!courseId) return;
        
        setLoading(true);
        try {
            const { data } = await axiosClient.get(`/enrollment/course/${courseId}/students`);
            setStudents(data || []);
            console.log('Fetched students:', data);
        } catch (error: any) {
            console.error('Failed to fetch students', error);
            message.error(error.response?.data?.error || 'Không thể tải danh sách học viên');
            setStudents([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (courseId) {
            fetchStudents();
        }
    }, [courseId]);

    const columns = [
        {
            title: 'Học viên',
            key: 'student',
            render: (_: any, record: Student) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar icon={<UserOutlined />} />
                    <div>
                        <Text strong>{record.username}</Text>
                        <br />
                        <Text type="secondary" style={{ fontSize: 12 }}>{record.email}</Text>
                    </div>
                </div>
            )
        },
        {
            title: 'Ngày tham gia',
            dataIndex: 'enrolled_at',
            key: 'enrolled_at',
            render: (date: string) => date ? new Date(date).toLocaleDateString('vi-VN') : '-'
        },
        {
            title: 'Tiến độ',
            dataIndex: 'progress',
            key: 'progress',
            render: (progress: number) => (
                <div style={{ minWidth: 150 }}>
                    <Progress
                        percent={progress || 0}
                        size="small"
                        status={progress === 100 ? 'success' : 'active'}
                        strokeColor={{
                            '0%': '#108ee9',
                            '100%': '#87d068',
                        }}
                    />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        {progress || 0}%
                    </Text>
                </div>
            )
        }
    ];

    return (
        <div style={{ padding: '20px 0' }}>
            <Title level={5}>Danh sách học viên ({students.length})</Title>
            {students.length === 0 && !loading ? (
                <div style={{ 
                    textAlign: 'center', 
                    padding: '40px 20px',
                    background: '#fafafa',
                    borderRadius: 8,
                    marginTop: 16
                }}>
                    <UserOutlined style={{ fontSize: 48, color: '#d9d9d9', marginBottom: 16 }} />
                    <Text type="secondary" style={{ display: 'block' }}>
                        Chưa có học viên nào đăng ký khóa học này
                    </Text>
                </div>
            ) : (
                <Table
                    dataSource={students}
                    columns={columns}
                    rowKey="id"
                    loading={loading}
                    scroll={{ x: 800 }}
                    pagination={{ pageSize: 10 }}
                    locale={{ emptyText: 'Chưa có học viên' }}
                />
            )}
        </div>
    );
};

export default StudentList;







