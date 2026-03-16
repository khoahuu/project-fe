import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Avatar } from './ui/avatar';
import { MessageSquare, Send, Edit2, Trash2, X, Check } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

interface Comment {
  id: number;
  projectId: number;
  userId: number;
  content: string;
  createdAt: string;
}

interface ProjectCommentsProps {
  projectId: number;
  currentUserId: number;
}

export function ProjectComments({ projectId, currentUserId }: ProjectCommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<{[key: number]: any}>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    loadComments();
  }, [projectId]);

  const loadComments = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`http://localhost:8083/api/projects/${projectId}/comments`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setComments(res.data);
      
      // Load user info for each comment
      const userIds = [...new Set(res.data.map((c: Comment) => c.userId))];
      const usersData: {[key: number]: any} = {};
      for (const userId of userIds) {
        try {
          const userRes = await axios.get(`http://localhost:8081/api/users/${userId}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          usersData[userId] = userRes.data;
        } catch (error) {
          console.error(`Failed to load user ${userId}:`, error);
        }
      }
      setUsers(usersData);
    } catch (error) {
      console.error('Failed to load comments:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `http://localhost:8083/api/projects/${projectId}/comments`,
        { userId: currentUserId, content: newComment },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNewComment('');
      toast.success('Đã thêm bình luận');
      await loadComments();
    } catch (error) {
      toast.error('Không thể thêm bình luận');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (comment: Comment) => {
    setEditingId(comment.id);
    setEditContent(comment.content);
  };

  const handleUpdate = async (commentId: number) => {
    if (!editContent.trim()) return;
    
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `http://localhost:8083/api/projects/${projectId}/comments/${commentId}`,
        { userId: currentUserId, content: editContent },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEditingId(null);
      toast.success('Đã cập nhật bình luận');
      await loadComments();
    } catch (error) {
      toast.error('Không thể cập nhật bình luận');
    }
  };

  const handleDelete = async (commentId: number) => {
    if (!confirm('Bạn có chắc muốn xóa bình luận này?')) return;
    
    try {
      const token = localStorage.getItem('token');
      await axios.delete(
        `http://localhost:8083/api/projects/${projectId}/comments/${commentId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Đã xóa bình luận');
      await loadComments();
    } catch (error) {
      toast.error('Không thể xóa bình luận');
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5" />
          Bình luận ({comments.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Comment Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <Textarea
            placeholder="Viết bình luận..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            rows={3}
          />
          <Button type="submit" disabled={loading || !newComment.trim()}>
            <Send className="w-4 h-4 mr-2" />
            Gửi
          </Button>
        </form>

        {/* Comments List */}
        <div className="space-y-4">
          {comments.length === 0 ? (
            <p className="text-center text-gray-500 py-4">Chưa có bình luận nào</p>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="flex gap-3 p-3 bg-gray-50 rounded-lg">
                <Avatar className="h-10 w-10 bg-gradient-to-br from-blue-500 to-purple-600">
                  <div className="flex items-center justify-center h-full w-full text-white font-semibold">
                    {users[comment.userId]?.fullName?.charAt(0).toUpperCase() || 'U'}
                  </div>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">
                        {users[comment.userId]?.fullName || 'Unknown'}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatDate(comment.createdAt)}
                      </span>
                    </div>
                    {comment.userId === currentUserId && (
                      <div className="flex gap-1">
                        {editingId === comment.id ? (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleUpdate(comment.id)}
                              className="h-6 w-6 p-0"
                            >
                              <Check className="w-3 h-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingId(null)}
                              className="h-6 w-6 p-0"
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(comment)}
                              className="h-6 w-6 p-0"
                            >
                              <Edit2 className="w-3 h-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(comment.id)}
                              className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  {editingId === comment.id ? (
                    <Textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={2}
                      className="text-sm"
                    />
                  ) : (
                    <p className="text-sm text-gray-700">{comment.content}</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
