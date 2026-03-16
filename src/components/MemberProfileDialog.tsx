import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Mail, Phone, Briefcase, Award, Edit2, Save, X } from 'lucide-react';
import type { TeamMember } from './DataContext';
import axios from 'axios';
import { toast } from 'sonner';

interface MemberProfileDialogProps {
  member: TeamMember | null;
  isOpen: boolean;
  onClose: () => void;
  currentUserId?: number;
  onUpdate?: () => void;
}

export function MemberProfileDialog({ member, isOpen, onClose, currentUserId, onUpdate }: MemberProfileDialogProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedRole, setEditedRole] = useState('');
  const [editedPhone, setEditedPhone] = useState('');
  const [editedSkills, setEditedSkills] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (member) {
      setEditedRole(member.role || '');
      setEditedPhone(member.phone || '');
      setEditedSkills(member.skills?.join(', ') || '');
    }
  }, [member]);

  if (!member) return null;

  const isOwnProfile = currentUserId === member.userId;

  const handleSave = async () => {
    if (!editedRole.trim()) {
      toast.error('Vai trò không được để trống!');
      return;
    }

    setLoading(true);
    try {
      await axios.put(
        `http://localhost:8082/api/teams/${member.teamId}/members/${member.userId}`,
        {
          teamId: member.teamId,
          userId: member.userId,
          role: editedRole,
          phone: editedPhone || null,
          skills: editedSkills || null
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      toast.success('Cập nhật hồ sơ thành công!');
      setIsEditing(false);
      if (onUpdate) onUpdate();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể cập nhật hồ sơ!');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setEditedRole(member.role || '');
    setEditedPhone(member.phone || '');
    setEditedSkills(member.skills?.join(', ') || '');
    setIsEditing(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Hồ sơ thành viên</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Header Section */}
          <div className="flex items-start gap-6">
            <Avatar className="w-24 h-24 text-2xl">
              <AvatarFallback
                className="text-white"
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                }}
              >
                {member.avatar}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-gray-900 mb-1">{member.name}</h3>
                  {!isEditing ? (
                    <p className="text-gray-600 mb-3">{member.role}</p>
                  ) : (
                    <div className="mb-3">
                      <Input
                        value={editedRole}
                        onChange={(e) => setEditedRole(e.target.value)}
                        placeholder="Vai trò"
                        className="max-w-xs"
                      />
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2 mb-4">
                    <Badge 
                      variant="secondary"
                      className={
                        member.status === 'online' 
                          ? 'bg-green-100 text-green-700' 
                          : member.status === 'away'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-gray-100 text-gray-700'
                      }
                    >
                      {member.status === 'online' ? 'Trực tuyến' : member.status === 'away' ? 'Vắng mặt' : 'Ngoại tuyến'}
                    </Badge>
                  </div>
                </div>
                {isOwnProfile && (
                  <div className="flex gap-2">
                    {!isEditing ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setIsEditing(true)}
                      >
                        <Edit2 className="w-4 h-4 mr-2" />
                        Chỉnh sửa
                      </Button>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleCancel}
                          disabled={loading}
                        >
                          <X className="w-4 h-4 mr-2" />
                          Hủy
                        </Button>
                        <Button
                          size="sm"
                          onClick={handleSave}
                          disabled={loading}
                        >
                          <Save className="w-4 h-4 mr-2" />
                          {loading ? 'Đang lưu...' : 'Lưu'}
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <Card>
            <CardContent className="p-4 space-y-3">
              <h4 className="text-sm mb-3">Thông tin liên hệ</h4>
              
              <div className="flex items-center gap-3 text-sm">
                <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                  <Mail className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="text-gray-500 text-xs">Email</p>
                  <p className="text-gray-900">{member.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-sm">
                <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
                  <Phone className="w-5 h-5 text-green-600" />
                </div>
                <div className="flex-1">
                  <p className="text-gray-500 text-xs">Điện thoại</p>
                  {!isEditing ? (
                    <p className="text-gray-900">{member.phone || 'Chưa cập nhật'}</p>
                  ) : (
                    <Input
                      value={editedPhone}
                      onChange={(e) => setEditedPhone(e.target.value)}
                      placeholder="Số điện thoại"
                      className="mt-1"
                    />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Skills Section */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Award className="w-4 h-4 text-purple-600" />
                <h4 className="text-sm">Kỹ năng</h4>
              </div>
              {!isEditing ? (
                <div className="flex flex-wrap gap-2">
                  {member.skills && member.skills.length > 0 ? (
                    member.skills.map((skill, index) => (
                      <Badge 
                        key={index} 
                        variant="secondary"
                        className="bg-purple-50 text-purple-700"
                      >
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">Chưa cập nhật kỹ năng</p>
                  )}
                </div>
              ) : (
                <div>
                  <Input
                    value={editedSkills}
                    onChange={(e) => setEditedSkills(e.target.value)}
                    placeholder="React, TypeScript, Node.js (phân cách bằng dấu phẩy)"
                  />
                  <p className="text-xs text-gray-500 mt-1">Phân cách các kỹ năng bằng dấu phẩy</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Additional Info */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Briefcase className="w-4 h-4 text-orange-600" />
                <h4 className="text-sm">Thông tin bổ sung</h4>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Vai trò:</span>
                  <span className="text-gray-900">{member.role}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Trạng thái:</span>
                  <Badge 
                    variant="secondary"
                    className={
                      member.status === 'online' 
                        ? 'bg-green-100 text-green-700' 
                        : member.status === 'away'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-gray-100 text-gray-700'
                    }
                  >
                    {member.status === 'online' ? 'Trực tuyến' : member.status === 'away' ? 'Vắng mặt' : 'Ngoại tuyến'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
