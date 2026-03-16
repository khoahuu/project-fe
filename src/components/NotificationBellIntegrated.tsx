import { useState, useEffect } from 'react';
import { Bell, Users, Check, X } from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback } from './ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/dropdown-menu';
import { useNotifications } from '../hooks/useNotifications';
import axios from 'axios';
import { toast } from 'sonner';

interface NotificationBellIntegratedProps {
  userId: number;
}

export function NotificationBellIntegrated({ userId }: NotificationBellIntegratedProps) {
  const { notifications, unreadCount, loading, markAsRead, deleteNotification } = useNotifications(userId);
  const [teamInvitations, setTeamInvitations] = useState<any[]>([]);

  const loadInvitations = async () => {
    try {
      const response = await axios.get(
        `http://localhost:8082/api/teams/invitations/${userId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setTeamInvitations(response.data);
    } catch (error) {
      console.error('Failed to load invitations:', error);
      setTeamInvitations([]);
    }
  };

  const handleAcceptInvitation = async (invitationId: number) => {
    try {
      await axios.post(
        `http://localhost:8082/api/teams/invitations/${invitationId}/accept`,
        { userId },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      toast.success('Đã chấp nhận lời mời!');
      await loadInvitations();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể chấp nhận lời mời!');
    }
  };

  const handleRejectInvitation = async (invitationId: number) => {
    try {
      await axios.post(
        `http://localhost:8082/api/teams/invitations/${invitationId}/reject`,
        { userId },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      toast.success('Đã từ chối lời mời!');
      await loadInvitations();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể từ chối lời mời!');
    }
  };

  const totalCount = unreadCount + teamInvitations.length;

  useEffect(() => {
    if (userId) {
      loadInvitations();
      const interval = setInterval(loadInvitations, 30000);
      return () => clearInterval(interval);
    }
  }, [userId]);

  console.log('Team Invitations:', teamInvitations);
  console.log('Notifications:', notifications);
  console.log('Total Count:', totalCount);

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 60) return `${minutes} phút trước`;
    if (hours < 24) return `${hours} giờ trước`;
    return `${days} ngày trước`;
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5" />
          {totalCount > 0 && (
            <Badge className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center p-0 text-xs">
              {totalCount > 99 ? '99+' : totalCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-96 p-0">
        <div className="px-3 py-2 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
          <h3 className="text-sm font-semibold">Thông báo</h3>
          {notifications.length > 0 && unreadCount > 0 && (
            <button
              onClick={() => {
                notifications.filter(n => !n.read).forEach(n => markAsRead(n.id));
              }}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              Đánh dấu tất cả đã đọc
            </button>
          )}
        </div>
        <div className="max-h-[400px] overflow-y-auto overflow-x-hidden">
          {teamInvitations && teamInvitations.length > 0 && teamInvitations.map((invitation) => {
            const senderInitials = (invitation.inviterName || 'U')
              .split(' ')
              .map((n: string) => n[0])
              .join('')
              .toUpperCase()
              .slice(0, 2);
            
            return (
              <div key={`inv-${invitation.id}`} className="p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors">
                <div className="flex items-start gap-3">
                  <Avatar className="w-10 h-10 flex-shrink-0">
                    <AvatarFallback className="bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-600 text-white">
                      {senderInitials}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2 mb-2">
                      <div className="flex-1">
                        <p className="text-sm leading-relaxed">
                          <span className="font-semibold text-gray-900">{invitation.inviterName || 'Unknown'}</span>
                          {' '}đã mời bạn tham gia nhóm{' '}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="w-6 h-6 rounded flex items-center justify-center bg-indigo-600">
                            <Users className="w-3 h-3 text-white" />
                          </div>
                          <span className="font-semibold text-gray-900">{invitation.teamName}</span>
                        </div>
                      </div>
                    </div>
                    
                    <p className="text-xs text-gray-500 mb-3">
                      {new Date(invitation.createdAt).toLocaleDateString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                    
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="h-8 px-3 text-xs bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-700 hover:via-purple-700 hover:to-pink-700"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAcceptInvitation(invitation.id);
                        }}
                      >
                        <Check className="w-3 h-3 mr-1" />
                        Chấp nhận
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 px-3 text-xs border-gray-300 text-gray-700 hover:bg-gray-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRejectInvitation(invitation.id);
                        }}
                      >
                        <X className="w-3 h-3 mr-1" />
                        Từ chối
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {notifications.length > 0 && notifications.map((notification) => (
              <div
                key={`notif-${notification.id}`}
                className={`p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors ${
                  !notification.read ? 'bg-blue-50' : ''
                }`}
                onClick={() => !notification.read && markAsRead(notification.id)}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h4 className={`text-sm font-medium ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                      {notification.title}
                    </h4>
                    <p className="text-sm text-gray-600 mt-1">{notification.content}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <p className="text-xs text-gray-400">
                        {formatTime(notification.createdAt)}
                      </p>
                      {notification.status === 'SENT' && !notification.read && (
                        <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded">Mới</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center ml-2">
                    {!notification.read && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotification(notification.id);
                      }}
                      className="ml-2 text-gray-400 hover:text-red-500"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          fillRule="evenodd"
                          d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          {!loading && notifications.length === 0 && teamInvitations.length === 0 && (
            <div className="p-8 text-center">
              <Bell className="w-12 h-12 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-600">Không có thông báo nào</p>
            </div>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
