import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

interface AITaskGeneratorProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: number;
  onTasksCreated: () => void;
}

export function AITaskGenerator({ isOpen, onClose, projectId, onTasksCreated }: AITaskGeneratorProps) {
  const [requirements, setRequirements] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedTasks, setGeneratedTasks] = useState<any[]>([]);
  const [step, setStep] = useState<'input' | 'preview' | 'success'>('input');
  const [selectedProjectId, setSelectedProjectId] = useState<number>(projectId);
  const [projects, setProjects] = useState<any[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadProjects();
    }
  }, [isOpen]);

  const loadProjects = async () => {
    try {
      const response = await axios.get('http://localhost:8083/api/projects', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      
      // Load members for each project to filter
      const allProjects = response.data;
      const accessibleProjects = [];
      
      for (const project of allProjects) {
        try {
          const membersRes = await axios.get(
            `http://localhost:8083/api/projects/${project.id}/members`,
            { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
          );
          if (membersRes.data.some((m: any) => m.userId === user.id)) {
            accessibleProjects.push(project);
          }
        } catch (error) {
          // If can't load members, assume not accessible
        }
      }
      
      setProjects(accessibleProjects);
    } catch (error) {
      console.error('Failed to load projects:', error);
    }
  };

  const handleGenerate = async () => {
    if (!requirements.trim()) {
      toast.error('Vui lòng nhập yêu cầu công việc!');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        `http://localhost:8083/api/projects/${selectedProjectId}/tasks/generate`,
        { requirements },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      setGeneratedTasks(response.data.tasks);
      setStep('preview');
      toast.success('AI đã tạo các công việc thành công!');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể tạo công việc!');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await axios.post(
        `http://localhost:8083/api/projects/${selectedProjectId}/tasks/batch`,
        { tasks: generatedTasks },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      setStep('success');
      toast.success('Đã tạo tất cả công việc!');
      setTimeout(() => {
        onTasksCreated();
        handleClose();
      }, 1500);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể lưu công việc!');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setRequirements('');
    setGeneratedTasks([]);
    setStep('input');
    onClose();
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50';
      case 'medium': return 'text-yellow-600 bg-yellow-50';
      case 'low': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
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
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            AI Tự động Tạo Công việc
          </DialogTitle>
        </DialogHeader>

        {step === 'input' && (
          <div className="space-y-4">
            <div>
              <Label>Chọn dự án</Label>
              <Select value={selectedProjectId.toString()} onValueChange={(value) => setSelectedProjectId(parseInt(value))}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Chọn dự án" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id.toString()}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Mô tả yêu cầu dự án</Label>
              <Textarea
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="Ví dụ: Tôi cần xây dựng một trang web thương mại điện tử với các tính năng đăng nhập, giỏ hàng, thanh toán và quản lý sản phẩm. Dự án cần hoàn thành trong 3 tháng..."
                className="min-h-[200px] mt-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={handleClose}>
                Hủy
              </Button>
              <Button onClick={handleGenerate} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Đang tạo...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Tạo công việc
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {step === 'preview' && (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                AI đã tạo {generatedTasks.length} công việc dựa trên yêu cầu của bạn. Xem lại và xác nhận để thêm vào dự án.
              </p>
            </div>

            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {generatedTasks.map((task, index) => (
                <div key={index} className="border rounded-lg p-4 space-y-2">
                  <div className="flex items-start justify-between">
                    <h4 className="font-medium text-gray-900">{task.title}</h4>
                    <span className={`text-xs px-2 py-1 rounded ${getPriorityColor(task.priority)}`}>
                      {getPriorityText(task.priority)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{task.description}</p>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>👤 {task.assignedTo || 'Chưa phân công'}</span>
                    <span>📅 {task.deadline}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setStep('input')}>
                Quay lại
              </Button>
              <Button onClick={handleConfirm} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Xác nhận tạo
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="flex flex-col items-center justify-center py-8">
            <CheckCircle2 className="w-16 h-16 text-green-600 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Thành công!</h3>
            <p className="text-gray-600">Đã tạo {generatedTasks.length} công việc mới</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
