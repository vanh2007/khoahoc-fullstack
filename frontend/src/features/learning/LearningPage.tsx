import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Layout, Menu, Card, Button, Progress, Typography, Space, Tag,
    message, Spin, Collapse, Empty, Tabs, List, Avatar, Input, Drawer,
    Row, Col, Statistic
} from 'antd';
import {
    PlayCircleOutlined, CheckCircleOutlined, MenuFoldOutlined,
    MenuUnfoldOutlined, ArrowLeftOutlined, FileTextOutlined,
    CommentOutlined, TrophyOutlined, ClockCircleOutlined,
    LockOutlined, QuestionCircleOutlined, BookOutlined,
    SaveOutlined, EditOutlined, DeleteOutlined, ThunderboltOutlined,
    BarChartOutlined, LineChartOutlined, PieChartOutlined,
    FireOutlined, StarOutlined, RocketOutlined
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { getAssetUrl } from '../../utils/assetUrl';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './LearningPage.css';

const { Header, Sider, Content } = Layout;
const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const LearningPage: React.FC = () => {
    const { courseId } = useParams<{ courseId: string }>();
    const navigate = useNavigate();

    const [course, setCourse] = useState<any>(null);
    const [sections, setSections] = useState<any[]>([]);
    const [courseQuizzes, setCourseQuizzes] = useState<any[]>([]);
    const [currentLesson, setCurrentLesson] = useState<any>(null);
    const [currentQuiz, setCurrentQuiz] = useState<any>(null);
    const [progress, setProgress] = useState<any>({});
    const [loading, setLoading] = useState(true);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [comments, setComments] = useState<any[]>([]);
    const [newComment, setNewComment] = useState('');
    const [notes, setNotes] = useState<Record<number, string>>({});
    const [editingNote, setEditingNote] = useState<number | null>(null);
    const [playbackRate, setPlaybackRate] = useState(1);
    const [showSpeedMenu, setShowSpeedMenu] = useState(false);


    const videoRef = useRef<HTMLVideoElement>(null);
    const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const noteInputRef = useRef<any>(null);

    useEffect(() => {
        if (courseId) {
            fetchCourseContent();
            fetchProgress();
            loadNotes();
        }

        return () => {
            if (progressIntervalRef.current) {
                clearInterval(progressIntervalRef.current);
            }
        };
    }, [courseId]);

    // Listen for quiz completion events
    useEffect(() => {
        const handleQuizCompleted = () => {
            // Refresh progress when quiz is completed
            fetchProgress();
        };

        window.addEventListener('quizCompleted', handleQuizCompleted);
        return () => {
            window.removeEventListener('quizCompleted', handleQuizCompleted);
        };
    }, [courseId]);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyPress = (e: KeyboardEvent) => {
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
                return;
            }

            // Space: Play/Pause
            if (e.code === 'Space' && videoRef.current) {
                e.preventDefault();
                if (videoRef.current.paused) {
                    videoRef.current.play();
                } else {
                    videoRef.current.pause();
                }
            }

            // Arrow keys: Seek
            if (e.code === 'ArrowLeft' && videoRef.current) {
                e.preventDefault();
                videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
            }
            if (e.code === 'ArrowRight' && videoRef.current) {
                e.preventDefault();
                videoRef.current.currentTime = Math.min(
                    videoRef.current.duration,
                    videoRef.current.currentTime + 10
                );
            }

            // Number keys: Speed control
            if (e.code.startsWith('Digit') && videoRef.current) {
                const speed = parseInt(e.code.replace('Digit', ''));
                if (speed >= 1 && speed <= 5) {
                    const rate = speed === 5 ? 2 : speed * 0.25;
                    setPlaybackRate(rate);
                    videoRef.current.playbackRate = rate;
                }
            }
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => window.removeEventListener('keydown', handleKeyPress);
    }, []);

    // Update video playback rate
    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.playbackRate = playbackRate;
        }
    }, [playbackRate, currentLesson]);

    // Load notes from localStorage
    const loadNotes = () => {
        const savedNotes = localStorage.getItem(`course_${courseId}_notes`);
        if (savedNotes) {
            setNotes(JSON.parse(savedNotes));
        }
    };

    // Save notes to localStorage
    const saveNotes = () => {
        localStorage.setItem(`course_${courseId}_notes`, JSON.stringify(notes));
        message.success('Đã lưu ghi chú');
    };

    // Add or update note
    const handleNoteChange = (lessonId: number, content: string) => {
        setNotes(prev => ({ ...prev, [lessonId]: content }));
    };

    // Delete note
    const handleDeleteNote = (lessonId: number) => {
        const newNotes = { ...notes };
        delete newNotes[lessonId];
        setNotes(newNotes);
        localStorage.setItem(`course_${courseId}_notes`, JSON.stringify(newNotes));
        message.success('Đã xóa ghi chú');
    };

    const fetchCourseContent = async () => {
        try {
            const { data } = await axiosClient.get(`/courses/${courseId}?include_content=true`);

            // Check if course is published, approved and active (unless admin/instructor)
            const userStr = localStorage.getItem('user');
            if (userStr) {
                const user = JSON.parse(userStr);
                if (user.role === 'student') {
                    if (!data.is_published || data.status !== 'approved' || data.is_active === false) {
                        message.error('Khóa học này hiện không khả dụng');
                        navigate('/my-courses');
                        return;
                    }
                }
            } else {
                if (!data.is_published || data.status !== 'approved' || data.is_active === false) {
                    message.error('Khóa học này hiện không khả dụng');
                    navigate('/courses');
                    return;
                }
            }

            setCourse(data);
            setSections(data.sections || []);
            setCourseQuizzes(data.quizzes || []);

            // Debug: log course data for chat
            console.log('Course loaded for chat:', {
                id: data.id,
                instructor_id: data.instructor_id,
                instructor: data.instructor,
                hasInstructor: !!data.instructor_id
            });

            // Force re-render chat widget
            if (data.instructor_id) {
                console.log('Course has instructor, chat widget should be visible');
            } else {
                console.warn('Course does not have instructor_id, chat widget will not show');
            }

            // Set first incomplete lesson as current, or first lesson
            const allLessons = (data.sections || []).flatMap((s: any) => s.lessons || []);
            console.log('All lessons:', allLessons);
            console.log('Sections:', data.sections);
            if (allLessons.length > 0) {
                console.log('Setting current lesson:', allLessons[0]);
                setCurrentLesson(allLessons[0]);
                setCurrentQuiz(null);
            } else {
                console.warn('No lessons found in course');
            }
        } catch (error: any) {
            console.error('Error fetching course content:', error);
            message.error(error.response?.data?.error || 'Không thể tải nội dung khóa học');
            navigate('/my-courses');
        } finally {
            setLoading(false);
        }
    };

    const fetchProgress = async () => {
        try {
            const { data } = await axiosClient.get(`/progress/course/${courseId}`);
            setProgress(data);
        } catch (error) {
            console.error('Failed to fetch progress');
        }
    };

    const fetchComments = async (lessonId: number) => {
        try {
            const { data } = await axiosClient.get(`/content/lessons/${lessonId}/comments`);
            setComments(data);
        } catch (error) {
            console.error('Failed to fetch comments');
        }
    };

    const handleLessonSelect = (lesson: any, sectionIndex: number, lessonIndex: number) => {
        // Kiểm tra xem lesson có bị lock không
        if (isLessonLocked(lesson, sectionIndex, lessonIndex)) {
            message.warning('Bạn cần hoàn thành bài kiểm tra trước đó để tiếp tục!');
            return;
        }

        setCurrentLesson(lesson);
        setCurrentQuiz(null);
        fetchComments(lesson.id);
        setMobileDrawerOpen(false);

        // Reset video
        if (videoRef.current) {
            videoRef.current.load();
        }
    };

    const handleQuizSelect = (quiz: any) => {
        setCurrentQuiz(quiz);
        setCurrentLesson(null);
        setMobileDrawerOpen(false);
        navigate(`/quiz/${quiz.id}`);
    };

    const handleVideoProgress = () => {
        if (videoRef.current && currentLesson) {
            const watchedSeconds = Math.floor(videoRef.current.currentTime);
            const totalDuration = Math.floor(videoRef.current.duration || 0);

            // Save progress every 10 seconds
            axiosClient.post(`/progress/lesson/${currentLesson.id}`, {
                watched_seconds: watchedSeconds,
                total_duration: totalDuration
            }).catch(console.error);
        }
    };

    const handleVideoEnded = async () => {
        if (currentLesson) {
            try {
                await axiosClient.post(`/progress/lesson/${currentLesson.id}/complete`);
                fetchProgress();
                message.success('Đã hoàn thành bài học!');

                // Auto-advance to next lesson
                autoAdvance();
            } catch (error) {
                console.error('Failed to mark complete');
            }
        }
    };

    const markComplete = async () => {
        if (currentLesson) {
            try {
                await axiosClient.post(`/progress/lesson/${currentLesson.id}/complete`);
                fetchProgress();
                message.success('Đã đánh dấu hoàn thành!');
            } catch (error) {
                message.error('Không thể đánh dấu hoàn thành');
            }
        }
    };

    const autoAdvance = () => {
        // Tìm lesson hiện tại và lesson tiếp theo
        for (let sIdx = 0; sIdx < sections.length; sIdx++) {
            const section = sections[sIdx];
            const lessons = section.lessons || [];
            for (let lIdx = 0; lIdx < lessons.length; lIdx++) {
                if (lessons[lIdx].id === currentLesson?.id) {
                    // Tìm lesson tiếp theo
                    if (lIdx < lessons.length - 1) {
                        const nextLesson = lessons[lIdx + 1];
                        if (!isLessonLocked(nextLesson, sIdx, lIdx + 1)) {
                            setCurrentLesson(nextLesson);
                        }
                    } else if (sIdx < sections.length - 1) {
                        // Nếu là lesson cuối của section, chuyển sang lesson đầu của section tiếp theo
                        const nextSection = sections[sIdx + 1];
                        if (nextSection.lessons && nextSection.lessons.length > 0) {
                            const nextLesson = nextSection.lessons[0];
                            if (!isLessonLocked(nextLesson, sIdx + 1, 0)) {
                                setCurrentLesson(nextLesson);
                            }
                        }
                    }
                    return;
                }
            }
        }
    };

    const submitComment = async () => {
        if (!newComment.trim() || !currentLesson) return;

        try {
            await axiosClient.post(`/content/lessons/${currentLesson.id}/comments`, {
                content: newComment
            });
            setNewComment('');
            fetchComments(currentLesson.id);
            message.success('Đã gửi bình luận');
        } catch (error) {
            message.error('Không thể gửi bình luận');
        }
    };

    const isLessonCompleted = (lessonId: number) => {
        return progress.lesson_progress?.[lessonId]?.is_completed;
    };

    const isQuizCompleted = (quizId: number) => {
        return progress.quiz_completion?.[quizId]?.is_completed;
    };

    // Kiểm tra xem lesson có bị lock không (cần hoàn thành quiz trước)
    const isLessonLocked = (lesson: any, sectionIndex: number, lessonIndex: number) => {
        // Lesson đầu tiên của section đầu tiên luôn unlock
        if (sectionIndex === 0 && lessonIndex === 0) {
            return false;
        }

        // Nếu là lesson đầu tiên của section (không phải section đầu tiên)
        if (lessonIndex === 0 && sectionIndex > 0) {
            const prevSection = sections[sectionIndex - 1];
            if (!prevSection) return false;

            // Kiểm tra tất cả lesson trong section trước đã hoàn thành chưa
            const allLessonsCompleted = (prevSection.lessons || []).every((l: any) => isLessonCompleted(l.id));
            if (!allLessonsCompleted) {
                return true;
            }

            // Kiểm tra tất cả quiz trong section trước đã hoàn thành chưa
            if (prevSection.quizzes && prevSection.quizzes.length > 0) {
                const allQuizzesCompleted = prevSection.quizzes.every((q: any) => isQuizCompleted(q.id));
                if (!allQuizzesCompleted) {
                    return true;
                }
            }
        }

        // Kiểm tra lesson trước đó trong cùng section
        if (lessonIndex > 0) {
            const prevLesson = sections[sectionIndex]?.lessons?.[lessonIndex - 1];
            if (prevLesson) {
                // Lesson trước phải hoàn thành
                if (!isLessonCompleted(prevLesson.id)) {
                    return true;
                }

                // Kiểm tra quiz của lesson trước (nếu có)
                const currentSection = sections[sectionIndex];
                const prevLessonQuiz = currentSection?.quizzes?.find((q: any) => q.lesson_id === prevLesson.id);
                if (prevLessonQuiz && !isQuizCompleted(prevLessonQuiz.id)) {
                    return true;
                }
            }
        }

        return false;
    };

    // Kiểm tra xem section có bị lock không
    const isSectionLocked = (sectionIndex: number) => {
        if (sectionIndex === 0) return false;

        const prevSection = sections[sectionIndex - 1];
        if (!prevSection) return false;

        // Kiểm tra tất cả lesson trong section trước đã hoàn thành chưa
        const allLessonsCompleted = (prevSection.lessons || []).every((l: any) => isLessonCompleted(l.id));
        if (!allLessonsCompleted) {
            return true;
        }

        // Kiểm tra tất cả quiz trong section trước đã hoàn thành chưa
        if (prevSection.quizzes && prevSection.quizzes.length > 0) {
            const allQuizzesCompleted = prevSection.quizzes.every((q: any) => isQuizCompleted(q.id));
            if (!allQuizzesCompleted) {
                return true;
            }
        }

        return false;
    };

    const renderSidebar = () => (
        <div className="sidebar-content">
            <div className="sidebar-header">
                <Button
                    type="text"
                    icon={<ArrowLeftOutlined />}
                    onClick={() => navigate('/my-courses')}
                    className="back-btn"
                >
                    {!sidebarCollapsed && 'Quay lại'}
                </Button>
            </div>

            {!sidebarCollapsed && (
                <>
                    <div className="course-progress-section">
                        <div className="progress-header">
                            <Space>
                                <RocketOutlined style={{ fontSize: 20, color: 'rgb(0, 86, 210)' }} />
                                <Text strong style={{ fontSize: 16 }}>Tiến độ khóa học</Text>
                            </Space>
                        </div>

                        {/* Animated Progress Circle */}
                        <div className="progress-circle-container">
                            <div className="progress-circle-wrapper">
                                <Progress
                                    type="circle"
                                    percent={progress.overall_progress || 0}
                                    strokeColor={{
                                        '0%': 'rgb(0, 86, 210)',
                                        '100%': 'rgb(139, 92, 246)',
                                    }}
                                    strokeWidth={8}
                                    format={(percent) => `${percent}%`}
                                    size={120}
                                    className="animated-progress"
                                />
                            </div>
                        </div>

                        {/* Statistics Cards */}
                        <Row gutter={[8, 8]} style={{ marginTop: 16 }}>
                            <Col span={12}>
                                <Card className="stat-card" size="small">
                                    <Statistic
                                        title="Bài học"
                                        value={progress.completed_lessons || 0}
                                        suffix={`/ ${progress.total_lessons || 0}`}
                                        styles={{ content: { color: 'rgb(0, 86, 210)', fontSize: 18 } }}
                                        prefix={<PlayCircleOutlined />}
                                    />
                                </Card>
                            </Col>
                            <Col span={12}>
                                <Card className="stat-card" size="small">
                                    <Statistic
                                        title="Quiz"
                                        value={Object.values(progress.quiz_completion || {}).filter((q: any) => q.is_completed).length}
                                        styles={{ content: { color: 'rgb(139, 92, 246)', fontSize: 18 } }}
                                        prefix={<QuestionCircleOutlined />}
                                    />
                                </Card>
                            </Col>
                        </Row>

                        {/* Mini Progress Chart */}
                        {sections.length > 0 && (
                            <div className="mini-chart-container">
                                <Text strong style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>
                                    Tiến độ theo chương
                                </Text>
                                <ResponsiveContainer width="100%" height={80}>
                                    <BarChart data={sections.map((s, idx) => {
                                        const sectionLessons = s.lessons || [];
                                        const completed = sectionLessons.filter((l: any) => isLessonCompleted(l.id)).length;
                                        return {
                                            name: `Ch.${idx + 1}`,
                                            completed,
                                            total: sectionLessons.length,
                                            percent: sectionLessons.length > 0 ? (completed / sectionLessons.length * 100) : 0
                                        };
                                    })}>
                                        <Bar dataKey="percent" fill="url(#colorGradient)" radius={[8, 8, 0, 0]} />
                                        <defs>
                                            <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="rgb(0, 86, 210)" stopOpacity={1} />
                                                <stop offset="100%" stopColor="rgb(139, 92, 246)" stopOpacity={1} />
                                            </linearGradient>
                                        </defs>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    <Collapse
                        defaultActiveKey={sections.map((_, i) => i.toString())}
                        className="lesson-collapse"
                        ghost
                        items={sections.map((section, index) => {
                            const sectionLocked = isSectionLocked(index);
                            return {
                                key: index.toString(),
                                label: (
                                    <div className="section-header">
                                        <Space>
                                            {sectionLocked && <LockOutlined style={{ color: '#d9d9d9' }} />}
                                            <Text strong style={sectionLocked ? { opacity: 0.5 } : {}}>
                                                {section.title}
                                            </Text>
                                        </Space>
                                        <Space>
                                            <Tag>{section.lessons?.length || 0} bài học</Tag>
                                            {section.quizzes && section.quizzes.length > 0 && (
                                                <Tag color="blue">{section.quizzes.length} bài kiểm tra</Tag>
                                            )}
                                        </Space>
                                    </div>
                                ),
                                children: (
                                    <Menu
                                        mode="inline"
                                        selectedKeys={[currentLesson?.id?.toString(), currentQuiz?.id?.toString()].filter(Boolean)}
                                        className="lesson-menu"
                                        items={[
                                            ...(section.lessons || []).map((lesson: any, lessonIndex: number) => {
                                                const isLocked = isLessonLocked(lesson, index, lessonIndex);
                                                return {
                                                    key: lesson.id.toString(),
                                                    label: (
                                                        <span className="lesson-title">
                                                            {isLocked && <LockOutlined style={{ marginRight: 8 }} />}
                                                            {lesson.title}
                                                        </span>
                                                    ),
                                                    icon: isLocked ? (
                                                        <LockOutlined style={{ color: '#d9d9d9' }} />
                                                    ) : isLessonCompleted(lesson.id) ? (
                                                        <CheckCircleOutlined style={{ color: '#52c41a' }} />
                                                    ) : (
                                                        <PlayCircleOutlined />
                                                    ),
                                                    disabled: isLocked,
                                                    style: isLocked ? { opacity: 0.5, cursor: 'not-allowed' } : {},
                                                    onClick: () => handleLessonSelect(lesson, index, lessonIndex)
                                                };
                                            }),
                                            ...(section.quizzes || []).map((quiz: any) => ({
                                                key: `quiz-${quiz.id}`,
                                                label: <span className="lesson-title">{quiz.title}</span>,
                                                icon: isQuizCompleted(quiz.id) ? (
                                                    <CheckCircleOutlined style={{ color: '#52c41a' }} />
                                                ) : (
                                                    <QuestionCircleOutlined style={{ color: '#1890ff' }} />
                                                ),
                                                onClick: () => handleQuizSelect(quiz)
                                            }))
                                        ]}
                                    />
                                ),
                                disabled: sectionLocked
                            };
                        })}
                    />

                    {/* Course-level Quizzes */}
                    {courseQuizzes.length > 0 && (
                        <div style={{ marginTop: 16 }}>
                            <Text strong style={{ display: 'block', marginBottom: 8 }}>Bài kiểm tra</Text>
                            <Menu
                                mode="inline"
                                selectedKeys={[currentQuiz?.id?.toString()].filter(Boolean)}
                                className="lesson-menu"
                                items={courseQuizzes.map((quiz: any) => ({
                                    key: `quiz-${quiz.id}`,
                                    label: <span className="lesson-title">{quiz.title}</span>,
                                    icon: <QuestionCircleOutlined style={{ color: '#1890ff' }} />,
                                    onClick: () => handleQuizSelect(quiz)
                                }))}
                            />
                        </div>
                    )}
                </>
            )}
        </div>
    );

    if (loading) {
        return (
            <div className="learning-loading">
                <Spin size="large" />
                <Text>Đang tải nội dung...</Text>
            </div>
        );
    }

    return (
        <Layout className="learning-page" style={{ flexDirection: 'column' }}>
            {/* Header with Chat */}
            <Header className="learning-header" style={{
                background: '#fff',
                padding: '0 24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                zIndex: 100,
                position: 'sticky',
                top: 0,
                height: 64,
                flex: '0 0 64px',
                width: '100%'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <Text strong style={{ fontSize: 18 }}>
                        {course?.title || 'Đang tải...'}
                    </Text>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {course && course.id && course.instructor_id && (
                        <Button
                            type="text"
                            icon={<CommentOutlined />}
                            onClick={() => navigate(`/learn/${courseId}/chat`)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                height: 40
                            }}
                        >
                            Chat với giảng viên
                        </Button>
                    )}
                </div>
            </Header>

            {/* Inner Layout for Sider + Content */}
            <Layout style={{ flex: 1 }}>
                {/* Desktop Sidebar */}
                <Sider
                    width={320}
                    collapsedWidth={60}
                    collapsed={sidebarCollapsed}
                    className="learning-sidebar desktop-only"
                    theme="light"
                >
                    {renderSidebar()}
                    <Button
                        type="text"
                        icon={sidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                        className="sidebar-toggle"
                    />
                </Sider>

                {/* Mobile Drawer */}
                <Drawer
                    placement="left"
                    open={mobileDrawerOpen}
                    onClose={() => setMobileDrawerOpen(false)}
                    className="mobile-drawer"
                    width="80%"
                >
                    {renderSidebar()}
                </Drawer>

                {/* Main Content */}
                <Content className="learning-content">
                    {/* Mobile Header */}
                    <div className="mobile-header mobile-only">
                        <Button
                            type="text"
                            icon={<MenuUnfoldOutlined />}
                            onClick={() => setMobileDrawerOpen(true)}
                        />
                        <Text strong ellipsis style={{ flex: 1 }}>
                            {course?.title}
                        </Text>
                    </div>

                    {currentLesson ? (
                        <>
                            {/* Debug info */}
                            {console.log('Rendering video for lesson:', currentLesson)}
                            {console.log('Video path:', currentLesson.video_path)}
                            {console.log('Video URL:', getAssetUrl(currentLesson.video_path))}
                            {/* Video Player */}
                            <div
                                className="video-container"
                                style={{
                                    display: 'flex',
                                    visibility: 'visible',
                                    opacity: 1,
                                    minHeight: '400px',
                                    height: '400px',
                                    position: 'relative',
                                    zIndex: 20,
                                    backgroundColor: '#000',
                                    width: 'calc(100% - 48px)',
                                    margin: '24px'
                                }}
                            >
                                {currentLesson.video_path ? (
                                    <>
                                        <video
                                            ref={videoRef}
                                            controls
                                            className="video-player"
                                            onTimeUpdate={handleVideoProgress}
                                            onEnded={handleVideoEnded}
                                            key={currentLesson.id}
                                            style={{
                                                width: '100%',
                                                height: '100%',
                                                minHeight: '400px',
                                                display: 'block',
                                                visibility: 'visible',
                                                opacity: 1,
                                                zIndex: 3
                                            }}
                                        >
                                            <source
                                                src={getAssetUrl(currentLesson.video_path) || ''}
                                                type={currentLesson.video_mime_type || 'video/mp4'}
                                            />
                                            Trình duyệt không hỗ trợ video.
                                        </video>
                                        {/* Speed Control */}
                                        <div className="video-controls-overlay">
                                            <Space>
                                                <Button
                                                    type="text"
                                                    icon={<ThunderboltOutlined />}
                                                    onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                                                    style={{ color: 'white', background: 'rgba(0,0,0,0.5)' }}
                                                >
                                                    {playbackRate}x
                                                </Button>
                                                {showSpeedMenu && (
                                                    <div className="speed-menu">
                                                        {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                                                            <Button
                                                                key={speed}
                                                                type={playbackRate === speed ? 'primary' : 'default'}
                                                                size="small"
                                                                onClick={() => {
                                                                    setPlaybackRate(speed);
                                                                    setShowSpeedMenu(false);
                                                                }}
                                                            >
                                                                {speed}x
                                                            </Button>
                                                        ))}
                                                    </div>
                                                )}
                                            </Space>
                                        </div>
                                    </>
                                ) : (
                                    <div className="no-video">
                                        <FileTextOutlined style={{ fontSize: 48 }} />
                                        <Text>Bài học này không có video</Text>
                                    </div>
                                )}
                            </div>

                            {/* Lesson Info */}
                            <div className="lesson-info">
                                <div className="lesson-header">
                                    <div>
                                        <Title level={4}>{currentLesson.title}</Title>
                                        {currentLesson.description && (
                                            <Paragraph type="secondary">
                                                {currentLesson.description}
                                            </Paragraph>
                                        )}
                                    </div>
                                    <Button
                                        type="primary"
                                        icon={<CheckCircleOutlined />}
                                        onClick={markComplete}
                                        disabled={isLessonCompleted(currentLesson.id)}
                                        className="complete-btn"
                                    >
                                        {isLessonCompleted(currentLesson.id) ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}
                                    </Button>
                                </div>

                                {/* Statistics Dashboard */}
                                <div className="stats-dashboard">
                                    <Row gutter={[16, 16]}>
                                        <Col xs={24} sm={12} md={8}>
                                            <Card className="dashboard-stat-card" hoverable>
                                                <Statistic
                                                    title="Thời gian học"
                                                    value={progress.lesson_progress?.[currentLesson.id]?.watched_seconds ?
                                                        Math.floor((progress.lesson_progress[currentLesson.id].watched_seconds || 0) / 60) : 0}
                                                    suffix="phút"
                                                    prefix={<ClockCircleOutlined />}
                                                    styles={{ content: { color: 'rgb(0, 86, 210)' } }}
                                                />
                                            </Card>
                                        </Col>
                                        <Col xs={24} sm={12} md={8}>
                                            <Card className="dashboard-stat-card" hoverable>
                                                <Statistic
                                                    title="Trạng thái"
                                                    value={isLessonCompleted(currentLesson.id) ? 'Hoàn thành' : 'Đang học'}
                                                    prefix={isLessonCompleted(currentLesson.id) ?
                                                        <CheckCircleOutlined style={{ color: '#52c41a' }} /> :
                                                        <PlayCircleOutlined style={{ color: 'rgb(0, 86, 210)' }} />}
                                                    styles={{
                                                        content: {
                                                            color: isLessonCompleted(currentLesson.id) ? '#52c41a' : 'rgb(0, 86, 210)',
                                                            fontSize: 16
                                                        }
                                                    }}
                                                />
                                            </Card>
                                        </Col>
                                        <Col xs={24} sm={12} md={8}>
                                            <Card className="dashboard-stat-card" hoverable>
                                                <Statistic
                                                    title="Tiến độ bài học"
                                                    value={progress.lesson_progress?.[currentLesson.id]?.total_duration ?
                                                        Math.round(((progress.lesson_progress[currentLesson.id].watched_seconds || 0) /
                                                            progress.lesson_progress[currentLesson.id].total_duration) * 100) : 0}
                                                    suffix="%"
                                                    prefix={<FireOutlined />}
                                                    styles={{ content: { color: 'rgb(139, 92, 246)' } }}
                                                />
                                            </Card>
                                        </Col>
                                    </Row>

                                    {/* Progress Chart */}
                                    {sections.length > 0 && (
                                        <Card className="chart-card" style={{ marginTop: 16 }}>
                                            <div className="chart-header">
                                                <Space>
                                                    <LineChartOutlined style={{ fontSize: 18, color: 'rgb(0, 86, 210)' }} />
                                                    <Text strong>Biểu đồ tiến độ học tập</Text>
                                                </Space>
                                            </div>
                                            <ResponsiveContainer width="100%" height={200}>
                                                <AreaChart data={sections.map((s, idx) => {
                                                    const sectionLessons = s.lessons || [];
                                                    const completed = sectionLessons.filter((l: any) => isLessonCompleted(l.id)).length;
                                                    const total = sectionLessons.length;
                                                    return {
                                                        name: `Chương ${idx + 1}`,
                                                        completed,
                                                        total,
                                                        percent: total > 0 ? (completed / total * 100) : 0
                                                    };
                                                })}>
                                                    <defs>
                                                        <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="rgb(0, 86, 210)" stopOpacity={0.8} />
                                                            <stop offset="95%" stopColor="rgb(139, 92, 246)" stopOpacity={0.1} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 86, 210, 0.1)" />
                                                    <XAxis dataKey="name" stroke="rgb(0, 86, 210)" />
                                                    <YAxis stroke="rgb(0, 86, 210)" />
                                                    <Tooltip
                                                        contentStyle={{
                                                            background: 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
                                                            border: '1px solid rgba(0, 86, 210, 0.2)',
                                                            borderRadius: '8px'
                                                        }}
                                                    />
                                                    <Area
                                                        type="monotone"
                                                        dataKey="percent"
                                                        stroke="rgb(0, 86, 210)"
                                                        strokeWidth={3}
                                                        fill="url(#areaGradient)"
                                                    />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </Card>
                                    )}

                                    {/* Pie Chart for Completion */}
                                    {sections.length > 0 && (
                                        <Card className="chart-card" style={{ marginTop: 16 }}>
                                            <div className="chart-header">
                                                <Space>
                                                    <PieChartOutlined style={{ fontSize: 18, color: 'rgb(139, 92, 246)' }} />
                                                    <Text strong>Phân bổ hoàn thành</Text>
                                                </Space>
                                            </div>
                                            <ResponsiveContainer width="100%" height={250}>
                                                <PieChart>
                                                    <Pie
                                                        data={[
                                                            { name: 'Đã hoàn thành', value: progress.completed_lessons || 0, color: '#52c41a' },
                                                            { name: 'Chưa hoàn thành', value: (progress.total_lessons || 0) - (progress.completed_lessons || 0), color: '#d9d9d9' }
                                                        ]}
                                                        cx="50%"
                                                        cy="50%"
                                                        labelLine={false}
                                                        label={({ name, percent }) => `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`}
                                                        outerRadius={80}
                                                        fill="#8884d8"
                                                        dataKey="value"
                                                        animationBegin={0}
                                                        animationDuration={1000}
                                                    >
                                                        {[
                                                            { name: 'Đã hoàn thành', value: progress.completed_lessons || 0, color: '#52c41a' },
                                                            { name: 'Chưa hoàn thành', value: (progress.total_lessons || 0) - (progress.completed_lessons || 0), color: '#d9d9d9' }
                                                        ].map((entry, index) => (
                                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                                        ))}
                                                    </Pie>
                                                    <Tooltip />
                                                    <Legend />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </Card>
                                    )}
                                </div>

                                {/* Tabs for Resources/Comments/Notes */}
                                <Tabs
                                    items={[
                                        {
                                            key: 'overview',
                                            label: 'Tổng quan',
                                            icon: <FileTextOutlined />,
                                            children: (
                                                <div className="lesson-overview">
                                                    {currentLesson.description || 'Không có mô tả.'}
                                                </div>
                                            )
                                        },
                                        {
                                            key: 'notes',
                                            label: 'Ghi chú',
                                            icon: <BookOutlined />,
                                            children: (
                                                <div className="notes-section">
                                                    <div className="note-input-container">
                                                        <TextArea
                                                            ref={noteInputRef}
                                                            value={notes[currentLesson.id] || ''}
                                                            onChange={(e) => handleNoteChange(currentLesson.id, e.target.value)}
                                                            placeholder="Viết ghi chú của bạn tại đây... (Tự động lưu)"
                                                            rows={8}
                                                            className="note-textarea"
                                                        />
                                                        <Space style={{ marginTop: 12 }}>
                                                            <Button
                                                                type="primary"
                                                                icon={<SaveOutlined />}
                                                                onClick={saveNotes}
                                                            >
                                                                Lưu ghi chú
                                                            </Button>
                                                            {notes[currentLesson.id] && (
                                                                <Button
                                                                    danger
                                                                    icon={<DeleteOutlined />}
                                                                    onClick={() => handleDeleteNote(currentLesson.id)}
                                                                >
                                                                    Xóa ghi chú
                                                                </Button>
                                                            )}
                                                        </Space>
                                                    </div>
                                                    <div className="keyboard-shortcuts-hint">
                                                        <Text type="secondary" style={{ fontSize: 12 }}>
                                                            💡 Mẹo: Space để phát/tạm dừng, ← → để tua 10s, số 1-4 để điều chỉnh tốc độ
                                                        </Text>
                                                    </div>
                                                </div>
                                            )
                                        },
                                        {
                                            key: 'comments',
                                            label: `Thảo luận (${comments.length})`,
                                            icon: <CommentOutlined />,
                                            children: (
                                                <div className="comments-section">
                                                    <div className="comment-input">
                                                        <TextArea
                                                            value={newComment}
                                                            onChange={(e) => setNewComment(e.target.value)}
                                                            placeholder="Viết bình luận hoặc đặt câu hỏi..."
                                                            rows={3}
                                                        />
                                                        <Button
                                                            type="primary"
                                                            onClick={submitComment}
                                                            style={{ marginTop: 8 }}
                                                        >
                                                            Gửi
                                                        </Button>
                                                    </div>
                                                    <List
                                                        dataSource={comments}
                                                        renderItem={(comment: any) => (
                                                            <List.Item>
                                                                <List.Item.Meta
                                                                    avatar={<Avatar>{comment.username?.[0]}</Avatar>}
                                                                    title={comment.username}
                                                                    description={comment.content}
                                                                />
                                                            </List.Item>
                                                        )}
                                                        locale={{ emptyText: 'Chưa có bình luận nào' }}
                                                    />
                                                </div>
                                            )
                                        }
                                    ]}
                                />
                            </div>
                        </>
                    ) : (
                        <Empty
                            description="Chọn một bài học để bắt đầu"
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                        />
                    )}
                </Content>
            </Layout>
        </Layout>
    );
};

export default LearningPage;







