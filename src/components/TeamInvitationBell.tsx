import { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { Button } from './ui/button';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Badge } from './ui/badge';
import axios from 'axios';
import { toast } from 'sonner';

interface Invitation {
  id: number;
  teamId: number;
  teamName: string;
  inviterId: number;
  inviterName: string;
  status: string;
  createdAt: string;
}

interface TeamInvitationBellProps {
  userId: number;
}

export function TeamInvitationBell({ userId }: TeamInvitationBellProps) {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(false);

  const loadInvitations = async () => {
    try {
      const response = await axios.get(
        `http://localhost:8082/api/teams/invitations/${userId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setInvitations(response.data);
    } catch (error) {
      console.error('Failed to load invitations:', error);
    }
  };

  useEffect(() => {
    loadInvitations();
    const interval = setInterval(loadInvitations, 30000);
    return () => clearInterval(interval);
  }, [userId]);

  const handleAccept = async (invitationId: number) => {
    setLoading(true);
    try {
      await axios.post(
        `http://localhost:8082/api/teams/invitations/${invitationId}/accept`,
        { userId },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      toast.success('Đã chấp nhận lời mời!');
      loadInvitations();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể chấp nhận lời mời!');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (invitationId: number) => {
    setLoading(true);
    try {
      await axios.post(
        `http://localhost:8082/api/teams/invitations/${invitationId}/reject`,
        { userId },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      toast.success('Đã từ chối lời mời!');
      loadInvitations();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể từ chối lời mời!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5" />
          {invitations.length > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs">
              {invitations.length}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="space-y-2">
          <h4 className="font-medium">Lời mời tham gia nhóm</h4>
          {invitations.length === 0 ? (
            <p className="text-sm text-gray-500">Không có lời mời mới</p>
          ) : (
            invitations.map((inv) => (
              <div key={inv.id} className="border rounded-lg p-3 space-y-2">
                <p className="text-sm font-medium">{inv.teamName}</p>
                <p className="text-xs text-gray-500">Người mời: {inv.inviterName}</p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleAccept(inv.id)}
                    disabled={loading}
                  >
                    Chấp nhận
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleReject(inv.id)}
                    disabled={loading}
                  >
                    Từ chối
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
