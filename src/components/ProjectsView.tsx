import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Plus, Calendar, Users, Pencil, Trash2, Search } from 'lucide-react';
import { Pagination } from './ui/pagination';
import { toast } from 'sonner';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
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

interface Project {
  id: number;
  companyId: number;
  name: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  color: string;
  progress: number;
  createdBy: number;
  teamIds?: number[];
}

export function ProjectsView() {
  const navigate = useNavigate();
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [serviceAvailable, setServiceAvailable] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    status: 'Chưa bắt đầu',
    startDate: '',
    endDate: '',
    color: '#3b82f6',
    teamIds: [] as number[],
  });
  const [teams, setTeams] = useState<any[]>([]);
  const [myAdminTeams, setMyAdminTeams] = useState<any[]>([]);

  useEffect(() => {
    if (currentWorkspace) {
      loadProjects();
      loadTeams();
    }
  }, [currentWorkspace]);

  useEffect(() => {
    if (!currentWorkspace) return;
    const interval = setInterval(() => {
      loadProjects();
    }, 3000);
    return () => clearInterval(interval);
  }, [currentWorkspace]);

  const loadTeams = async () => {
    if (!currentWorkspace || !user) return;
    try {
      const response = await axios.get(
        `http://localhost:8082/api/teams?companyId=${currentWorkspace.id}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      // Defensive: ensure teams belong to the current workspace (backend should already honor companyId)
      const allTeams = response.data || [];
      const workspaceTeams = allTeams.filter((t: any) => t.companyId === currentWorkspace.id);
      setTeams(workspaceTeams);

      // Fetch members for each team but tolerate individual request failures
      const membersPromises = workspaceTeams.map((team: any) =>
        axios
          .get(`http://localhost:8082/api/team-members/team/${team.id}`, {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
          })
          .catch((err) => {
            console.warn(`Failed to load members for team ${team.id}:`, err);
            return { data: [] };
          })
      );
      const membersResponses = await Promise.all(membersPromises);

      // Keep only teams where the current user is an admin (role check case-insensitive)
      const adminTeams = workspaceTeams.filter((team: any, index: number) => {
        const members = membersResponses[index]?.data || [];
        const myMember = members.find((m: any) => m.userId === user.id);
        return (
          myMember &&
          typeof myMember.role === 'string' &&
          myMember.role.toLowerCase() === 'admin'
        );
      });
      setMyAdminTeams(adminTeams);
    } catch (error) {
      console.error('Failed to load teams:', error);
    }
  };

  const loadProjects = async () => {
    if (!currentWorkspace) return;
    
    setLoading(true);
    try {
      const response = await axios.get(
        `http://localhost:8083/api/projects?companyId=${currentWorkspace.id}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 3000 }
      );
      
      const projectsWithProgress = await Promise.all(
        response.data.map(async (project: Project) => {
          try {
            const tasksRes = await axios.get(
              `http://localhost:8083/api/projects/${project.id}/tasks`,
              { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 3000 }
            );
            const tasks = tasksRes.data;
            const completedTasks = tasks.filter((t: any) => t.status === 'Hoàn thành').length;
            const totalTasks = tasks.length;
            const calculatedProgress = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
            return { ...project, progress: calculatedProgress };
          } catch (error) {
            return project;
          }
        })
      );
      
      setProjects(projectsWithProgress);
      setServiceAvailable(true);
    } catch (error: any) {
      if (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || !error.response) {
        setServiceAvailable(false);
        setProjects([]);
      } else {
        console.error('Failed to load projects:', error);
        toast.error('Không thể tải danh sách dự án!');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentWorkspace || !user) return;

    if (!serviceAvailable) {
      toast.error('Dịch vụ dự án hiện không khả dụng!');
      return;
    }

    if (formData.startDate && formData.endDate && formData.startDate > formData.endDate) {
      toast.error('Ngày kết thúc phải sau ngày bắt đầu!');
      return;
    }

    if (loading) return;
    
    setLoading(true);
    try {
      await axios.post(
        'http://localhost:8083/api/projects',
        {
          companyId: currentWorkspace.id,
          name: formData.name,
          description: formData.description,
          status: formData.status,
          startDate: formData.startDate,
          endDate: formData.endDate,
          color: formData.color,
          progress: 0,
          createdBy: user.id,
          teamIds: formData.teamIds
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 5000 }
      );
      toast.success('Dự án mới đã được tạo thành công!');
      setIsCreateDialogOpen(false);
      resetForm();
      await loadProjects();
    } catch (error: any) {
      if (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || !error.response) {
        setServiceAvailable(false);
        toast.error('Dịch vụ dự án hiện không khả dụng!');
      } else {
        toast.error(error.response?.data?.error || 'Không thể tạo dự án!');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEditProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !currentWorkspace) return;

    if (formData.startDate && formData.endDate && formData.startDate > formData.endDate) {
      toast.error('Ngày kết thúc phải sau ngày bắt đầu!');
      return;
    }

    if (loading) return;
    
    setLoading(true);
    try {
      await axios.put(
        `http://localhost:8083/api/projects/${selectedProject.id}`,
        {
          companyId: currentWorkspace.id,
          name: formData.name,
          description: formData.description,
          status: formData.status,
          startDate: formData.startDate,
          endDate: formData.endDate,
          color: formData.color,
          progress: selectedProject.progress,
          createdBy: selectedProject.createdBy
        },
        { headers: { 
          Authorization: `Bearer ${localStorage.getItem('token')}`,
          'X-User-Id': user?.id
        } }
      );
      toast.success('Dự án đã được cập nhật!');
      setIsEditDialogOpen(false);
      setSelectedProject(null);
      resetForm();
      await loadProjects();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể cập nhật dự án!');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!selectedProject) return;

    if (loading) return;
    
    setLoading(true);
    try {
      await axios.delete(
        `http://localhost:8083/api/projects/${selectedProject.id}`,
        { headers: { 
          Authorization: `Bearer ${localStorage.getItem('token')}`,
          'X-User-Id': user?.id
        } }
      );
      toast.success('Đã xóa dự án!');
      setIsDeleteDialogOpen(false);
      setSelectedProject(null);
      await loadProjects();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể xóa dự án!');
    } finally {
      setLoading(false);
    }
  };

  const openEditDialog = (project: any) => {
    if (user && project.createdBy !== user.id) {
      toast.error('Chỉ người tạo dự án mới có quyền chỉnh sửa!');
      return;
    }
    setSelectedProject(project);
    setFormData({
      name: project.name,
      description: project.description,
      status: project.status,
      startDate: project.startDate,
      endDate: project.endDate,
      color: project.color,
      teamIds: [],
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (project: any) => {
    if (user && project.createdBy !== user.id) {
      toast.error('Chỉ người tạo dự án mới có quyền xóa!');
      return;
    }
    setSelectedProject(project);
    setIsDeleteDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      status: 'Chưa bắt đầu',
      startDate: '',
      endDate: '',
      color: '#3b82f6',
      teamIds: [],
    });
  };

  const filteredProjects = useMemo(() => {
    return projects.filter(project =>
      project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [projects, searchQuery]);

  const paginatedProjects = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredProjects.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredProjects, currentPage]);

  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-gray-900">Danh sách dự án</h2>
          <p className="text-gray-600 mt-1">Quản lý tất cả các dự án của tổ chức</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Tìm kiếm dự án..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-64"
            />
          </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Tạo dự án mới
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Tạo dự án mới</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="projectName">Tên dự án</Label>
                  <Input
                    id="projectName"
                    placeholder="Nhập tên dự án"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="description">Mô tả</Label>
                  <Textarea
                    id="description"
                    placeholder="Mô tả chi tiết về dự án"
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="startDate">Ngày bắt đầu</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="endDate">Ngày kết thúc</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    min={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    required
                  />
                </div>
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
                  <Label htmlFor="color">Màu dự án</Label>
                  <div className="flex gap-2 items-center">
                    <Input
                      id="color"
                      type="color"
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="w-20 h-10"
                    />
                    <span className="text-sm text-gray-600">{formData.color}</span>
                  </div>
                </div>
                <div className="col-span-2">
                  <Label>Chọn nhóm thực hiện</Label>
                  <div className="border rounded-md p-3 max-h-40 overflow-y-auto space-y-2">
                    {myAdminTeams.length === 0 ? (
                      <p className="text-sm text-gray-500">Bạn chưa là admin của nhóm nào</p>
                    ) : (
                      myAdminTeams.map((team) => (
                        <label key={team.id} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.teamIds.includes(team.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData({ ...formData, teamIds: [...formData.teamIds, team.id] });
                              } else {
                                setFormData({ ...formData, teamIds: formData.teamIds.filter(id => id !== team.id) });
                              }
                            }}
                            className="w-4 h-4"
                          />
                          <span className="text-sm">{team.name}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => { setIsCreateDialogOpen(false); resetForm(); }}>
                  Hủy
                </Button>
                <Button type="submit" disabled={loading}>{loading ? 'Đang tạo...' : 'Tạo dự án'}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {!serviceAvailable && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-yellow-800 mb-1">Dịch vụ dự án không khả dụng</h3>
              <p className="text-yellow-700">Đang tự động thử kết nối lại...</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {paginatedProjects.map((project) => {
          
          return (
            <Card key={project.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: project.color }}
                      />
                      <CardTitle>{project.name}</CardTitle>
                    </div>
                    <p className="text-sm text-gray-600">{project.description}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditDialog(project)}
                      className="h-8 w-8 text-gray-600 hover:text-blue-600"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openDeleteDialog(project)}
                      className="h-8 w-8 text-gray-600 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-3">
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
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">Tiến độ</span>
                    <span className="text-sm">{project.progress || 0}%</span>
                  </div>
                  <Progress value={project.progress || 0} />
                </div>

                <Button
                  onClick={() => navigate(`/mainpage/projects/${project.id}`)}
                  variant="outline"
                  className="w-full"
                >
                  Xem chi tiết
                </Button>

                {project.teamIds && project.teamIds.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                      <Users className="w-4 h-4" />
                      <span>Nhóm tham gia:</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {project.teamIds.map((teamId) => {
                        const team = teams.find(t => t.id === teamId);
                        return team ? (
                          <Badge key={teamId} variant="secondary" className="text-xs">
                            {team.name}
                          </Badge>
                        ) : null;
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span>{project.startDate}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span>{project.endDate}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredProjects.length > itemsPerPage && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          itemsPerPage={itemsPerPage}
          totalItems={filteredProjects.length}
        />
      )}

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa dự án</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditProject} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="edit-projectName">Tên dự án</Label>
                <Input
                  id="edit-projectName"
                  placeholder="Nhập tên dự án"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="edit-description">Mô tả</Label>
                <Textarea
                  id="edit-description"
                  placeholder="Mô tả chi tiết về dự án"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-startDate">Ngày bắt đầu</Label>
                <Input
                  id="edit-startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-endDate">Ngày kết thúc</Label>
                <Input
                  id="edit-endDate"
                  type="date"
                  value={formData.endDate}
                  min={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  required
                />
              </div>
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
                <Label htmlFor="edit-color">Màu dự án</Label>
                <div className="flex gap-2 items-center">
                  <Input
                    id="edit-color"
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-20 h-10"
                  />
                  <span className="text-sm text-gray-600">{formData.color}</span>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => { setIsEditDialogOpen(false); resetForm(); }}>
                Hủy
              </Button>
              <Button type="submit" disabled={loading}>{loading ? 'Đang cập nhật...' : 'Cập nhật'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa dự án "{selectedProject?.name}"? 
              Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteProject} className="bg-red-600 hover:bg-red-700" disabled={loading}>
              {loading ? 'Đang xóa...' : 'Xóa'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}