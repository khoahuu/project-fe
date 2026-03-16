import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { ChatBot } from '../components/ChatBot';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { Button } from '../components/ui/button';
import { ArrowLeft, Calendar, Users, CheckCircle2, Clock, AlertCircle, FileText } from 'lucide-react';
import { UserAvatar } from '../components/UserAvatar';
import { AIReportGenerator } from '../components/AIReportGenerator';
import { ProjectComments } from '../components/ProjectComments';
import axios from 'axios';
import { toast } from 'sonner';

interface Project {
  id: number;
  name: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  color: string;
  progress: number;
}

interface Task {
  id: number;
  title: string;
  status: string;
  assigneeId: number;
}

interface MemberProgress {
  userId: number;
  fullName: string;
  email: string;
  avatarUrl?: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  progress: number;
}

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [memberProgress, setMemberProgress] = useState<MemberProgress[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [serviceAvailable, setServiceAvailable] = useState(true);
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);

  useEffect(() => {
    loadProjectDetails();
  }, [projectId]);

  useEffect(() => {
    if (!projectId) return;
    const interval = setInterval(() => {
      if (!serviceAvailable) {
        console.log('Retrying to connect to project service...');
        loadProjectDetails();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [projectId, serviceAvailable]);

  const loadProjectDetails = async () => {
    if (!projectId) return;
    
    setLoading(true);
    try {
      // Load project info
      const projectRes = await axios.get(
        `http://localhost:8083/api/projects/${projectId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 3000 }
      );
      setProject(projectRes.data);

      // Load tasks
      const tasksRes = await axios.get(
        `http://localhost:8083/api/projects/${projectId}/tasks`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 3000 }
      );
      const tasks: Task[] = tasksRes.data;
      setTasks(tasks);

      // Load members
      const membersRes = await axios.get(
        `http://localhost:8083/api/projects/${projectId}/members`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 3000 }
      );
      const members = membersRes.data;

      // Load user info for each member
      const progressData: MemberProgress[] = await Promise.all(
        members.map(async (member: any) => {
          try {
            const userRes = await axios.get(
              `http://localhost:8081/api/users/${member.userId}`,
              { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
            );
            const userData = userRes.data;
            
            const memberTasks = tasks.filter(t => t.assigneeId === member.userId);
            const completed = memberTasks.filter(t => t.status === 'Hoàn thành').length;
            const inProgress = memberTasks.filter(t => t.status === 'Đang thực hiện').length;
            const pending = memberTasks.filter(t => t.status === 'Chờ xử lý').length;
            const total = memberTasks.length;
            
            return {
              userId: member.userId,
              fullName: userData.fullName || 'Unknown',
              email: userData.email || '',
              avatarUrl: userData.avatarUrl,
              totalTasks: total,
              completedTasks: completed,
              inProgressTasks: inProgress,
              pendingTasks: pending,
              progress: total === 0 ? 0 : Math.round((completed / total) * 100)
            };
          } catch (error) {
            console.error(`Failed to load user ${member.userId}:`, error);
            return {
              userId: member.userId,
              fullName: 'Unknown',
              email: '',
              totalTasks: 0,
              completedTasks: 0,
              inProgressTasks: 0,
              pendingTasks: 0,
              progress: 0
            };
          }
        })
      );

      setMemberProgress(progressData);

      // Tính tiến độ tổng thể dựa trên tất cả tasks
      const totalTasks = tasks.length;
      const completedTasks = tasks.filter(t => t.status === 'Hoàn thành').length;
      const overallProgress = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
      
      // Cập nhật tiến độ dự án
      setProject(prev => prev ? { ...prev, progress: overallProgress } : null);
      setServiceAvailable(true);
    } catch (error: any) {
      if (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || !error.response) {
        setServiceAvailable(false);
        setProject(null);
        setTasks([]);
        setMemberProgress([]);
      } else {
        console.error('Failed to load project details:', error);
        toast.error('Không thể tải thông tin dự án!');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/startingpage');
  };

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

  if (!project && !serviceAvailable) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Header
          user={user}
          onNavigateToSettings={() => navigate('/mainpage/settings')}
          onLogout={handleLogout}
          showSidebarTrigger={false}
        />
        <main className="flex-1 flex items-center justify-center">
          <div className="max-w-md w-full mx-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
              <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-yellow-800 mb-2">Dịch vụ dự án không khả dụng</h3>
                  <p className="text-yellow-700 mb-4">Đang tự động thử kết nối lại...</p>
                </div>
                <Button onClick={() => navigate('/mainpage/projects')} variant="outline">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Quay lại danh sách dự án
                </Button>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Không tìm thấy dự án</p>
          <Button onClick={() => navigate('/mainpage/projects')} className="mt-4">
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
          <Button
            variant="ghost"
            onClick={() => navigate('/mainpage/projects')}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Quay lại danh sách dự án
          </Button>

          {/* Project Info */}
          <Card className="mb-6">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                    <CardTitle className="text-2xl">{project.name}</CardTitle>
                    <Badge
                      variant={
                        project.status === 'Hoàn thành'
                          ? 'default'
                          : project.status === 'Đang thực hiện'
                          ? 'default'
                          : 'secondary'
                      }
                      className={
                        project.status === 'Hoàn thành'
                          ? 'bg-green-100 text-green-800 hover:bg-green-100'
                          : project.status === 'Đang thực hiện'
                          ? 'bg-blue-100 text-blue-800 hover:bg-blue-100'
                          : ''
                      }
                    >
                      {project.status}
                    </Badge>
                  </div>
                  <p className="text-gray-600">{project.description}</p>
                </div>
                <Button
                  onClick={() => setIsReportDialogOpen(true)}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Báo cáo bằng AI
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                    <Calendar className="w-4 h-4" />
                    <span>Ngày bắt đầu</span>
                  </div>
                  <p className="font-medium">{project.startDate}</p>
                </div>
                <div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                    <Calendar className="w-4 h-4" />
                    <span>Ngày kết thúc</span>
                  </div>
                  <p className="font-medium">{project.endDate}</p>
                </div>
                <div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                    <Users className="w-4 h-4" />
                    <span>Số thành viên</span>
                  </div>
                  <p className="font-medium">{memberProgress.length} người</p>
                </div>
              </div>
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Tiến độ tổng thể</span>
                  <span className="text-sm font-bold">{project.progress}%</span>
                </div>
                <Progress value={project.progress} className="h-3" />
              </div>
            </CardContent>
          </Card>

          {/* Member Progress */}
          <div>
            <h3 className="text-xl font-semibold mb-4">Tiến độ công việc của thành viên</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {memberProgress.map((member) => (
                <Card key={member.userId}>
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <UserAvatar 
                        user={{ fullName: member.fullName, avatarUrl: member.avatarUrl }} 
                        className="h-12 w-12" 
                        fallbackClassName="bg-gradient-to-br from-blue-500 to-purple-600 text-white font-semibold"
                      />
                      <div className="flex-1">
                        <CardTitle className="text-base">{member.fullName}</CardTitle>
                        <p className="text-sm text-gray-500">{member.email}</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-600">Tiến độ</span>
                        <span className="text-sm font-semibold">{member.progress}%</span>
                      </div>
                      <Progress value={member.progress} />
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                        <span className="text-gray-600">Hoàn thành:</span>
                        <span className="font-semibold">{member.completedTasks}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-blue-600" />
                        <span className="text-gray-600">Đang làm:</span>
                        <span className="font-semibold">{member.inProgressTasks}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-yellow-600" />
                        <span className="text-gray-600">Chờ xử lý:</span>
                        <span className="font-semibold">{member.pendingTasks}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-gray-600" />
                        <span className="text-gray-600">Tổng:</span>
                        <span className="font-semibold">{member.totalTasks}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            {memberProgress.length === 0 && (
              <Card>
                <CardContent className="py-12 text-center">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600">Chưa có thành viên nào trong dự án này</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Project Comments */}
          <div className="mt-6">
            <ProjectComments projectId={project.id} currentUserId={user.id} />
          </div>
        </div>
      </main>
      <Footer />
      <ChatBot />
      
      {/* AI Report Generator */}
      {project && (
        <AIReportGenerator
          isOpen={isReportDialogOpen}
          onClose={() => setIsReportDialogOpen(false)}
          projectId={project.id}
          projectName={project.name}
          projectDescription={project.description}
          startDate={project.startDate}
          endDate={project.endDate}
          status={project.status}
          progress={project.progress}
          tasks={tasks}
          members={memberProgress}
        />
      )}
    </div>
  );
}
