import React, { useState, useRef, useEffect } from 'react';
import { Input, Dropdown, List, Typography, Avatar, Tag, Empty, Spin } from 'antd';
import { SearchOutlined, BookOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { getAssetUrl } from '../utils/assetUrl';
import './GlobalSearch.css';

const { Text } = Typography;

const GlobalSearch: React.FC = () => {
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<any>({ courses: [], instructors: [] });
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (query.length < 2) {
            setResults({ courses: [], instructors: [] });
            setOpen(false);
            return;
        }

        // Debounce search
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }

        debounceRef.current = setTimeout(() => {
            performSearch();
        }, 300);

        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current);
            }
        };
    }, [query]);

    const performSearch = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get(`/search?q=${encodeURIComponent(query)}&limit=5`);
            setResults(data);
            setOpen(data.total > 0);
        } catch (error) {
            console.error('Search failed');
        } finally {
            setLoading(false);
        }
    };

    const handleCourseClick = (courseId: number) => {
        setOpen(false);
        setQuery('');
        navigate(`/course/${courseId}`);
    };

    const handleViewAll = () => {
        setOpen(false);
        navigate(`/courses?q=${encodeURIComponent(query)}`);
    };

    const searchContent = (
        <div className="search-dropdown">
            {loading ? (
                <div className="search-loading">
                    <Spin />
                </div>
            ) : (
                <>
                    {/* Courses */}
                    {results.courses.length > 0 && (
                        <div className="search-section">
                            <Text type="secondary" className="section-title">
                                <BookOutlined /> Khóa học
                            </Text>
                            <List
                                dataSource={results.courses}
                                renderItem={(course: any) => (
                                    <List.Item
                                        className="search-item"
                                        onClick={() => handleCourseClick(course.id)}
                                    >
                                        <List.Item.Meta
                                            avatar={
                                                course.image_url ? (
                                                    <Avatar
                                                        shape="square"
                                                        size={48}
                                                        src={getAssetUrl(course.image_url)}
                                                    />
                                                ) : (
                                                    <Avatar
                                                        shape="square"
                                                        size={48}
                                                        icon={<BookOutlined />}
                                                        style={{ background: '#64748b' }}
                                                    />
                                                )
                                            }
                                            title={
                                                <Text ellipsis style={{ maxWidth: 250 }}>
                                                    {course.title}
                                                </Text>
                                            }
                                            description={
                                                <div>
                                                    <Text type="secondary" style={{ fontSize: 12 }}>
                                                        {course.instructor}
                                                    </Text>
                                                    {course.price > 0 ? (
                                                        <Tag color="red" style={{ marginLeft: 8 }}>
                                                            {course.price.toLocaleString()}đ
                                                        </Tag>
                                                    ) : (
                                                        <Tag color="green" style={{ marginLeft: 8 }}>
                                                            Miễn phí
                                                        </Tag>
                                                    )}
                                                </div>
                                            }
                                        />
                                    </List.Item>
                                )}
                            />
                        </div>
                    )}

                    {/* Instructors */}
                    {results.instructors.length > 0 && (
                        <div className="search-section">
                            <Text type="secondary" className="section-title">
                                <UserOutlined /> Giảng viên
                            </Text>
                            <List
                                dataSource={results.instructors}
                                renderItem={(instructor: any) => (
                                    <List.Item className="search-item">
                                        <List.Item.Meta
                                            avatar={
                                                <Avatar
                                                    src={instructor.avatar ? getAssetUrl(instructor.avatar) : undefined}
                                                    icon={!instructor.avatar && <UserOutlined />}
                                                    style={{ background: '#475569' }}
                                                />
                                            }
                                            title={instructor.full_name || instructor.username}
                                            description={
                                                <Text type="secondary" ellipsis style={{ fontSize: 12 }}>
                                                    {instructor.bio || 'Giảng viên'}
                                                </Text>
                                            }
                                        />
                                    </List.Item>
                                )}
                            />
                        </div>
                    )}

                    {/* No results */}
                    {results.courses.length === 0 && results.instructors.length === 0 && query.length >= 2 && (
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="Không tìm thấy kết quả"
                        />
                    )}

                    {/* View all button */}
                    {results.courses.length > 0 && (
                        <div className="search-footer" onClick={handleViewAll}>
                            Xem tất cả kết quả cho "{query}"
                        </div>
                    )}
                </>
            )}
        </div>
    );

    return (
        <Dropdown
            popupRender={() => searchContent}
            open={open}
            onOpenChange={setOpen}
            trigger={['click']}
            placement="bottom"
        >
            <Input
                placeholder="Tìm kiếm khóa học, giảng viên..."
                prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="global-search-input"
                allowClear
            />
        </Dropdown>
    );
};

export default GlobalSearch;







