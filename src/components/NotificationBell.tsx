import { useState, useEffect, useRef } from 'react';
import { Bell } from 'lucide-react';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import axios from 'axios';

interface TeamInvitation {
  id: number;
  teamId: number;
  teamName: string;
  inviterId: number;
  inviterName: string;
  inviteeId: number;
  status: string;
  createdAt: string;
}

interface NotificationBellProps {
  userId: number;
}

export function NotificationBell({ userId }: NotificationBellProps) {
  console.log('NotificationBell userId:', userId);
  const [isOpen, setIsOpen] = useState(false);
  const [invitations, setInvitations] = useState<TeamInvitation[]>([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchInvitations();
    const interval = setInterval(fetchInvitations, 30000);
    return () => clearInterval(interval);
  }, [userId]);

  useEffect(() => {
    if (isOpen) {
      fetchInvitations();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const fetchInvitations = async () => {
    if (!userId || userId === 0) {
      setInvitations([]);
      return;
    }
    setLoading(true);
    try {
      const response = await axios.get(
        `http://localhost:8082/api/teams/invitations/${userId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      console.log('Invitations response:', response.data);
      setInvitations(response.data);
    } catch (error) {
      console.error('Error fetching invitations:', error);
      setInvitations([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (invitationId: number) => {
    try {
      await axios.post(
        `http://localhost:8082/api/teams/invitations/${invitationId}/accept`,
        { userId },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      fetchInvitations();
    } catch (error) {
      console.error('Error accepting invitation:', error);
    }
  };

  const handleReject = async (invitationId: number) => {
    try {
      await axios.post(
        `http://localhost:8082/api/teams/invitations/${invitationId}/reject`,
        { userId },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      fetchInvitations();
    } catch (error) {
      console.error('Error rejecting invitation:', error);
    }
  };

  return (
    <div className="fixed bottom-24 right-6 z-50" ref={dropdownRef}>
      <Button
        onClick={() => setIsOpen(!isOpen)}
        className="h-14 w-14 rounded-full shadow-lg bg-gradient-to-br from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 p-0 relative"
      >
        <Bell className="h-6 w-6 text-white" />
        {invitations.length > 0 && (
          <span className="absolute -top-1 -right-1 h-6 w-6 bg-red-600 rounded-full text-xs text-white flex items-center justify-center font-bold border-2 border-white">
            {invitations.length}
          </span>
        )}
      </Button>

      {isOpen && (
        <div className="absolute bottom-16 right-0 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-semibold">Lời mời tham gia nhóm</h3>
          </div>

          <ScrollArea className="max-h-96">
            {loading ? (
              <div className="p-4 text-center text-gray-500">Đang tải...</div>
            ) : invitations.length === 0 ? (
              <div className="p-4 text-center text-gray-500">Không có lời mời nào</div>
            ) : (
              <div className="divide-y">
                {invitations.map((invitation) => (
                  <div key={invitation.id} className="p-4">
                    <p className="text-sm mb-2">
                      Bạn được mời tham gia nhóm <span className="font-semibold">{invitation.teamName}</span>
                    </p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleAccept(invitation.id)}
                        className="flex-1 bg-green-500 hover:bg-green-600"
                      >
                        Chấp nhận
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReject(invitation.id)}
                        className="flex-1"
                      >
                        Từ chối
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      )}
    </div>
  );
}
