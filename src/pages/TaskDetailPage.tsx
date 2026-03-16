import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { ChatBot } from '../components/ChatBot';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ArrowLeft, Calendar, User, FolderOpen, Upload, FileText, Download, X } from 'lucide-react';
import { TaskComments } from '../components/TaskComments';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8083';

export default function TaskDetailPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [task, setTask] = useState<any>(null);
  const [project, setProject] = useState<any>(null);
  const [assignee, setAssignee] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadTaskDetail();
  }, [taskId]);

  const loadTaskDetail = async () => {
    try {
      const token = localStorage.getItem('token');
      const taskRes = await axios.get(`${API_BASE_URL}/api/tasks/${taskId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTask(taskRes.data);

      if (taskRes.data.projectId) {
        const projectRes = await axios.get(`${API_BASE_URL}/api/projects/${taskRes.data.projectId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setProject(projectRes.data);
      }

      if (taskRes.data.assigneeId) {
        const userRes = await axios.get(`http://localhost:8081/api/users/${taskRes.data.assigneeId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setAssignee(userRes.data);
      }
    } catch (error) {
      toast.error('Không thể tải thông tin công việc');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_BASE_URL}/api/tasks/${taskId}`, 
        { ...task, status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTask({ ...task, status: newStatus });
      toast.success('Cập nhật trạng thái thành công');
    } catch (error) {
      toast.error('Không thể cập nhật trạng thái');
    }
  };

  const handleProgressChange = async (newProgress: number) => {
    try {
      const token = localStorage.getItem('token');
      console.log('Updating progress to:', newProgress);
      console.log('Current task:', task);
      
      // Prepare clean task data
      const taskData = {
        id: task.id,
        projectId: task.projectId,
        title: task.title,
        description: task.description,
        assigneeId: task.assigneeId,
        status: task.status,
        priority: task.priority,
        startDate: task.startDate,
        dueDate: task.dueDate,
        createdBy: task.createdBy,
        attachmentUrl: task.attachmentUrl,
        attachmentName: task.attachmentName,
        progress: newProgress
      };
      
      console.log('Sending task data:', taskData);
      
      const response = await axios.put(`${API_BASE_URL}/api/tasks/${taskId}`, 
        taskData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      console.log('Update response:', response.data);
      setTask({ ...task, progress: newProgress });
      toast.success(`Cập nhật tiến độ thành công: ${newProgress}%`);
    } catch (error: any) {
      console.error('Progress update error:', error.response?.data || error);
      toast.error(error.response?.data?.message || 'Không thể cập nhật tiến độ');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File quá lớn! Kích thước tối đa 10MB');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      const token = localStorage.getItem('token');
      const uploadRes = await axios.post(`${API_BASE_URL}/api/upload`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      const fullUrl = `${API_BASE_URL}${uploadRes.data.url}`;

      await axios.patch(`${API_BASE_URL}/api/tasks/${taskId}/attachment`, {
        attachmentUrl: fullUrl,
        attachmentName: file.name
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setTask({ ...task, attachmentUrl: fullUrl, attachmentName: file.name });
      toast.success('Upload file thành công');
    } catch (error) {
      toast.error('Không thể upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveFile = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.patch(`${API_BASE_URL}/api/tasks/${taskId}/attachment`, {
        attachmentUrl: null,
        attachmentName: null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setTask({ ...task, attachmentUrl: null, attachmentName: null });
      toast.success('Xóa file thành công');
    } catch (error) {
      toast.error('Không thể xóa file');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Hoàn thành': return 'bg-green-100 text-green-700';
      case 'Đang thực hiện': return 'bg-blue-100 text-blue-700';
      case 'Chưa bắt đầu': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Cao': return 'bg-red-100 text-red-700';
      case 'Trung bình': return 'bg-yellow-100 text-yellow-700';
      case 'Thấp': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const isImage = (filename: string) => {
    return /\.(jpg|jpeg|png|gif|bmp|webp)$/i.test(filename);
  };

  const handleLogout = () => {
    logout();
    navigate('/startingpage');
  };

  const currentUserId = user?.id || 0;
  const isAssignee = task?.assigneeId === currentUserId;

  if (!user) {
    navigate('/startingpage');
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Không tìm thấy công việc</p>
          <Button onClick={() => navigate(-1)} className="mt-4">
            Quay lại
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header
        user={user}
        onNavigateToSettings={() => navigate('/mainpage/settings')}
        onLogout={handleLogout}
        showSidebarTrigger={false}
      />
      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Quay lại
          </Button>

          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-2xl mb-2">{task.title}</CardTitle>
                  <p className="text-gray-600">{task.description}</p>
                  {task.subtasks && (
                    <div className="mt-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Những việc cần làm:</h4>
                      <div className="text-gray-600 whitespace-pre-line">{task.subtasks}</div>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={getStatusColor(task.status)}>{task.status}</Badge>
                  {task.priority && <Badge className={getPriorityColor(task.priority)}>Ưu tiên: {task.priority}</Badge>}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* File Attachment */}
              <Card>
                <CardContent className="p-4">
                  <h3 className="text-sm font-medium mb-3">Tài liệu đính kèm</h3>
                  
                  {task.attachmentUrl ? (
                    <div className="space-y-3">
                      {isImage(task.attachmentName) ? (
                        <div className="relative">
                          <img 
                            src={task.attachmentUrl} 
                            alt={task.attachmentName}
                            className="max-w-full h-auto rounded-lg border"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                          <FileText className="w-8 h-8 text-blue-600" />
                          <div className="flex-1">
                            <p className="text-sm font-medium">{task.attachmentName}</p>
                          </div>
                        </div>
                      )}
                      
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => window.open(task.attachmentUrl, '_blank')}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Tải xuống
                        </Button>
                        
                        {isAssignee && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={handleRemoveFile}
                          >
                            <X className="w-4 h-4 mr-2" />
                            Xóa file
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div>
                      {isAssignee ? (
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                          <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                          <p className="text-sm text-gray-600 mb-3">Chưa có file đính kèm</p>
                          <input 
                            type="file" 
                            id="file-upload"
                            className="hidden" 
                            onChange={handleFileUpload}
                            disabled={uploading}
                          />
                          <Button 
                            variant="outline" 
                            size="sm" 
                            disabled={uploading}
                            onClick={() => document.getElementById('file-upload')?.click()}
                          >
                            {uploading ? 'Đang upload...' : 'Chọn file'}
                          </Button>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-4">Chưa có file đính kèm</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {project && (
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
                          <FolderOpen className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                          <p className="text-gray-500 text-xs">Dự án</p>
                          <p className="text-gray-900 text-sm">{project.name}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {assignee && (
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                          <User className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-gray-500 text-xs">Người thực hiện</p>
                          <p className="text-gray-900 text-sm">{assignee.fullName}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {task.dueDate && (
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center">
                          <Calendar className="w-5 h-5 text-orange-600" />
                        </div>
                        <div>
                          <p className="text-gray-500 text-xs">Hạn hoàn thành</p>
                          <p className="text-gray-900 text-sm">{new Date(task.dueDate).toLocaleDateString('vi-VN')}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Status Update */}
                <Card>
                  <CardContent className="p-4">
                    <div className="space-y-2">
                      <p className="text-gray-500 text-xs">Trạng thái</p>
                      {isAssignee ? (
                        <Select value={task.status} onValueChange={handleStatusChange}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Chưa bắt đầu">Chưa bắt đầu</SelectItem>
                            <SelectItem value="Đang thực hiện">Đang thực hiện</SelectItem>
                            <SelectItem value="Hoàn thành">Hoàn thành</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="px-3 py-2 border border-gray-200 rounded-md bg-gray-50">
                          <Badge className={getStatusColor(task.status)}>{task.status}</Badge>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Progress Bar - Everyone can see, only assignee can edit */}
              <Card>
                <CardContent className="p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-700">Tiến độ công việc</p>
                      <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                        {task.progress || 0}%
                      </span>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="relative h-3 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 to-purple-600 transition-all duration-300 rounded-full"
                        style={{ width: `${task.progress || 0}%` }}
                      />
                    </div>
                    
                    {isAssignee ? (
                      <>
                        {/* Slider - Only for assignee */}
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="5"
                          value={task.progress || 0}
                          onChange={(e) => handleProgressChange(Number(e.target.value))}
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                        />
                        
                        {/* Quick Actions - Only for assignee */}
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleProgressChange(0)}
                            className="flex-1"
                          >
                            0%
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleProgressChange(25)}
                            className="flex-1"
                          >
                            25%
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleProgressChange(50)}
                            className="flex-1"
                          >
                            50%
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleProgressChange(75)}
                            className="flex-1"
                          >
                            75%
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleProgressChange(100)}
                            className="flex-1"
                          >
                            100%
                          </Button>
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-gray-500 text-center py-2">
                        Chỉ người thực hiện mới có thể cập nhật tiến độ
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>

          {/* Task Comments */}
          <div className="mt-6">
            <TaskComments taskId={Number(taskId)} currentUserId={currentUserId} />
          </div>
        </div>
      </main>
      <Footer />
      <ChatBot />
    </div>
  );
}
