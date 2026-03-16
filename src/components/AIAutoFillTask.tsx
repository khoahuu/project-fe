import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Loader2, Sparkles, Wand2, Upload, X, Image as ImageIcon, User, Pencil } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

interface AIAutoFillTaskProps {
  isOpen: boolean;
  onClose: () => void;
  projects: any[];
  projectMembers: {[key: number]: any[]};
  currentUser: any;
  onTaskCreated: () => void;
  onSwitchToForm?: (result: AutoFillResponse) => void;
}

interface SubtaskSuggestion {
  title: string;
  description: string;
  estimatedDays: number;
}

interface AutoFillResponse {
  title: string;
  description: string;
  priority: string;
  suggestedDeadline: string;
  suggestedAssigneeId: number;
  suggestedAssigneeName: string;
  subtasks: SubtaskSuggestion[];
}

export function AIAutoFillTask({ isOpen, onClose, projects, projectMembers, currentUser, onTaskCreated, onSwitchToForm }: AIAutoFillTaskProps) {
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AutoFillResponse | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [uploadedFileId, setUploadedFileId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Kiểm tra loại file
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Chỉ hỗ trợ file ảnh: JPG, PNG, GIF');
      return;
    }

    // Kiểm tra kích thước (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File không được vượt quá 10MB');
      return;
    }

    setUploadedFile(file);
    
    // Tạo preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setFilePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Upload file lên AI service
    const uploadToast = toast.loading('Đang upload hình ảnh...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const userId = JSON.parse(localStorage.getItem('user') || '{}').id;
      formData.append('userId', userId);

      console.log('[Upload] Đang upload file:', file.name);
      const response = await axios.post(
        'http://localhost:8088/api/ai/upload-file',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      console.log('[Upload] Kết quả:', response.data);
      setUploadedFileId(response.data.file.id);
      toast.success('Đã upload hình ảnh thành công! Bạn có thể nhấn "Tạo công việc" ngay.', { id: uploadToast });
    } catch (error: any) {
      console.error('[Upload] Lỗi:', error);
      toast.error('Không thể upload hình ảnh: ' + (error.response?.data?.error || error.message), { id: uploadToast });
      setUploadedFile(null);
      setFilePreview(null);
    }
  };

  const handleRemoveFile = () => {
    setUploadedFile(null);
    setFilePreview(null);
    setUploadedFileId(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAutoFill = async () => {
    if (!title.trim() && !uploadedFileId) {
      toast.error('Vui lòng nhập tiêu đề hoặc chọn hình ảnh!');
      return;
    }

    setLoading(true);
    try {
      const userId = JSON.parse(localStorage.getItem('user') || '{}').id;
      
      // Nếu có hình ảnh nhưng không có tiêu đề, dùng AI để phân tích hình ảnh trước
      let taskTitle = title.trim();
      if (!taskTitle && uploadedFileId) {
        console.log('[AI AutoFill] Phân tích hình ảnh với fileId:', uploadedFileId);
        
        // Gọi AI để phân tích hình ảnh và tạo tiêu đề
        const chatResponse = await axios.post(
          'http://localhost:8088/api/ai/chat',
          {
            message: 'Hãy phân tích hình ảnh này và đề xuất tiêu đề công việc phù hợp cho dự án quản lý. Chỉ trả về tiêu đề ngắn gọn (tối đa 10 từ), không giải thích thêm.',
            userId,
            fileId: uploadedFileId
          }
        );
        
        console.log('[AI AutoFill] Phản hồi từ AI:', chatResponse.data);
        taskTitle = chatResponse.data.reply.replace(/["']/g, '').trim();
        
        if (!taskTitle) {
          toast.error('Không thể tạo tiêu đề từ hình ảnh');
          setLoading(false);
          return;
        }
        
        console.log('[AI AutoFill] Tiêu đề được tạo:', taskTitle);
      }

      console.log('[AI AutoFill] Gọi API auto-fill với tiêu đề:', taskTitle);
      // Tìm project đầu tiên mà user là member để gọi API
      const userProjects = projects.filter(p => {
        const members = projectMembers[p.id] || [];
        return members.some(m => m.userId === currentUser.id);
      });
      const defaultProjectId = userProjects[0]?.id || 0;
      
      const response = await axios.post(
        `http://localhost:8083/api/projects/${defaultProjectId}/tasks/auto-fill`,
        { title: taskTitle },
        { 
          headers: { 
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'X-User-Id': currentUser.id
          } 
        }
      );
      
      setResult({ ...response.data, title: taskTitle });
      toast.success('AI đã tự động điền thông tin!');
    } catch (error: any) {
      console.error('[AI AutoFill] Lỗi:', error);
      toast.error(error.response?.data?.error || 'Không thể tự động điền thông tin!');
    } finally {
      setLoading(false);
    }
  };

  const handleUseResult = async () => {
    if (!result || !selectedProjectId) {
      toast.error('Vui lòng chọn dự án!');
      return;
    }

    const selectedProject = projects.find(p => p.id === parseInt(selectedProjectId));
    if (!selectedProject) {
      toast.error('Dự án không hợp lệ!');
      return;
    }

    // Validate due date
    if (result.suggestedDeadline < selectedProject.startDate) {
      toast.error('Hạn chót không được trước ngày bắt đầu dự án!');
      return;
    }
    if (result.suggestedDeadline > selectedProject.endDate) {
      toast.error('Hạn chót không được vượt quá ngày kết thúc dự án!');
      return;
    }

    setLoading(true);
    try {
      // Map priority từ AI (high/medium/low) sang UI (Cao/Trung bình/Thấp)
      const priorityMap: { [key: string]: string } = {
        'high': 'Cao',
        'medium': 'Trung bình',
        'low': 'Thấp'
      };

      // Convert subtasks array to string
      const subtasksString = Array.isArray(result.subtasks) 
        ? result.subtasks.map((subtask: any) => subtask.title || subtask).join('\n')
        : '';

      // Determine assignee - ưu tiên leader dự án hoặc thành viên phù hợp
      const members = projectMembers[parseInt(selectedProjectId)] || [];
      let assigneeId = currentUser.id; // Default to current user
      
      // Ưu tiên 1: Gán cho leader dự án nếu họ là thành viên
      const projectLeader = members.find(m => m.userId === selectedProject.createdBy);
      if (projectLeader) {
        assigneeId = selectedProject.createdBy;
      } else {
        // Ưu tiên 2: Nếu AI suggest một assignee và người đó là member của dự án, dùng họ
        if (result.suggestedAssigneeId && members.some(m => m.userId === result.suggestedAssigneeId)) {
          assigneeId = result.suggestedAssigneeId;
        } else {
          // Ưu tiên 3: Nếu current user là member của dự án, giữ nguyên
          if (members.some(m => m.userId === currentUser.id)) {
            assigneeId = currentUser.id;
          } else {
            // Cuối cùng: Gán cho member đầu tiên trong danh sách
            if (members.length > 0) {
              assigneeId = members[0].userId;
            }
          }
        }
      }

      await axios.post(
        `http://localhost:8083/api/projects/${selectedProjectId}/tasks`,
        {
          title: result.title,
          description: result.description,
          subtasks: subtasksString,
          assigneeId: assigneeId,
          status: 'Chưa bắt đầu',
          priority: priorityMap[result.priority] || 'Trung bình',
          dueDate: result.suggestedDeadline,
          createdBy: currentUser.id
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );

      toast.success('Công việc đã được tạo thành công!');
      onTaskCreated();
      handleClose();
    } catch (error: any) {
      console.error('[AI AutoFill] Lỗi tạo task:', error);
      toast.error(error.response?.data?.error || 'Không thể tạo công việc!');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setTitle('');
    setResult(null);
    setUploadedFile(null);
    setFilePreview(null);
    setUploadedFileId(null);
    setSelectedProjectId('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityText = (priority: string) => {
    switch (priority) {
      case 'high': return 'Cao';
      case 'medium': return 'Trung bình';
      case 'low': return 'Thấp';
      default: return priority;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-purple-600" />
            AI Tự động Điền Thông tin
          </DialogTitle>
          <p className="text-sm text-gray-500 mt-1">
            Nhập tiêu đề HOẶC chọn hình ảnh, AI sẽ tự động sinh mô tả, độ ưu tiên, deadline và subtasks
          </p>
        </DialogHeader>

        <div className="space-y-4">
          {/* Input Section */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="task-title">Tiêu đề công việc</Label>
              <Input
                id="task-title"
                placeholder="VD: Tạo màn hình đăng ký tài khoản"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !uploadedFile && handleAutoFill()}
                disabled={loading}
                className="mt-2"
              />
            </div>

            {/* File Upload Section */}
            <div>
              <Label>Hoặc chọn hình ảnh</Label>
              <div className="mt-2">
                {!filePreview ? (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-purple-400 transition-colors">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                      id="file-upload"
                    />
                    <label htmlFor="file-upload" className="cursor-pointer">
                      <ImageIcon className="w-12 h-12 mx-auto text-gray-400 mb-2" />
                      <p className="text-sm text-gray-600">Click để chọn hình ảnh</p>
                      <p className="text-xs text-gray-500 mt-1">JPG, PNG, GIF (Max 10MB)</p>
                    </label>
                  </div>
                ) : (
                  <div className="relative border rounded-lg p-2">
                    <img src={filePreview} alt="Preview" className="w-full h-48 object-cover rounded" />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-4 right-4"
                      onClick={handleRemoveFile}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                    <p className="text-xs text-gray-600 mt-2 text-center">{uploadedFile?.name}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Auto-Fill Button */}
            <Button 
              onClick={handleAutoFill} 
              disabled={loading || (!title.trim() && !uploadedFileId)}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {uploadedFileId && !title.trim() ? 'Đang phân tích hình ảnh...' : 'Đang xử lý...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  {uploadedFileId && !title.trim() ? 'Tạo công việc từ hình ảnh bằng AI' : 'Tạo công việc tự động bằng AI'}
                </>
              )}
            </Button>
          </div>

          {/* Result Section */}
          {result && (
            <div className="space-y-4 border-t pt-4">
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-4">
                <p className="text-sm text-purple-800 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  AI đã tự động điền thông tin dựa trên tiêu đề của bạn
                </p>
              </div>

              {/* Title */}
              <div>
                <Label className="text-gray-600">Tiêu đề</Label>
                <p className="text-lg font-medium text-gray-900 mt-1">{result.title}</p>
              </div>

              {/* Description */}
              <div>
                <Label className="text-gray-600">Mô tả chi tiết</Label>
                <Textarea
                  value={result.description}
                  readOnly
                  className="mt-1 min-h-[100px] bg-gray-50"
                />
              </div>

              {/* Priority & Deadline */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-600">Độ ưu tiên</Label>
                  <div className="mt-1">
                    <Badge className={getPriorityColor(result.priority)}>
                      {getPriorityText(result.priority)}
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-gray-600">Hạn chót đề xuất</Label>
                  <p className="text-gray-900 mt-1 flex items-center gap-2">
                    📅 {result.suggestedDeadline}
                  </p>
                </div>
              </div>

              {/* Project Selection */}
              <div>
                <Label className="text-gray-600">Chọn dự án <span className="text-red-500">*</span></Label>
                <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Chọn dự án để tạo công việc" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects
                      .filter(p => {
                        const members = projectMembers[p.id] || [];
                        return members.some(m => m.userId === currentUser.id) && p.status !== 'Hoàn thành';
                      })
                      .map((project) => (
                        <SelectItem key={project.id} value={project.id.toString()}>
                          <div className="flex items-center gap-2">
                            <div
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: project.color }}
                            />
                            {project.name}
                          </div>
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500 mt-1">Công việc sẽ được tạo trong dự án đã chọn</p>
              </div>

              {/* Assignee Preview */}
              {selectedProjectId && (
                <div>
                  <Label className="text-gray-600">Người thực hiện sẽ được gán</Label>
                  <div className="mt-1 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-blue-600" />
                      <span className="text-blue-900">
                        {(() => {
                          const members = projectMembers[parseInt(selectedProjectId)] || [];
                          let assigneeId = currentUser.id;
                          
                          // Logic giống như trong handleUseResult
                          if (result.suggestedAssigneeId && members.some(m => m.userId === result.suggestedAssigneeId)) {
                            assigneeId = result.suggestedAssigneeId;
                          } else {
                            if (members.some(m => m.userId === currentUser.id)) {
                              assigneeId = currentUser.id;
                            } else {
                              const selectedProject = projects.find(p => p.id === parseInt(selectedProjectId));
                              const projectOwner = members.find(m => m.userId === selectedProject?.createdBy);
                              if (projectOwner) {
                                assigneeId = selectedProject.createdBy;
                              }
                            }
                          }
                          
                          const assignee = members.find(m => m.userId === assigneeId);
                          return assignee?.user?.fullName || (assigneeId === currentUser.id ? currentUser.fullName : `User ${assigneeId}`);
                        })()}
                      </span>
                      {(() => {
                        const members = projectMembers[parseInt(selectedProjectId)] || [];
                        let assigneeId = currentUser.id;
                        
                        if (result.suggestedAssigneeId && members.some(m => m.userId === result.suggestedAssigneeId)) {
                          assigneeId = result.suggestedAssigneeId;
                        } else {
                          if (members.some(m => m.userId === currentUser.id)) {
                            assigneeId = currentUser.id;
                          } else {
                            const selectedProject = projects.find(p => p.id === parseInt(selectedProjectId));
                            const projectOwner = members.find(m => m.userId === selectedProject?.createdBy);
                            if (projectOwner) {
                              assigneeId = selectedProject.createdBy;
                            }
                          }
                        }
                        
                        return assigneeId === currentUser.id && <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700">Bạn</Badge>;
                      })()}
                    </div>
                    <p className="text-xs text-blue-700 mt-1">
                      {result.suggestedAssigneeId && projectMembers[parseInt(selectedProjectId)]?.some(m => m.userId === result.suggestedAssigneeId) 
                        ? 'Theo đề xuất của AI' 
                        : 'Tự động gán dựa trên quyền của bạn trong dự án'}
                    </p>
                  </div>
                </div>
              )}

              {/* Subtasks */}
              {result.subtasks && result.subtasks.length > 0 && (
                <div>
                  <Label className="text-gray-600">Subtasks đề xuất ({result.subtasks.length})</Label>
                  <div className="space-y-2 mt-2">
                    {result.subtasks.map((subtask, index) => (
                      <div key={index} className="border rounded-lg p-3 bg-gray-50">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium text-gray-900 text-sm">
                              {index + 1}. {subtask.title}
                            </p>
                            <p className="text-xs text-gray-600 mt-1">{subtask.description}</p>
                          </div>
                          <Badge variant="secondary" className="text-xs ml-2">
                            {subtask.estimatedDays} ngày
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setResult(null)}>
                  Thử lại
                </Button>
                <Button 
                  onClick={handleUseResult}
                  disabled={loading || !selectedProjectId}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Đang tạo...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Sử dụng kết quả này
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Close Button */}
          {!result && (
            <div className="flex justify-end pt-4">
              <Button variant="outline" onClick={handleClose}>
                Đóng
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
