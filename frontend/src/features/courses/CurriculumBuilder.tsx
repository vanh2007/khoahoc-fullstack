import React, { useState, useEffect } from 'react';
import { Button, List, Input, Modal, message, Space, Typography, Upload, Progress, Collapse } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, UploadOutlined, VideoCameraOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const { Text, Title } = Typography;
const { Panel } = Collapse;

interface Lesson {
    id: number;
    title: string;
    video_path?: string;
    duration?: string;
    order: number;
}

interface Section {
    id: number;
    title: string;
    order: number;
    lessons: Lesson[];
}

interface CurriculumBuilderProps {
    courseId: number;
}

const CurriculumBuilder: React.FC<CurriculumBuilderProps> = ({ courseId }) => {
    const [sections, setSections] = useState<Section[]>([]);
    const [loading, setLoading] = useState(false);

    // Modal states
    const [isSectionModalVisible, setIsSectionModalVisible] = useState(false);
    const [isLessonModalVisible, setIsLessonModalVisible] = useState(false);
    const [uploadModalVisible, setUploadModalVisible] = useState(false);

    // Edit states
    const [editingSection, setEditingSection] = useState<Section | null>(null);
    const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
    const [currentSectionId, setCurrentSectionId] = useState<number | null>(null);

    // Form inputs
    const [titleInput, setTitleInput] = useState('');
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [uploadProgress, setUploadProgress] = useState(0);

    const fetchSections = async () => {
        setLoading(true);
        try {
            const { data } = await axiosClient.get(`/content/courses/${courseId}/sections`);
            setSections(data);
        } catch (error) {
            message.error('Lỗi tải nội dung khóa học');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (courseId) {
            fetchSections();
        }
    }, [courseId]);

    // --- Section Handlers ---

    const handleSaveSection = async () => {
        if (!titleInput.trim()) return message.error('Vui lòng nhập tên chương');

        try {
            if (editingSection) {
                await axiosClient.put(`/content/sections/${editingSection.id}`, { title: titleInput });
                message.success('Cập nhật chương thành công');
            } else {
                await axiosClient.post(`/content/courses/${courseId}/sections`, { title: titleInput });
                message.success('Tạo chương mới thành công');
            }
            setIsSectionModalVisible(false);
            setTitleInput('');
            fetchSections();
        } catch (error) {
            message.error('Có lỗi xảy ra');
        }
    };

    const handleDeleteSection = async (id: number) => {
        Modal.confirm({
            title: 'Xóa chương này?',
            content: 'Tất cả bài học trong chương sẽ bị xóa. Hành động này không thể hoàn tác.',
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: async () => {
                try {
                    await axiosClient.delete(`/content/sections/${id}`);
                    message.success('Đã xóa chương');
                    fetchSections();
                } catch (error) {
                    message.error('Lỗi khi xóa chương');
                }
            }
        });
    };

    // --- Lesson Handlers ---

    const handleSaveLesson = async () => {
        if (!titleInput.trim()) return message.error('Vui lòng nhập tên bài học');
        if (!currentSectionId && !editingLesson) return;

        try {
            if (editingLesson) {
                await axiosClient.put(`/content/lessons/${editingLesson.id}`, { title: titleInput });
                message.success('Cập nhật bài học thành công');
            } else {
                await axiosClient.post(`/content/sections/${currentSectionId}/lessons`, { title: titleInput });
                message.success('Tạo bài học mới thành công');
            }
            setIsLessonModalVisible(false);
            setTitleInput('');
            fetchSections();
        } catch (error) {
            message.error('Có lỗi xảy ra');
        }
    };

    const handleDeleteLesson = async (id: number) => {
        try {
            await axiosClient.delete(`/content/lessons/${id}`);
            message.success('Đã xóa bài học');
            fetchSections();
        } catch (error) {
            message.error('Lỗi khi xóa bài học');
        }
    };

    // --- Video Upload Handler ---

    const handleUploadVideo = async () => {
        if (!videoFile || !editingLesson) return;

        const formData = new FormData();
        formData.append('video', videoFile);

        try {
            await axiosClient.post(`/content/lessons/${editingLesson.id}/video`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                onUploadProgress: (progressEvent) => {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
                    setUploadProgress(percentCompleted);
                }
            });
            message.success('Upload video thành công');
            setUploadModalVisible(false);
            setVideoFile(null);
            setUploadProgress(0);
            fetchSections();
        } catch (error) {
            message.error('Lỗi upload video');
            setUploadProgress(0);
        }
    };

    // --- Drag and Drop (Placeholder for now as react-beautiful-dnd needs strict mode handling) ---
    // For simplicity, we will implement buttons for moving items up/down later if needed.
    // React Beautiful DND integration requires careful setup with strict mode.

    return (
        <div style={{ padding: '20px 0' }}>
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
                <Title level={5}>Nội dung khóa học</Title>
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => {
                        setEditingSection(null);
                        setTitleInput('');
                        setIsSectionModalVisible(true);
                    }}
                >
                    Thêm chương mới
                </Button>
            </div>

            <Collapse
                accordion
                defaultActiveKey={sections.length > 0 ? [sections[0].id] : []}
                style={{ background: 'white' }}
            >
                {sections.map(section => (
                    <Panel
                        key={section.id}
                        header={
                            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                                <Text strong>{section.title} ({section.lessons?.length || 0} bài học)</Text>
                                <Space onClick={e => e.stopPropagation()}>
                                    <Button
                                        type="text"
                                        icon={<EditOutlined />}
                                        onClick={() => {
                                            setEditingSection(section);
                                            setTitleInput(section.title);
                                            setIsSectionModalVisible(true);
                                        }}
                                    />
                                    <Button
                                        type="text"
                                        danger
                                        icon={<DeleteOutlined />}
                                        onClick={() => handleDeleteSection(section.id)}
                                    />
                                </Space>
                            </div>
                        }
                    >
                        <List
                            dataSource={section.lessons}
                            renderItem={lesson => (
                                <List.Item
                                    actions={[
                                        <Button
                                            key="video"
                                            icon={lesson.video_path ? <VideoCameraOutlined style={{ color: '#52c41a' }} /> : <UploadOutlined />}
                                            onClick={() => {
                                                setEditingLesson(lesson);
                                                setUploadModalVisible(true);
                                            }}
                                        >
                                            {lesson.video_path ? 'Đổi Video' : 'Upload Video'}
                                        </Button>,
                                        <Button
                                            key="edit"
                                            icon={<EditOutlined />}
                                            onClick={() => {
                                                setEditingLesson(lesson);
                                                setTitleInput(lesson.title);
                                                setIsLessonModalVisible(true);
                                            }}
                                        />,
                                        <Button
                                            key="delete"
                                            danger
                                            icon={<DeleteOutlined />}
                                            onClick={() => handleDeleteLesson(lesson.id)}
                                        />
                                    ]}
                                >
                                    <List.Item.Meta
                                        title={<Text>{lesson.title}</Text>}
                                        description={
                                            lesson.video_path ?
                                                <Text type="success" style={{ fontSize: 12 }}><VideoCameraOutlined /> Video đã tải lên</Text> :
                                                <Text type="secondary" style={{ fontSize: 12 }}>Chưa có nội dung video</Text>
                                        }
                                    />
                                </List.Item>
                            )}
                        />
                        <Button
                            type="dashed"
                            block
                            icon={<PlusOutlined />}
                            style={{ marginTop: 12 }}
                            onClick={() => {
                                setEditingLesson(null);
                                setCurrentSectionId(section.id);
                                setTitleInput('');
                                setIsLessonModalVisible(true);
                            }}
                        >
                            Thêm bài học
                        </Button>
                    </Panel>
                ))}
            </Collapse>

            {sections.length === 0 && (
                <div style={{ textAlign: 'center', padding: '40px 0', border: '1px dashed #d9d9d9', borderRadius: 8, marginTop: 16 }}>
                    <Text type="secondary">Chưa có nội dung nào. Hãy thêm chương đầu tiên!</Text>
                </div>
            )}

            {/* Section Modal */}
            <Modal
                title={editingSection ? 'Sửa tên chương' : 'Thêm chương mới'}
                open={isSectionModalVisible}
                onOk={handleSaveSection}
                onCancel={() => setIsSectionModalVisible(false)}
            >
                <Input
                    placeholder="Tên chương (VD: Giới thiệu)"
                    value={titleInput}
                    onChange={e => setTitleInput(e.target.value)}
                />
            </Modal>

            {/* Lesson Modal */}
            <Modal
                title={editingLesson ? 'Sửa tên bài học' : 'Thêm bài học mới'}
                open={isLessonModalVisible}
                onOk={handleSaveLesson}
                onCancel={() => setIsLessonModalVisible(false)}
            >
                <Input
                    placeholder="Tên bài học (VD: Cài đặt môi trường)"
                    value={titleInput}
                    onChange={e => setTitleInput(e.target.value)}
                />
            </Modal>

            {/* Upload Modal */}
            <Modal
                title={`Upload Video: ${editingLesson?.title}`}
                open={uploadModalVisible}
                onOk={handleUploadVideo}
                onCancel={() => {
                    setUploadModalVisible(false);
                    setVideoFile(null);
                    setUploadProgress(0);
                }}
                okText="Upload"
                okButtonProps={{ disabled: !videoFile || uploadProgress > 0 }}
            >
                <Upload.Dragger
                    accept="video/*"
                    beforeUpload={(file) => {
                        setVideoFile(file);
                        return false;
                    }}
                    onRemove={() => setVideoFile(null)}
                    maxCount={1}
                    fileList={videoFile ? [videoFile as any] : []}
                >
                    <p className="ant-upload-drag-icon">
                        <VideoCameraOutlined />
                    </p>
                    <p className="ant-upload-text">Kéo thả video vào đây hoặc click để chọn</p>
                </Upload.Dragger>

                {uploadProgress > 0 && (
                    <div style={{ marginTop: 16 }}>
                        <Progress percent={uploadProgress} status={uploadProgress === 100 ? 'success' : 'active'} />
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default CurriculumBuilder;







