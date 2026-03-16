import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Calendar as CalendarComponent } from './ui/calendar';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { 
  ChevronLeft, 
  ChevronRight, 
  Clock,
  FolderKanban,
  User,
  Plus,
  Calendar as CalendarIcon,
  Trash2,
  Pencil
} from 'lucide-react';
import { Pagination } from './ui/pagination';
import { useData } from './DataContext';
import { toast } from 'sonner';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const monthNames = [
  'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
  'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
];

const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const dayNamesVN = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

const eventColors = [
  { value: '#3b82f6', label: 'Xanh dương' },
  { value: '#10b981', label: 'Xanh lá' },
  { value: '#8b5cf6', label: 'Tím' },
  { value: '#f59e0b', label: 'Vàng' },
  { value: '#ef4444', label: 'Đỏ' },
  { value: '#06b6d4', label: 'Xanh cyan' },
  { value: '#ec4899', label: 'Hồng' },
];

export function GanttView() {
  const { projects: contextProjects, tasks: contextTasks } = useData();
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [isAddEventOpen, setIsAddEventOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isEditEventOpen, setIsEditEventOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;
  const [projects, setProjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [eventServiceAvailable, setEventServiceAvailable] = useState(true);
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    startDate: '',
    endDate: '',
    startTime: '',
    endTime: '',
    color: '#3b82f6',
    type: 'event' as 'event' | 'busy' | 'meeting' | 'deadline' | 'other',
  });

  useEffect(() => {
    if (currentWorkspace) {
      loadData();
    }
  }, [currentWorkspace]);

  useEffect(() => {
    if (!currentWorkspace || !user) return;
    const interval = setInterval(() => {
      loadData();
    }, 3000);
    return () => clearInterval(interval);
  }, [currentWorkspace, user]);

  const loadData = async () => {
    if (!currentWorkspace || !user) return;
    try {
      const projectsRes = await axios.get(
        `http://localhost:8083/api/projects?companyId=${currentWorkspace.id}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 3000 }
      );
      
      const projectsWithProgress = await Promise.all(
        projectsRes.data.map(async (project: any) => {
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

      const allTasks: any[] = [];
      for (const project of projectsWithProgress) {
        try {
          const tasksRes = await axios.get(
            `http://localhost:8083/api/projects/${project.id}/tasks`,
            { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 3000 }
          );
          const tasksWithAssignee = await Promise.all(
            tasksRes.data.map(async (task: any) => {
              try {
                const userRes = await axios.get(
                  `http://localhost:8081/api/users/${task.assigneeId}`,
                  { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
                );
                return { ...task, assignee: userRes.data.fullName };
              } catch (error) {
                return { ...task, assignee: 'Unknown' };
              }
            })
          );
          allTasks.push(...tasksWithAssignee);
        } catch (error) {
          console.error(`Failed to load tasks for project ${project.id}:`, error);
        }
      }
      setTasks(allTasks);

      const eventsRes = await axios.get(
        `http://localhost:8084/api/events?companyId=${currentWorkspace.id}&userId=${user.id}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 3000 }
      );
      setEvents(eventsRes.data);
      setEventServiceAvailable(true);
    } catch (error: any) {
      if (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || !error.response) {
        setEventServiceAvailable(false);
        setEvents([]);
        setProjects([]);
        setTasks([]);
      } else {
        console.error('Failed to load data:', error);
      }
    }
  };

  // Get days in month with week rows
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Previous month days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, prevMonthLastDay - i),
        isCurrentMonth: false
      });
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        date: new Date(year, month, i),
        isCurrentMonth: true
      });
    }

    // Next month days
    const remainingDays = 42 - days.length; // 6 weeks * 7 days
    for (let i = 1; i <= remainingDays; i++) {
      days.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false
      });
    }

    // Group into weeks
    const weeks = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }

    return weeks;
  };

  // Check if date is within range
  const isDateInRange = (date: Date, startDate: string, endDate: string) => {
    const dateStr = date.toISOString().split('T')[0];
    return dateStr >= startDate && dateStr <= endDate;
  };

  // Get events that span across a week
  const getEventsForWeek = (week: any[]) => {
    const weekEvents: any[] = [];

    // Add custom events
    events.forEach(event => {
      const eventStartDate = new Date(event.startTime);
      eventStartDate.setHours(0, 0, 0, 0);
      const eventEndDate = new Date(event.endTime);
      eventEndDate.setHours(0, 0, 0, 0);
      
      const weekStart = new Date(week[0].date);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(week[6].date);
      weekEnd.setHours(0, 0, 0, 0);
      
      if (eventStartDate <= weekEnd && eventEndDate >= weekStart) {
        let startCol = 0;
        let endCol = 6;
        
        // Find start column
        for (let i = 0; i < week.length; i++) {
          const dayDate = new Date(week[i].date);
          dayDate.setHours(0, 0, 0, 0);
          if (dayDate.getTime() === eventStartDate.getTime()) {
            startCol = i;
            break;
          }
          if (dayDate > eventStartDate && i > 0) {
            startCol = i - 1;
            break;
          }
        }
        
        // Find end column
        for (let i = week.length - 1; i >= 0; i--) {
          const dayDate = new Date(week[i].date);
          dayDate.setHours(0, 0, 0, 0);
          if (dayDate.getTime() === eventEndDate.getTime()) {
            endCol = i;
            break;
          }
          if (dayDate < eventEndDate && i < week.length - 1) {
            endCol = i + 1;
            break;
          }
        }
        
        // Adjust if event starts before this week
        if (eventStartDate < weekStart) {
          startCol = 0;
        }
        
        // Adjust if event ends after this week
        if (eventEndDate > weekEnd) {
          endCol = 6;
        }
        
        const span = endCol - startCol + 1;
        
        weekEvents.push({
          ...event,
          startCol,
          span,
          id: `event-${event.id}`,
          color: '#3b82f6',
        });
      }
    });

    // Add project spans
    projects.forEach(project => {
      if (project.status === 'Đang thực hiện') {
        const projectStartDate = new Date(project.startDate);
        projectStartDate.setHours(0, 0, 0, 0);
        const projectEndDate = new Date(project.endDate);
        projectEndDate.setHours(0, 0, 0, 0);
        
        const weekStart = new Date(week[0].date);
        weekStart.setHours(0, 0, 0, 0);
        const weekEnd = new Date(week[6].date);
        weekEnd.setHours(0, 0, 0, 0);
        
        if (projectStartDate <= weekEnd && projectEndDate >= weekStart) {
          let startCol = 0;
          let endCol = 6;
          
          // Find start column
          for (let i = 0; i < week.length; i++) {
            const dayDate = new Date(week[i].date);
            dayDate.setHours(0, 0, 0, 0);
            if (dayDate.getTime() === projectStartDate.getTime()) {
              startCol = i;
              break;
            }
            if (dayDate > projectStartDate && i > 0) {
              startCol = i - 1;
              break;
            }
          }
          
          // Find end column
          for (let i = week.length - 1; i >= 0; i--) {
            const dayDate = new Date(week[i].date);
            dayDate.setHours(0, 0, 0, 0);
            if (dayDate.getTime() === projectEndDate.getTime()) {
              endCol = i;
              break;
            }
            if (dayDate < projectEndDate && i < week.length - 1) {
              endCol = i + 1;
              break;
            }
          }
          
          // Adjust if project starts before this week
          if (projectStartDate < weekStart) {
            startCol = 0;
          }
          
          // Adjust if project ends after this week
          if (projectEndDate > weekEnd) {
            endCol = 6;
          }
          
          const span = endCol - startCol + 1;
          
          weekEvents.push({
            id: `project-${project.id}`,
            title: project.name,
            color: project.color,
            startCol,
            span,
            type: 'project',
            data: project,
          });
        }
      }
    });

    return weekEvents;
  };

  // Get upcoming events (projects and tasks with deadlines)
  const getUpcomingEvents = () => {
    const upcoming: any[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Add ongoing projects (not completed)
    projects.forEach(project => {
      if (project.status !== 'Hoàn thành') {
        const endDate = new Date(project.endDate);
        upcoming.push({
          id: `project-${project.id}`,
          title: project.name,
          date: endDate,
          type: project.status === 'Đang thực hiện' ? 'Dự án đang làm' : 'Dự án',
          color: project.color,
          info: `${project.progress}% hoàn thành`,
          status: project.status,
          isProject: true
        });
      }
    });

    // Add remaining tasks
    tasks.forEach(task => {
      if (task.status !== 'Hoàn thành') {
        const dueDate = new Date(task.dueDate);
        if (dueDate >= today) {
          const project = projects.find(p => p.id === task.projectId);
          upcoming.push({
            id: `task-${task.id}`,
            title: task.title,
            date: dueDate,
            type: 'Công việc còn lại',
            color: project?.color || '#8b5cf6',
            projectName: project?.name,
            assignee: task.assignee,
            priority: task.priority,
            isProject: false
          });
        }
      }
    });

    // Add all events (including past ones for now)
    events.forEach(event => {
      const eventDate = new Date(event.startTime);
      const startTime = new Date(event.startTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      const endTime = event.endTime ? new Date(event.endTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
      upcoming.push({
        id: `event-${event.id}`,
        title: event.title,
        date: eventDate,
        type: 'Sự kiện',
        color: '#3b82f6',
        info: `${startTime}${endTime ? ' - ' + endTime : ''}`,
        description: event.description,
        createdBy: event.createdBy,
        isProject: false
      });
    });

    // Sort by date (newest first)
    return upcoming.sort((a, b) => b.date.getTime() - a.date.getTime());
  };

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(today);
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddEvent = async () => {
    if (!newEvent.title || !newEvent.startDate || !newEvent.endDate) {
      toast.error('Vui lòng điền đầy đủ thông tin!');
      return;
    }

    if (!eventServiceAvailable) {
      toast.error('Dịch vụ sự kiện hiện không khả dụng!');
      return;
    }

    if (newEvent.startDate > newEvent.endDate) {
      toast.error('Ngày kết thúc phải sau ngày bắt đầu!');
      return;
    }

    if (!currentWorkspace || !user) return;

    if (isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      const startDateTime = `${newEvent.startDate}T${newEvent.startTime || '00:00:00'}`;
      const endDateTime = `${newEvent.endDate}T${newEvent.endTime || '23:59:59'}`;

      await axios.post(
        'http://localhost:8084/api/events',
        {
          companyId: currentWorkspace.id,
          title: newEvent.title,
          description: newEvent.description,
          startTime: startDateTime,
          endTime: endDateTime,
          createdBy: user.id,
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 5000 }
      );
      toast.success('Đã thêm sự kiện thành công!');
      setIsAddEventOpen(false);
      setNewEvent({
        title: '',
        description: '',
        startDate: '',
        endDate: '',
        startTime: '',
        endTime: '',
        color: '#3b82f6',
        type: 'event',
      });
      await loadData();
    } catch (error: any) {
      if (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || !error.response) {
        setEventServiceAvailable(false);
        toast.error('Dịch vụ sự kiện hiện không khả dụng!');
      } else {
        toast.error(error.response?.data?.error || 'Không thể thêm sự kiện!');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteEvent = async (eventId: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa sự kiện này?')) return;
    
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      await axios.delete(
        `http://localhost:8084/api/events/${eventId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      toast.success('Đã xóa sự kiện!');
      setIsDetailDialogOpen(false);
      await loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể xóa sự kiện!');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditEvent = async () => {
    if (!selectedItem || !newEvent.title || !newEvent.startDate || !newEvent.endDate) {
      toast.error('Vui lòng điền đầy đủ thông tin!');
      return;
    }

    if (newEvent.startDate > newEvent.endDate) {
      toast.error('Ngày kết thúc phải sau ngày bắt đầu!');
      return;
    }

    if (isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      const eventId = parseInt(selectedItem.id.replace('event-', ''));
      const startDateTime = `${newEvent.startDate}T${newEvent.startTime || '00:00:00'}`;
      const endDateTime = `${newEvent.endDate}T${newEvent.endTime || '23:59:59'}`;

      await axios.put(
        `http://localhost:8084/api/events/${eventId}`,
        {
          title: newEvent.title,
          description: newEvent.description,
          startTime: startDateTime,
          endTime: endDateTime,
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      toast.success('Đã cập nhật sự kiện!');
      setIsEditEventOpen(false);
      setNewEvent({
        title: '',
        description: '',
        startDate: '',
        endDate: '',
        startTime: '',
        endTime: '',
        color: '#3b82f6',
        type: 'event',
      });
      await loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Không thể cập nhật sự kiện!');
    } finally {
      setIsSubmitting(false);
    }
  };

  const weeks = getDaysInMonth(currentDate);
  const upcomingEvents = getUpcomingEvents();
  
  const paginatedEvents = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return upcomingEvents.slice(startIndex, startIndex + itemsPerPage);
  }, [upcomingEvents, currentPage]);

  const totalPages = Math.ceil(upcomingEvents.length / itemsPerPage);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  return (
    <div className="h-full flex flex-col space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToToday}>
              Hôm nay
            </Button>
            <Button variant="ghost" size="icon" onClick={goToPreviousMonth}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={goToNextMonth}>
              <ChevronRight className="w-4 h-4" />
            </Button>
            <h2 className="text-gray-900 ml-2">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!eventServiceAvailable && (
            <div className="bg-yellow-50 border border-yellow-200 rounded px-3 py-1 text-xs text-yellow-700">
              Dịch vụ sự kiện không khả dụng
            </div>
          )}
          <p className="text-sm text-gray-600">
            {projects.length} dự án • {tasks.length} công việc • {events.length} sự kiện
          </p>
          <Dialog open={isAddEventOpen} onOpenChange={setIsAddEventOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                <Plus className="w-4 h-4 mr-2" />
                Thêm sự kiện
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Thêm sự kiện mới</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="title">Tiêu đề *</Label>
                  <Input
                    id="title"
                    value={newEvent.title}
                    onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                    placeholder="Nhập tiêu đề sự kiện"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Mô tả</Label>
                  <Textarea
                    id="description"
                    value={newEvent.description}
                    onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                    placeholder="Nhập mô tả chi tiết"
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="startDate">Ngày bắt đầu *</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={newEvent.startDate}
                      onChange={(e) => setNewEvent({ ...newEvent, startDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="endDate">Ngày kết thúc *</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={newEvent.endDate}
                      onChange={(e) => setNewEvent({ ...newEvent, endDate: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="startTime">Giờ bắt đầu</Label>
                    <Input
                      id="startTime"
                      type="time"
                      value={newEvent.startTime}
                      onChange={(e) => setNewEvent({ ...newEvent, startTime: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="endTime">Giờ kết thúc</Label>
                    <Input
                      id="endTime"
                      type="time"
                      value={newEvent.endTime}
                      onChange={(e) => setNewEvent({ ...newEvent, endTime: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="type">Loại sự kiện</Label>
                  <Select value={newEvent.type} onValueChange={(value: any) => setNewEvent({ ...newEvent, type: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="event">Sự kiện</SelectItem>
                      <SelectItem value="busy">Bận</SelectItem>
                      <SelectItem value="meeting">Họp</SelectItem>
                      <SelectItem value="deadline">Hạn chót</SelectItem>
                      <SelectItem value="other">Khác</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Màu sắc</Label>
                  <div className="flex gap-2 mt-2">
                    {eventColors.map((color) => (
                      <button
                        key={color.value}
                        className={`w-8 h-8 rounded-full border-2 ${
                          newEvent.color === color.value ? 'border-gray-900 scale-110' : 'border-gray-200'
                        }`}
                        style={{ backgroundColor: color.value }}
                        onClick={() => setNewEvent({ ...newEvent, color: color.value })}
                        title={color.label}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex gap-2 justify-end pt-4">
                  <Button variant="outline" onClick={() => setIsAddEventOpen(false)}>
                    Hủy
                  </Button>
                  <Button onClick={handleAddEvent} className="bg-gradient-to-r from-blue-600 to-purple-600" disabled={isSubmitting}>
                    {isSubmitting ? 'Đang thêm...' : 'Thêm sự kiện'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Calendar Grid */}
      <Card className="flex-1 overflow-hidden">
        <CardContent className="p-0 h-full flex flex-col">
          {/* Day headers */}
          <div className="grid grid-cols-7 border-b bg-gray-50">
            {dayNames.map((day, index) => (
              <div
                key={day}
                className="p-3 text-center text-sm text-gray-600 border-r last:border-r-0"
              >
                <div>{day}</div>
                <div className="text-xs text-gray-500">{dayNamesVN[index]}</div>
              </div>
            ))}
          </div>

          {/* Calendar weeks */}
          <div className="flex-1 overflow-auto">
            {weeks.map((week, weekIndex) => {
              const weekEvents = getEventsForWeek(week);
              
              return (
                <div key={weekIndex} className="relative border-b">
                  {/* Week row with date cells */}
                  <div className="grid grid-cols-7">
                    {week.map((day, dayIndex) => {
                      const isCurrentDay = isToday(day.date);
                      const dateStr = day.date.toISOString().split('T')[0];
                      
                      // Find events/projects that start or end on this day
                      const dayEvents = [
                        ...events.filter(e => {
                          const start = new Date(e.startTime).toISOString().split('T')[0];
                          const end = new Date(e.endTime).toISOString().split('T')[0];
                          return start === dateStr || end === dateStr;
                        }).map(e => ({
                          title: e.title,
                          color: '#3b82f6',
                          isStart: new Date(e.startTime).toISOString().split('T')[0] === dateStr,
                          isEnd: new Date(e.endTime).toISOString().split('T')[0] === dateStr,
                        })),
                        ...projects.filter(p => p.status !== 'Hoàn thành' && (p.startDate === dateStr || p.endDate === dateStr)).map(p => ({
                          title: p.name,
                          color: p.color,
                          isStart: p.startDate === dateStr,
                          isEnd: p.endDate === dateStr,
                        }))
                      ];
                      
                      return (
                        <div
                          key={dayIndex}
                          className={`
                            min-h-[100px] p-2 border-r last:border-r-0
                            ${!day.isCurrentMonth ? 'bg-gray-50' : 'bg-white'}
                          `}
                        >
                          <div className={`
                            text-sm flex items-center justify-center w-7 h-7 rounded-full
                            ${isCurrentDay ? 'bg-blue-600 text-white' : ''}
                            ${!day.isCurrentMonth ? 'text-gray-400' : 'text-gray-900'}
                          `}>
                            {day.date.getDate()}
                          </div>
                          <div className="mt-1 space-y-1">
                            {dayEvents.map((evt, idx) => (
                              <div 
                                key={idx}
                                className="text-xs px-1 py-0.5 rounded truncate"
                                style={{ backgroundColor: `${evt.color}20`, color: evt.color }}
                                title={evt.title}
                              >
                                {evt.isStart && '▶ '}{evt.isEnd && '◀ '}{evt.title}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  

                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Upcoming events list */}
      <Card>
        <CardContent className="p-4">
          <h3 className="mb-3">Lịch trình sắp tới</h3>
          
          {/* Detail Dialog */}
          <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{selectedItem?.title}</DialogTitle>
              </DialogHeader>
              {selectedItem && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{selectedItem.type}</Badge>
                    {selectedItem.status && <Badge>{selectedItem.status}</Badge>}
                    {selectedItem.priority && (
                      <Badge className={`${
                        selectedItem.priority === 'Cao' ? 'bg-red-100 text-red-700' :
                        selectedItem.priority === 'Trung bình' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {selectedItem.priority}
                      </Badge>
                    )}
                  </div>
                  
                  {selectedItem.description && (
                    <div>
                      <Label>Mô tả</Label>
                      <p className="text-sm text-gray-600 mt-1">{selectedItem.description}</p>
                    </div>
                  )}
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Ngày</Label>
                      <p className="text-sm text-gray-900 mt-1">
                        {selectedItem.date.toLocaleDateString('vi-VN')}
                      </p>
                    </div>
                    {selectedItem.info && (
                      <div>
                        <Label>Thời gian</Label>
                        <p className="text-sm text-gray-900 mt-1">{selectedItem.info}</p>
                      </div>
                    )}
                  </div>
                  
                  {selectedItem.projectName && (
                    <div>
                      <Label>Dự án</Label>
                      <p className="text-sm text-gray-900 mt-1">{selectedItem.projectName}</p>
                    </div>
                  )}
                  
                  {selectedItem.assignee && (
                    <div>
                      <Label>Người thực hiện</Label>
                      <p className="text-sm text-gray-900 mt-1">{selectedItem.assignee}</p>
                    </div>
                  )}
                  
                  <div className="flex justify-between pt-4">
                    <div className="flex gap-2">
                      {selectedItem.type === 'Sự kiện' && (
                        <>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              const event = events.find(e => e.id === parseInt(selectedItem.id.replace('event-', '')));
                              if (event) {
                                const startDate = new Date(event.startTime);
                                const endDate = new Date(event.endTime);
                                setNewEvent({
                                  title: event.title,
                                  description: event.description || '',
                                  startDate: startDate.toISOString().split('T')[0],
                                  endDate: endDate.toISOString().split('T')[0],
                                  startTime: startDate.toTimeString().slice(0, 5),
                                  endTime: endDate.toTimeString().slice(0, 5),
                                  color: '#3b82f6',
                                  type: 'event',
                                });
                                setIsEditEventOpen(true);
                                setIsDetailDialogOpen(false);
                              }
                            }}
                          >
                            <Pencil className="w-4 h-4 mr-2" />
                            Chỉnh sửa
                          </Button>
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={async () => {
                              const eventId = parseInt(selectedItem.id.replace('event-', ''));
                              await handleDeleteEvent(eventId);
                            }}
                            disabled={isSubmitting}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            {isSubmitting ? 'Đang xóa...' : 'Xóa'}
                          </Button>
                        </>
                      )}
                    </div>
                    <Button onClick={() => setIsDetailDialogOpen(false)}>Đóng</Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
          
          {paginatedEvents.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">Không có lịch trình nào</p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {paginatedEvents.map((event) => (
                <div 
                  key={event.id} 
                  className="flex items-start gap-3 p-3 hover:bg-gray-50 rounded-lg cursor-pointer border border-gray-100"
                  onClick={() => {
                    setSelectedItem(event);
                    setIsDetailDialogOpen(true);
                  }}
                >
                  <div 
                    className="w-1 h-full rounded"
                    style={{ backgroundColor: event.color }}
                  ></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-1">
                      <h4 className="text-sm truncate">{event.title}</h4>
                      <span className="text-xs text-gray-500 whitespace-nowrap ml-2">
                        {event.date.getDate()}/{event.date.getMonth() + 1}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="secondary" className="text-xs">
                        {event.type}
                      </Badge>
                      {event.projectName && (
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                          <FolderKanban className="w-3 h-3" />
                          <span className="truncate">{event.projectName}</span>
                        </div>
                      )}
                      {event.assignee && (
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                          <User className="w-3 h-3" />
                          {event.assignee}
                        </div>
                      )}
                      {event.info && (
                        <span className="text-xs text-gray-600">{event.info}</span>
                      )}
                      {event.priority && (
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${
                            event.priority === 'Cao' ? 'bg-red-100 text-red-700' :
                            event.priority === 'Trung bình' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {event.priority}
                        </Badge>
                      )}
                      {event.status && (
                        <Badge variant="secondary" className="text-xs">
                          {event.status}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                ))}
              </div>
              {upcomingEvents.length > itemsPerPage && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  itemsPerPage={itemsPerPage}
                  totalItems={upcomingEvents.length}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Edit Event Dialog */}
      <Dialog open={isEditEventOpen} onOpenChange={setIsEditEventOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa sự kiện</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label htmlFor="edit-title">Tiêu đề *</Label>
              <Input
                id="edit-title"
                value={newEvent.title}
                onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                placeholder="Nhập tiêu đề sự kiện"
              />
            </div>
            <div>
              <Label htmlFor="edit-description">Mô tả</Label>
              <Textarea
                id="edit-description"
                value={newEvent.description}
                onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                placeholder="Nhập mô tả chi tiết"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-startDate">Ngày bắt đầu *</Label>
                <Input
                  id="edit-startDate"
                  type="date"
                  value={newEvent.startDate}
                  onChange={(e) => setNewEvent({ ...newEvent, startDate: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-endDate">Ngày kết thúc *</Label>
                <Input
                  id="edit-endDate"
                  type="date"
                  value={newEvent.endDate}
                  onChange={(e) => setNewEvent({ ...newEvent, endDate: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-startTime">Giờ bắt đầu</Label>
                <Input
                  id="edit-startTime"
                  type="time"
                  value={newEvent.startTime}
                  onChange={(e) => setNewEvent({ ...newEvent, startTime: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-endTime">Giờ kết thúc</Label>
                <Input
                  id="edit-endTime"
                  type="time"
                  value={newEvent.endTime}
                  onChange={(e) => setNewEvent({ ...newEvent, endTime: e.target.value })}
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-4">
              <Button variant="outline" onClick={() => setIsEditEventOpen(false)}>
                Hủy
              </Button>
              <Button onClick={handleEditEvent} className="bg-gradient-to-r from-blue-600 to-purple-600" disabled={isSubmitting}>
                {isSubmitting ? 'Đang cập nhật...' : 'Cập nhật'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
