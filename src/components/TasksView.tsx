import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Plus, Calendar, Pencil, Trash2, Filter, User, Search, Eye, Sparkles, Wand2 } from 'lucide-react';
import { Pagination } from './ui/pagination';
import { toast } from 'sonner';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { UserData } from './AuthPage';
import axios from 'axios';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog';
import { AITaskGenerator } from './AITaskGenerator';
import { AIAutoFillTask } from './AIAutoFillTask';

interface Task {
  id: number;
  projectId: number;
  title: string;
  description: string;
  subtasks: string;
  assigneeId: number;
  status: string;
  priority: string;
  startDate: string;
  dueDate: string;
  createdBy: number;
  createdAt: string;
}

interface Project {
  id: number;
  name: string;
  color: string;
  createdBy: number;
  startDate: string;
  endDate: string;
}

interface TasksViewProps {
  currentUser: UserData;
}

export function TasksView({ currentUser }: TasksViewProps) {
  const { currentWorkspace } = useWorkspace();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectMembers, setProjectMembers] = useState<{[key: number]: any[]}>({});
  const [loading, setLoading] = useState(false);
  const [projectServiceAvailable, setProjectServiceAvailable] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isAIDialogOpen, setIsAIDialogOpen] = useState(false);
  const [isAutoFillDialogOpen, setIsAutoFillDialogOpen] = useState(false);
  const [aiResultForForm, setAiResultForForm] = useState<any>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterProject, setFilterProject] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subtasks: '',
    projectId: '',
    assigneeId: currentUser.id,
    status: 'Chưa bắt đầu',
    priority: 'Trung bình',
    dueDate: '',
  });

  useEffect(() => {
    if (currentWorkspace) {
      const loadData = async () => {
        await loadProjects();
        await loadTasks();
      };
      loadData();
    }
  }, [currentWorkspace]);

  useEffect(() => {
    if (!currentWorkspace) return;
    const interval = setInterval(async () => {
      await loadProjects();
      await loadTasks();
    }, 5000);
    return () => clearInterval(interval);
  }, [currentWorkspace]);

  // Update assignee when project changes
  useEffect(() => {
    if (formData.projectId) {
      const selectedProject = projects.find(p => p.id === parseInt(formData.projectId));
      if (selectedProject && selectedProject.createdBy !== currentUser.id) {
        setFormData(prev => ({ ...prev, assigneeId: currentUser.id }));
      }
    }
  }, [formData.projectId, projects, currentUser.id]);

  const loadProjects = async () => {
    if (!currentWorkspace) return;
    try {
      const response = await axios.get(
        `http://localhost:8083/api/projects?companyId=${currentWorkspace.id}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 3000 }
      );
      setProjects(response.data);
      
      // Load members for each project
      const membersMap: {[key: number]: any[]} = {};
      for (const project of response.data) {
        try {
          const membersRes = await axios.get(
            `http://localhost:8083/api/projects/${project.id}/members`,
            { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
          );
          
          // Get user details for each member
          const membersWithDetails = await Promise.all(
            membersRes.data.map(async (member: any) => {
              try {
                const userRes = await axios.get(
                  `http://localhost:8081/api/users/${member.userId}`,
                  { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
                );
                return { ...member, user: userRes.data };
              } catch (error) {
                return member;
              }
            })
          );
          membersMap[project.id] = membersWithDetails;
        } catch (error) {
          console.error(`Failed to load members for project ${project.id}:`, error);
          membersMap[project.id] = [];
        }
      }
      setProjectMembers(membersMap);
      setProjectServiceAvailable(true);
    } catch (error: any) {
      if (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || !error.response) {
        setProjectServiceAvailable(false);
        setProjects([]);
        setProjectMembers({});
      } else {
        console.error('Failed to load projects:', error);
      }
    }
  };

  const loadTasks = async () => {
    if (!currentWorkspace) return;
    setLoading(true);
    try {
      // Load tất cả tasks của công ty một lần
      const tasksRes = await axios.get(
        `http://localhost:8083/api/tasks?companyId=${currentWorkspace.id}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 3000 }
      );

      // Lọc tasks chỉ từ các dự án mà user tham gia
      const userParticipatingProjectIds = Object.keys(projectMembers).filter(projectId => {
        const members = projectMembers[parseInt(projectId)] || [];
        return members.some((member: any) => member.userId === currentUser.id);
      }).map(id => parseInt(id));

      const filteredTasks = tasksRes.data.filter((task: Task) => 
        userParticipatingProjectIds.includes(task.projectId)
      );

      setTasks(filteredTasks);
      setProjectServiceAvailable(true);
    } catch (error: any) {
      if (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || !error.response) {
        setProjectServiceAvailable(false);
        setTasks([]);
      } else {
        console.error('Failed to load tasks:', error);
        toast.error('Không thể tải danh sách công việc!');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.projectId) {
      toast.error('Vui lòng chọn dự án!');
      return;
    }

    const project = projects.find(p => p.id === parseInt(formData.projectId));
    if (project) {
      if (formData.dueDate < project.startDate) {
        toast.error('Hạn chốt không được trước ngày bắt đầu dự án!');
        return;
      }
      if (formData.dueDate > project.endDate) {
        toast.error('Hạn chốt không được vượt quá ngày kết thúc dự án!');
        return;
      }
    }

    if (loading) return;
    
    setLoading(true);
    try {
      await axios.post(
        `http://localhost:8083/api/projects/${formData.projectId}/tasks`,
        {
          title: formData.title,
          description: formData.description,
          subtasks: formData.subtasks,
          assigneeId: formData.assigneeId,
          status: formData.status,
          priority: formData.priority,
          dueDate: formData.dueDate,
          createdBy: currentUser.id
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      toast.success('Công việc mới đã được tạo thành công!');
      setIsCreateDialogOpen(false);
      resetForm();
      await loadTasks();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể tạo công việc!');
    } finally {
      setLoading(false);
    }
  };

  const handleEditTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !formData.projectId) {
      toast.error('Vui lòng chọn dự án!');
      return;
    }

    const project = projects.find(p => p.id === parseInt(formData.projectId));
    if (project) {
      if (formData.dueDate < project.startDate) {
        toast.error('Hạn chốt không được trước ngày bắt đầu dự án!');
        return;
      }
      if (formData.dueDate > project.endDate) {
        toast.error('Hạn chốt không được vượt quá ngày kết thúc dự án!');
        return;
      }
    }

    if (loading) return;
    
    setLoading(true);
    try {
      await axios.put(
        `http://localhost:8083/api/tasks/${selectedTask.id}`,
        {
          projectId: parseInt(formData.projectId),
          title: formData.title,
          description: formData.description,
          subtasks: formData.subtasks,
          assigneeId: formData.assigneeId,
          status: formData.status,
          priority: formData.priority,
          dueDate: formData.dueDate,
          createdBy: selectedTask.createdBy
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      toast.success('Công việc đã được cập nhật!');
      setIsEditDialogOpen(false);
      setSelectedTask(null);
      resetForm();
      await loadTasks();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể cập nhật công việc!');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!selectedTask) return;

    if (loading) return;
    
    setLoading(true);
    try {
      await axios.delete(
        `http://localhost:8083/api/tasks/${selectedTask.id}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      toast.success('Công việc đã được xóa!');
      setIsDeleteDialogOpen(false);
      setSelectedTask(null);
      await loadTasks();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể xóa công việc!');
    } finally {
      setLoading(false);
    }
  };

  const openEditDialog = (task: any) => {
    const project = projects.find(p => p.id === task.projectId);
    // Check if user is member of the project
    const members = projectMembers[task.projectId] || [];
    const isMember = members.some(m => m.userId === currentUser.id);
    if (!isMember) {
      toast.error('Bạn không có quyền chỉnh sửa công việc này!');
      return;
    }
    const isOwner = project?.createdBy === currentUser.id;
    setSelectedTask(task);
    setFormData({
      title: task.title,
      description: task.description,
      subtasks: task.subtasks || '',
      projectId: task.projectId.toString(),
      assigneeId: isOwner ? task.assigneeId : (task.assigneeId === currentUser.id ? task.assigneeId : currentUser.id),
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate,
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (task: any) => {
    const project = projects.find(p => p.id === task.projectId);
    if (project && project.createdBy !== currentUser.id) {
      toast.error('Chỉ leader của dự án mới có quyền xóa công việc!');
      return;
    }
    setSelectedTask(task);
    setIsDeleteDialogOpen(true);
  };

  const openDetailDialog = (task: any) => {
    navigate(`/mainpage/tasks/${task.id}`);
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedTask) return;
    
    setLoading(true);
    try {
      await axios.put(
        `http://localhost:8083/api/tasks/${selectedTask.id}`,
        {
          ...selectedTask,
          status: newStatus,
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      toast.success('Trạng thái công việc đã được cập nhật!');
      setSelectedTask({ ...selectedTask, status: newStatus });
      await loadTasks();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể cập nhật trạng thái!');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      subtasks: '',
      projectId: '',
      assigneeId: currentUser.id,
      status: 'Chưa bắt đầu',
      priority: 'Trung bình',
      dueDate: '',
    });
  };

  const getProjectName = (projectId: number) => {
    const project = projects.find(p => p.id === projectId);
    return project ? project.name : 'Không xác định';
  };

  const getProjectColor = (projectId: number) => {
    const project = projects.find(p => p.id === projectId);
    return project ? project.color : '#6b7280';
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'Hoàn thành':
        return 'bg-green-100 text-green-800 hover:bg-green-100';
      case 'Đang thực hiện':
        return 'bg-blue-100 text-blue-800 hover:bg-blue-100';
      case 'Chưa bắt đầu':
        return 'bg-gray-100 text-gray-800 hover:bg-gray-100';
      default:
        return '';
    }
  };

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority) {
      case 'Cao':
        return 'bg-red-100 text-red-800 hover:bg-red-100';
      case 'Trung bình':
        return 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100';
      case 'Thấp':
        return 'bg-blue-100 text-blue-800 hover:bg-blue-100';
      default:
        return '';
    }
  };

  // Filter tasks
  const filteredTasks = useMemo(() => {
    let filtered = tasks.filter(task => {
      if (filterPriority !== 'all' && task.priority !== filterPriority) return false;
      if (filterStatus !== 'all' && task.status !== filterStatus) return false;
      if (filterProject !== 'all' && task.projectId.toString() !== filterProject) return false;
      if (searchQuery && !task.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });

    // Nếu không lọc theo dự án, sắp xếp theo thời gian tạo mới nhất trước
    if (filterProject === 'all') {
      filtered = filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return filtered;
  }, [tasks, filterPriority, filterStatus, filterProject, searchQuery]);

  const paginatedTasks = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredTasks.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredTasks, currentPage]);

  const totalPages = Math.ceil(filteredTasks.length / itemsPerPage);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  return (
    <div className="space-y-6">
      {!projectServiceAvailable && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
          <div className="flex items-center justify-center gap-2">
            <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span className="text-yellow-800 font-medium">Dịch vụ dự án không khả dụng - Đang tự động thử kết nối lại...</span>
          </div>
        </div>
      )}
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-gray-900">Công Việc</h2>
          <p className="text-gray-600 mt-1">Quản lý tất cả các công việc của bạn</p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={() => setIsAutoFillDialogOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          >
            <Sparkles className="w-4 h-4" />
            Tạo bằng AI
          </Button>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2 bg-gray-900 hover:bg-gray-800">
                <Plus className="w-4 h-4" />
                Tạo Công Việc
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Tạo công việc mới</DialogTitle>
              <p className="text-sm text-gray-500">Điền thông tin để tạo công việc mới</p>
            </DialogHeader>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <Label htmlFor="title">Tiêu đề</Label>
                <Input
                  id="title"
                  placeholder="Nhập tiêu đề công việc"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="description">Mô tả</Label>
                <Textarea
                  id="description"
                  placeholder="Nhập mô tả công việc"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="subtasks">Những việc cần làm</Label>
                <Textarea
                  id="subtasks"
                  placeholder="Nhập các việc cần làm, mỗi việc một dòng"
                  rows={3}
                  value={formData.subtasks}
                  onChange={(e) => setFormData({ ...formData, subtasks: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="projectId">Dự án *</Label>
                <Select value={formData.projectId} onValueChange={(value) => setFormData({ ...formData, projectId: value })} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn dự án" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.filter(p => {
                      const members = projectMembers[p.id] || [];
                      return members.some(m => m.userId === currentUser.id) && p.status !== 'Hoàn thành';
                    }).map((project) => (
                      <SelectItem key={project.id} value={project.id.toString()}>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: project.color }}
                          />
                          {project.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="status">Trạng thái</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Chưa bắt đầu">Chưa bắt đầu</SelectItem>
                      <SelectItem value="Đang thực hiện">Đang thực hiện</SelectItem>
                      <SelectItem value="Hoàn thành">Hoàn thành</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="priority">Độ ưu tiên</Label>
                  <Select value={formData.priority} onValueChange={(value) => setFormData({ ...formData, priority: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Cao">Cao</SelectItem>
                      <SelectItem value="Trung bình">Trung bình</SelectItem>
                      <SelectItem value="Thấp">Thấp</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="assignee">Người thực hiện</Label>
                  {!formData.projectId ? (
                    <div className="px-3 py-2 border border-gray-200 rounded-md bg-gray-50 text-sm text-gray-500">
                      Vui lòng chọn dự án trước
                    </div>
                  ) : (
                    <Select 
                      value={formData.assigneeId.toString()} 
                      onValueChange={(value) => {
                        console.log('Selected assignee:', value);
                        setFormData({ ...formData, assigneeId: parseInt(value) });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue>
                          {(() => {
                            const members = projectMembers[parseInt(formData.projectId)] || [];
                            console.log('Project members for create:', members);
                            const selectedMember = members.find(m => m.userId === formData.assigneeId);
                            return selectedMember?.user?.fullName || 'Chọn người thực hiện';
                          })()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {(() => {
                          const members = projectMembers[parseInt(formData.projectId)] || [];
                          const selectedProject = projects.find(p => p.id === parseInt(formData.projectId));
                          const isOwner = selectedProject?.createdBy === currentUser.id;
                          console.log('Rendering members:', members.length, 'isOwner:', isOwner);
                          const filteredMembers = isOwner ? members : members.filter(m => m.userId === currentUser.id);
                          return filteredMembers.map((member: any) => (
                            <SelectItem key={member.userId} value={member.userId.toString()}>
                              {member.user?.fullName || `User ${member.userId}`}
                              {member.userId === currentUser.id && ' (Tôi)'}
                            </SelectItem>
                          ));
                        })()}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div>
                  <Label htmlFor="dueDate">Hạn chót</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={formData.dueDate}
                    min={formData.projectId ? projects.find(p => p.id === parseInt(formData.projectId))?.startDate : undefined}
                    max={formData.projectId ? projects.find(p => p.id === parseInt(formData.projectId))?.endDate : undefined}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => { setIsCreateDialogOpen(false); resetForm(); }}>
                  Hủy
                </Button>
                <Button type="submit" className="bg-gray-900 hover:bg-gray-800" disabled={loading}>{loading ? 'Đang tạo...' : 'Tạo công việc'}</Button>
              </div>
            </form>
          </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* AI Task Generator */}
      <AITaskGenerator
        isOpen={isAIDialogOpen}
        onClose={() => setIsAIDialogOpen(false)}
        projectId={projects.find(p => p.createdBy === currentUser.id)?.id || 0}
        onTasksCreated={loadTasks}
      />

      {/* AI Auto-Fill Task */}
      <AIAutoFillTask
        isOpen={isAutoFillDialogOpen}
        onClose={() => setIsAutoFillDialogOpen(false)}
        projects={projects}
        projectMembers={projectMembers}
        currentUser={currentUser}
        onTaskCreated={loadTasks}
      />



      {/* Filters */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600">Lọc</span>
          </div>

        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Tất cả ưu tiên" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả ưu tiên</SelectItem>
            <SelectItem value="Cao">Cao</SelectItem>
            <SelectItem value="Trung bình">Trung bình</SelectItem>
            <SelectItem value="Thấp">Thấp</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Tất cả trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            <SelectItem value="Chưa bắt đầu">Chưa bắt đầu</SelectItem>
            <SelectItem value="Đang thực hiện">Đang thực hiện</SelectItem>
            <SelectItem value="Hoàn thành">Hoàn thành</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterProject} onValueChange={setFilterProject}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Tất cả dự án" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả dự án</SelectItem>
            {projects.map((project) => (
              <SelectItem key={project.id} value={project.id.toString()}>
                {project.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-gray-500" />
            <Input
              placeholder="Tìm kiếm công việc..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="bg-white rounded-lg border border-gray-200">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-6 py-3 border-b border-gray-200 bg-gray-50">
          <div className="col-span-3 text-sm text-gray-600">Tiêu đề</div>
          <div className="col-span-2 text-sm text-gray-600">Dự án</div>
          <div className="col-span-2 text-sm text-gray-600">Người thực hiện</div>
          <div className="col-span-1 text-sm text-gray-600">Trạng thái</div>
          <div className="col-span-1 text-sm text-gray-600">Ưu tiên</div>
          <div className="col-span-2 text-sm text-gray-600">Hạn chót</div>
          <div className="col-span-1 text-sm text-gray-600 text-right">Thao tác</div>
        </div>

        {/* Table Body */}
        <div className="divide-y divide-gray-200">
          {paginatedTasks.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-500">
              Không có công việc nào
            </div>
          ) : (
            paginatedTasks.map((task) => (
              <div key={task.id} className="grid grid-cols-12 gap-4 px-6 py-4 items-center hover:bg-gray-50 transition-colors">
                <div className="col-span-3">
                  <div className="text-gray-900">{task.title}</div>
                  <div className="text-sm text-gray-500 mt-1 line-clamp-1">{task.description}</div>
                </div>

                <div className="col-span-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: getProjectColor(task.projectId) }}
                    />
                    <span className="text-sm text-gray-700">{getProjectName(task.projectId)}</span>
                  </div>
                </div>

                <div className="col-span-2">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-700">
                      {(() => {
                        const members = projectMembers[task.projectId] || [];
                        const member = members.find(m => m.userId === task.assigneeId);
                        return member?.user?.fullName || (task.assigneeId === currentUser.id ? currentUser.fullName : `User ${task.assigneeId}`);
                      })()}
                    </span>
                    {task.assigneeId === currentUser.id && (
                      <Badge variant="secondary" className="text-xs bg-blue-50 text-blue-700">Tôi</Badge>
                    )}
                  </div>
                </div>

                <div className="col-span-1">
                  <Badge variant="secondary" className={getStatusBadgeClass(task.status)}>
                    {task.status}
                  </Badge>
                </div>

                <div className="col-span-1">
                  <Badge variant="secondary" className={getPriorityBadgeClass(task.priority)}>
                    {task.priority}
                  </Badge>
                </div>

                <div className="col-span-2">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="w-4 h-4" />
                    {task.dueDate}
                  </div>
                </div>

                <div className="col-span-1 flex items-center justify-end gap-2">
                  {(() => {
                    const project = projects.find(p => p.id === task.projectId);
                    const isLeader = project && project.createdBy === currentUser.id;
                    return (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDetailDialog(task)}
                          className="h-8 w-8 text-gray-600 hover:text-green-600"
                          title="Xem chi tiết"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(task)}
                          className="h-8 w-8 text-gray-600 hover:text-blue-600"
                          disabled={!isLeader}
                          title={!isLeader ? 'Chỉ leader mới có quyền chỉnh sửa' : ''}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDeleteDialog(task)}
                          className="h-8 w-8 text-gray-600 hover:text-red-600"
                          disabled={!isLeader}
                          title={!isLeader ? 'Chỉ leader mới có quyền xóa' : ''}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </>
                    );
                  })()}
                </div>
              </div>
            ))
          )}
        </div>

        {filteredTasks.length > itemsPerPage && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            itemsPerPage={itemsPerPage}
            totalItems={filteredTasks.length}
          />
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa công việc</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditTask} className="space-y-4">
            <div>
              <Label htmlFor="edit-title">Tiêu đề</Label>
              <Input
                id="edit-title"
                placeholder="Nhập tiêu đề công việc"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="edit-description">Mô tả</Label>
              <Textarea
                id="edit-description"
                placeholder="Nhập mô tả công việc"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="edit-subtasks">Những việc cần làm</Label>
              <Textarea
                id="edit-subtasks"
                placeholder="Nhập các việc cần làm, mỗi việc một dòng"
                rows={3}
                value={formData.subtasks}
                onChange={(e) => setFormData({ ...formData, subtasks: e.target.value })}
                key={`edit-subtasks-${selectedTask?.id || 'new'}`}
              />
            </div>

            <div>
              <Label htmlFor="edit-projectId">Dự án *</Label>
              <Select value={formData.projectId} onValueChange={(value) => setFormData({ ...formData, projectId: value })} required>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn dự án" />
                </SelectTrigger>
                <SelectContent>
                  {projects.filter(p => p.status !== 'Hoàn thành').map((project) => (
                    <SelectItem key={project.id} value={project.id.toString()}>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: project.color }}
                        />
                        {project.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="edit-assignee">Người thực hiện</Label>
              {!formData.projectId ? (
                <div className="px-3 py-2 border border-gray-200 rounded-md bg-gray-50 text-sm text-gray-500">
                  Vui lòng chọn dự án trước
                </div>
              ) : (
                <Select 
                  value={formData.assigneeId.toString()} 
                  onValueChange={(value) => {
                    console.log('Selected assignee (edit):', value);
                    setFormData({ ...formData, assigneeId: parseInt(value) });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue>
                      {(() => {
                        const members = projectMembers[parseInt(formData.projectId)] || [];
                        console.log('Project members for edit:', members);
                        const selectedMember = members.find(m => m.userId === formData.assigneeId);
                        return selectedMember?.user?.fullName || 'Chọn người thực hiện';
                      })()}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(() => {
                      const members = projectMembers[parseInt(formData.projectId)] || [];
                      const selectedProject = projects.find(p => p.id === parseInt(formData.projectId));
                      const isOwner = selectedProject?.createdBy === currentUser.id;
                      console.log('Rendering members (edit):', members.length, 'isOwner:', isOwner);
                      const filteredMembers = isOwner ? members : members.filter(m => m.userId === currentUser.id);
                      return filteredMembers.map((member: any) => (
                        <SelectItem key={member.userId} value={member.userId.toString()}>
                          {member.user?.fullName || `User ${member.userId}`}
                          {member.userId === currentUser.id && ' (Tôi)'}
                        </SelectItem>
                      ));
                    })()}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-status">Trạng thái</Label>
                <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Chưa bắt đầu">Chưa bắt đầu</SelectItem>
                    <SelectItem value="Đang thực hiện">Đang thực hiện</SelectItem>
                    <SelectItem value="Hoàn thành">Hoàn thành</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="edit-priority">Độ ưu tiên</Label>
                <Select value={formData.priority} onValueChange={(value) => setFormData({ ...formData, priority: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cao">Cao</SelectItem>
                    <SelectItem value="Trung bình">Trung bình</SelectItem>
                    <SelectItem value="Thấp">Thấp</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="edit-dueDate">Hạn chót</Label>
              <Input
                id="edit-dueDate"
                type="date"
                value={formData.dueDate}
                min={formData.projectId ? projects.find(p => p.id === parseInt(formData.projectId))?.startDate : undefined}
                max={formData.projectId ? projects.find(p => p.id === parseInt(formData.projectId))?.endDate : undefined}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => { setIsEditDialogOpen(false); resetForm(); }}>
                Hủy
              </Button>
              <Button type="submit" className="bg-gray-900 hover:bg-gray-800" disabled={loading}>{loading ? 'Đang cập nhật...' : 'Cập nhật'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Task Detail Dialog */}
      <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Chi tiết công việc</DialogTitle>
          </DialogHeader>
          {selectedTask && (
            <div className="space-y-4">
              <div>
                <Label className="text-gray-600">Tiêu đề</Label>
                <p className="text-lg font-medium text-gray-900 mt-1">{selectedTask.title}</p>
              </div>

              <div>
                <Label className="text-gray-600">Mô tả</Label>
                <p className="text-gray-700 mt-1">{selectedTask.description || 'Không có mô tả'}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-600">Dự án</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: getProjectColor(selectedTask.projectId) }}
                    />
                    <span className="text-gray-900">{getProjectName(selectedTask.projectId)}</span>
                  </div>
                </div>

                <div>
                  <Label className="text-gray-600">Người thực hiện</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <User className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-900">
                      {(() => {
                        const members = projectMembers[selectedTask.projectId] || [];
                        const member = members.find(m => m.userId === selectedTask.assigneeId);
                        return member?.user?.fullName || (selectedTask.assigneeId === currentUser.id ? currentUser.fullName : `User ${selectedTask.assigneeId}`);
                      })()}
                    </span>
                    {selectedTask.assigneeId === currentUser.id && (
                      <Badge variant="secondary" className="text-xs bg-blue-50 text-blue-700">Tôi</Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-600">Độ ưu tiên</Label>
                  <div className="mt-1">
                    <Badge variant="secondary" className={getPriorityBadgeClass(selectedTask.priority)}>
                      {selectedTask.priority}
                    </Badge>
                  </div>
                </div>

                <div>
                  <Label className="text-gray-600">Hạn chót</Label>
                  <div className="flex items-center gap-2 text-gray-900 mt-1">
                    <Calendar className="w-4 h-4" />
                    {selectedTask.dueDate}
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-gray-600">Trạng thái</Label>
                {selectedTask.assigneeId === currentUser.id ? (
                  <div className="mt-2">
                    <Select 
                      value={selectedTask.status} 
                      onValueChange={handleStatusChange}
                      disabled={loading}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Chưa bắt đầu">Chưa bắt đầu</SelectItem>
                        <SelectItem value="Đang thực hiện">Đang thực hiện</SelectItem>
                        <SelectItem value="Hoàn thành">Hoàn thành</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500 mt-1">Bạn có thể thay đổi trạng thái công việc được giao cho mình</p>
                  </div>
                ) : (
                  <div className="mt-1">
                    <Badge variant="secondary" className={getStatusBadgeClass(selectedTask.status)}>
                      {selectedTask.status}
                    </Badge>
                    <p className="text-xs text-gray-500 mt-1">Chỉ người được giao mới có thể thay đổi trạng thái</p>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-4">
                <Button onClick={() => setIsDetailDialogOpen(false)}>
                  Đóng
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa công việc "{selectedTask?.title}"? Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteTask} className="bg-red-600 hover:bg-red-700" disabled={loading}>
              {loading ? 'Đang xóa...' : 'Xóa'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}