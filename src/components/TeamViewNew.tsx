import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Users as UsersIcon, Plus, UserPlus, Trash2, Building2, Check } from 'lucide-react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useAuth } from '../contexts/AuthContext';
import { teamService } from '../services/teamService';
import { toast } from 'sonner';

interface Team {
  id: number;
  name: string;
  description: string;
  companyId: number;
  createdAt: string;
  members: TeamMember[];
}

interface TeamMember {
  id: number;
  userId: number;
  teamId: number;
  role: string;
  joinedAt: string;
  user: {
    id: number;
    email: string;
    fullName: string;
  };
}

export function TeamViewNew() {
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamDescription, setTeamDescription] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentWorkspace) {
      loadTeams();
    }
  }, [currentWorkspace]);

  const loadTeams = async () => {
    try {
      const data = await teamService.getTeams();
      const workspaceTeams = data.filter((t: Team) => t.companyId === currentWorkspace?.id);
      setTeams(workspaceTeams);
      if (workspaceTeams.length > 0 && !selectedTeam) {
        setSelectedTeam(workspaceTeams[0]);
      }
    } catch (error) {
      console.error('Failed to load teams:', error);
    }
  };

  const handleCreateTeam = async () => {
    if (!teamName.trim() || !currentWorkspace) {
      toast.error('Vui lòng nhập tên nhóm!');
      return;
    }

    setLoading(true);
    try {
      await teamService.createTeam({
        name: teamName,
        description: teamDescription,
        companyId: currentWorkspace.id
      });
      toast.success('Tạo nhóm thành công!');
      setShowCreateTeam(false);
      setTeamName('');
      setTeamDescription('');
      await loadTeams();
    } catch (error) {
      toast.error('Không thể tạo nhóm!');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async () => {
    if (!selectedTeam || !memberEmail.trim() || !memberRole.trim()) {
      toast.error('Vui lòng điền đầy đủ thông tin!');
      return;
    }

    setLoading(true);
    try {
      // Tìm userId từ email (cần API endpoint)
      // Tạm thời dùng user hiện tại
      await teamService.addMember(selectedTeam.id, user!.id, memberRole);
      toast.success('Thêm thành viên thành công!');
      setShowAddMember(false);
      setMemberEmail('');
      setMemberRole('');
      await loadTeams();
    } catch (error) {
      toast.error('Không thể thêm thành viên!');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (teamId: number, userId: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa thành viên này?')) return;

    try {
      await teamService.removeMember(teamId, userId);
      toast.success('Đã xóa thành viên!');
      await loadTeams();
    } catch (error) {
      toast.error('Không thể xóa thành viên!');
    }
  };

  const handleDeleteTeam = async (teamId: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa nhóm này?')) return;

    try {
      await teamService.deleteTeam(teamId);
      toast.success('Đã xóa nhóm!');
      if (selectedTeam?.id === teamId) {
        setSelectedTeam(null);
      }
      await loadTeams();
    } catch (error) {
      toast.error('Không thể xóa nhóm!');
    }
  };

  if (!currentWorkspace) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="text-center">
          <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600">Vui lòng chọn workspace</p>
        </div>
      </div>
    );
  }

  if (teams.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-200px)] space-y-6">
        <div className="text-center">
          <UsersIcon className="w-24 h-24 text-gray-300 mx-auto mb-4" />
          <h3 className="text-gray-900 mb-2">Chưa có nhóm nào</h3>
          <p className="text-gray-600 mb-6">Tạo nhóm đầu tiên để bắt đầu cộng tác</p>
        </div>
        <Dialog open={showCreateTeam} onOpenChange={setShowCreateTeam}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Tạo nhóm mới
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Tạo nhóm mới</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="team-name">Tên nhóm</Label>
                <Input
                  id="team-name"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Nhập tên nhóm..."
                />
              </div>
              <div>
                <Label htmlFor="team-description">Mô tả</Label>
                <Textarea
                  id="team-description"
                  value={teamDescription}
                  onChange={(e) => setTeamDescription(e.target.value)}
                  placeholder="Mô tả về nhóm..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setShowCreateTeam(false)}>
                  Hủy
                </Button>
                <Button onClick={handleCreateTeam} disabled={loading}>
                  {loading ? 'Đang tạo...' : 'Tạo nhóm'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-gray-900">Quản lý nhóm</h2>
          <p className="text-gray-600 mt-1">
            {teams.length} nhóm • {teams.reduce((sum, t) => sum + (t.members?.length || 0), 0)} thành viên
          </p>
        </div>
        <Dialog open={showCreateTeam} onOpenChange={setShowCreateTeam}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Tạo nhóm
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Tạo nhóm mới</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="team-name">Tên nhóm</Label>
                <Input
                  id="team-name"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Nhập tên nhóm..."
                />
              </div>
              <div>
                <Label htmlFor="team-description">Mô tả</Label>
                <Textarea
                  id="team-description"
                  value={teamDescription}
                  onChange={(e) => setTeamDescription(e.target.value)}
                  placeholder="Mô tả về nhóm..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setShowCreateTeam(false)}>
                  Hủy
                </Button>
                <Button onClick={handleCreateTeam} disabled={loading}>
                  {loading ? 'Đang tạo...' : 'Tạo nhóm'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {teams.map((team) => (
          <Card
            key={team.id}
            className={`cursor-pointer transition-all hover:shadow-lg ${
              selectedTeam?.id === team.id ? 'ring-2 ring-blue-500 shadow-lg' : ''
            }`}
            onClick={() => setSelectedTeam(team)}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3 flex-1">
                  <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
                    <UsersIcon className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-base">{team.name}</CardTitle>
                    <p className="text-sm text-gray-600 mt-1">{team.description}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteTeam(team.id);
                  }}
                >
                  <Trash2 className="w-4 h-4 text-red-600" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Thành viên</span>
                <span className="font-medium">{team.members?.length || 0}</span>
              </div>
              <div className="flex items-center -space-x-2 mt-3">
                {(team.members || []).slice(0, 4).map((member) => (
                  <Avatar key={member.id} className="w-8 h-8 border-2 border-white">
                    <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-xs">
                      {member.user.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                ))}
                {(team.members?.length || 0) > 4 && (
                  <div className="w-8 h-8 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center text-xs">
                    +{(team.members?.length || 0) - 4}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedTeam && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
                  <UsersIcon className="w-6 h-6" />
                </div>
                <div>
                  <CardTitle>{selectedTeam.name}</CardTitle>
                  <p className="text-sm text-gray-600 mt-1">{selectedTeam.description}</p>
                </div>
              </div>
              <Dialog open={showAddMember} onOpenChange={setShowAddMember}>
                <DialogTrigger asChild>
                  <Button className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4" />
                    Thêm thành viên
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Thêm thành viên vào {selectedTeam.name}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="member-email">Email thành viên</Label>
                      <Input
                        id="member-email"
                        type="email"
                        value={memberEmail}
                        onChange={(e) => setMemberEmail(e.target.value)}
                        placeholder="nguyenvana@company.com"
                      />
                    </div>
                    <div>
                      <Label htmlFor="member-role">Vai trò</Label>
                      <Input
                        id="member-role"
                        value={memberRole}
                        onChange={(e) => setMemberRole(e.target.value)}
                        placeholder="Developer, Designer, Manager..."
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                      <Button variant="outline" onClick={() => setShowAddMember(false)}>
                        Hủy
                      </Button>
                      <Button onClick={handleAddMember} disabled={loading}>
                        {loading ? 'Đang thêm...' : 'Thêm thành viên'}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <h3 className="text-sm font-medium">Thành viên ({selectedTeam.members?.length || 0})</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(selectedTeam.members || []).map((member) => (
                  <Card key={member.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <Avatar className="w-12 h-12">
                            <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
                              {member.user.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <h4 className="font-medium">{member.user.fullName}</h4>
                            <p className="text-sm text-gray-600">{member.role}</p>
                            <p className="text-xs text-gray-500 mt-1">{member.user.email}</p>
                            <Badge variant="secondary" className="mt-2 text-xs">
                              {member.id === selectedTeam.members?.[0]?.id ? 'Admin' : 'Member'}
                            </Badge>
                          </div>
                        </div>
                        {member.userId !== user?.id && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveMember(selectedTeam.id, member.userId)}
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
