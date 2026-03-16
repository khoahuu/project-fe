import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, Calendar, Users, CheckSquare, ChevronDown, Plus, Building2, Check, Edit, Trash2, LogOut } from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';
import { ChatBot } from './ChatBot';
import { MyTasksSidebar } from './MyTasksSidebar';
import { useAuth } from '../contexts/AuthContext';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarInset,
  SidebarHeader,
} from './ui/sidebar';
import { Separator } from './ui/separator';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { toast } from 'sonner';

interface AppLayoutProps {
  children: React.ReactNode;
  title: string;
  icon: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children, title, icon }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { currentWorkspace, workspaces, switchWorkspace, createWorkspace, updateWorkspace, deleteWorkspace, loadWorkspaces, leaveWorkspace } = useWorkspace();
  const [showCreateWorkspace, setShowCreateWorkspace] = React.useState(false);
  const [showEditWorkspace, setShowEditWorkspace] = React.useState(false);
  const [editingWorkspace, setEditingWorkspace] = React.useState<any>(null);
  const [workspaceName, setWorkspaceName] = React.useState('');
  const [workspaceDesc, setWorkspaceDesc] = React.useState('');

  React.useEffect(() => {
    loadWorkspaces();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/startingpage');
  };

  const handleCreateWorkspace = async () => {
    if (!workspaceName.trim()) {
      toast.error('Vui lòng nhập tên workspace!');
      return;
    }
    try {
      await createWorkspace({ name: workspaceName, description: workspaceDesc });
      toast.success('Tạo workspace thành công!');
      setShowCreateWorkspace(false);
      setWorkspaceName('');
      setWorkspaceDesc('');
    } catch (error) {
      toast.error('Không thể tạo workspace!');
    }
  };

  const handleEditWorkspace = (workspace: any) => {
    setEditingWorkspace(workspace);
    setWorkspaceName(workspace.name);
    setWorkspaceDesc(workspace.address || '');
    setShowEditWorkspace(true);
  };

  const handleUpdateWorkspace = async () => {
    if (!workspaceName.trim()) {
      toast.error('Vui lòng nhập tên workspace!');
      return;
    }
    try {
      await updateWorkspace(editingWorkspace.id, { name: workspaceName, description: workspaceDesc });
      toast.success('Cập nhật workspace thành công!');
      setShowEditWorkspace(false);
      setEditingWorkspace(null);
      setWorkspaceName('');
      setWorkspaceDesc('');
    } catch (error) {
      toast.error('Không thể cập nhật workspace!');
    }
  };

  const handleDeleteWorkspace = async (workspaceId: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa workspace này? Tất cả nhóm trong workspace sẽ bị xóa!')) {
      return;
    }
    try {
      await deleteWorkspace(workspaceId);
      toast.success('Xóa workspace thành công!');
    } catch (error) {
      toast.error('Không thể xóa workspace!');
    }
  };

  if (!user) {
    navigate('/startingpage');
    return null;
  }

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="min-h-screen bg-gradient-to-br from-blue-100 via-purple-100 to-pink-100 flex flex-col w-full">
        <Header
          user={user}
          onNavigateToSettings={() => navigate('/mainpage/settings')}
          onLogout={handleLogout}
          showSidebarTrigger={false}
        />

        <div className="flex flex-1">
          <Sidebar collapsible="none">
            <SidebarHeader>
              <div className="flex items-center justify-between px-2 py-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 px-2 py-2 hover:bg-purple-100 rounded-lg transition-colors flex-1">
                      <div className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-600 shadow-lg">
                        <Building2 className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex flex-col items-start flex-1">
                        <span className="text-sm font-semibold truncate max-w-[120px]">
                          {currentWorkspace?.name || 'Workspace'}
                        </span>
                        <span className="text-xs text-muted-foreground">Chuyển đổi</span>
                      </div>
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-64">
                    <div className="px-2 py-1.5">
                      <p className="text-xs text-gray-500">Workspaces</p>
                    </div>
                    <DropdownMenuSeparator />
                    {workspaces.map((workspace) => {
                      const isOwner = !!user && (
                        workspace.userId === user.id ||
                        workspace.ownerId === user.id ||
                        workspace.createdBy === user.id ||
                        (workspace as any).created_by === user.id
                      );

                      return (
                        <div key={workspace.id} className="group relative">
                          <DropdownMenuItem
                            onClick={() => switchWorkspace(workspace.id)}
                            className="flex items-center gap-2 pr-16"
                          >
                            <Building2 className="w-4 h-4" />
                            <span className="flex-1 truncate">{workspace.name}</span>
                            {currentWorkspace?.id === workspace.id && <Check className="w-4 h-4" />}
                          </DropdownMenuItem>
                          {isOwner ? (
                            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditWorkspace(workspace);
                                }}
                                className="p-1 hover:bg-gray-200 rounded"
                              >
                                <Edit className="w-3 h-3" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteWorkspace(workspace.id);
                                }}
                                className="p-1 hover:bg-red-100 rounded text-red-600"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  const ok = confirm('Bạn có chắc chắn muốn rời workspace này? Khi rời, bạn sẽ rời tất cả nhóm và dự án trong workspace này.');
                                  if (!ok) return;
                                  try {
                                    await leaveWorkspace(workspace.id);
                                    toast.success('Bạn đã rời workspace');
                                  } catch (err) {
                                    toast.error('Không thể rời workspace');
                                  }
                                }}
                                aria-label={`Rời workspace ${workspace.name}`}
                                title={`Rời workspace ${workspace.name}`}
                                className="p-1 hover:bg-gray-200 rounded text-amber-600"
                              >
                                <LogOut className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setShowCreateWorkspace(true)} className="text-indigo-600">
                      <Plus className="w-4 h-4 mr-2" />
                      Tạo Workspace
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </SidebarHeader>
            <Separator />
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupContent>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton onClick={() => navigate('/mainpage')}>
                        <LayoutDashboard className="w-4 h-4" />
                        <span>Tổng quan</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton onClick={() => navigate('/mainpage/projects')}>
                        <FolderKanban className="w-4 h-4" />
                        <span>Dự án</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton onClick={() => navigate('/mainpage/tasks')}>
                        <CheckSquare className="w-4 h-4" />
                        <span>Công việc</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton onClick={() => navigate('/mainpage/calendar')}>
                        <Calendar className="w-4 h-4" />
                        <span>Lịch trình</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton onClick={() => navigate('/mainpage/team')}>
                        <Users className="w-4 h-4" />
                        <span>Nhóm</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
              
              <Separator className="my-2" />
              
              <MyTasksSidebar currentUser={user} />
            </SidebarContent>
          </Sidebar>

          <SidebarInset className="flex flex-col">
            <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4">
              <Separator orientation="vertical" className="h-6" />
              <div className="flex items-center gap-2">
                {icon}
                <span>{title}</span>
              </div>
            </header>

            <div className="flex-1 overflow-auto min-h-[600px]">
              {children}
            </div>
          </SidebarInset>
        </div>

        <Footer />
        <ChatBot />
      </div>

      {/* Create Workspace Dialog */}
      <Dialog open={showCreateWorkspace} onOpenChange={setShowCreateWorkspace}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tạo Workspace mới</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="workspace-name">Tên Workspace</Label>
              <Input
                id="workspace-name"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                placeholder="Công ty ABC"
              />
            </div>
            <div>
              <Label htmlFor="workspace-desc">Mô tả (tùy chọn)</Label>
              <Input
                id="workspace-desc"
                value={workspaceDesc}
                onChange={(e) => setWorkspaceDesc(e.target.value)}
                placeholder="Mô tả về workspace"
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setShowCreateWorkspace(false)}>
                Hủy
              </Button>
              <Button onClick={handleCreateWorkspace}>
                Tạo Workspace
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Workspace Dialog */}
      <Dialog open={showEditWorkspace} onOpenChange={setShowEditWorkspace}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chỉnh sửa Workspace</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-workspace-name">Tên Workspace</Label>
              <Input
                id="edit-workspace-name"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                placeholder="Công ty ABC"
              />
            </div>
            <div>
              <Label htmlFor="edit-workspace-desc">Mô tả (tùy chọn)</Label>
              <Input
                id="edit-workspace-desc"
                value={workspaceDesc}
                onChange={(e) => setWorkspaceDesc(e.target.value)}
                placeholder="Mô tả về workspace"
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setShowEditWorkspace(false)}>
                Hủy
              </Button>
              <Button onClick={handleUpdateWorkspace}>
                Cập nhật
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
};
