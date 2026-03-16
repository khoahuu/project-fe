import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { CheckCircle2, Clock, AlertCircle, FolderKanban, Calendar, Users } from 'lucide-react';
import { Pagination } from './ui/pagination';
import { useData } from './DataContext';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

export function Dashboard() {
  const { projects: contextProjects, tasks: contextTasks } = useData();
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [projectServiceAvailable, setProjectServiceAvailable] = useState(true);
  const [companyServiceAvailable, setCompanyServiceAvailable] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    if (currentWorkspace) {
      loadData();
    }
  }, [currentWorkspace]);

  useEffect(() => {
    if (!currentWorkspace || !user) return;
    const interval = setInterval(() => {
      if (!projectServiceAvailable || !companyServiceAvailable) {
        console.log('Retrying to connect to services...');
        loadData();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [currentWorkspace, user, projectServiceAvailable, companyServiceAvailable]);

  const loadData = async () => {
    if (!currentWorkspace || !user) return;
    try {
      // Get all projects in workspace
      const projectsRes = await axios.get(
        `http://localhost:8083/api/projects?companyId=${currentWorkspace.id}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 3000 }
      );
      setProjectServiceAvailable(true);
      
      // Get user's teams
      const teamsRes = await axios.get(
        `http://localhost:8082/api/teams?companyId=${currentWorkspace.id}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, timeout: 3000 }
      );
      setCompanyServiceAvailable(true);
      
      // Get team IDs where user is a member
      const userTeamIds: number[] = [];
      for (const team of teamsRes.data) {
        try {
          const membersRes = await axios.get(
            `http://localhost:8082/api/team-members/team/${team.id}`,
            { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
          );
          if (membersRes.data.some((m: any) => m.userId === user.id)) {
            userTeamIds.push(team.id);
          }
        } catch (error) {
          console.error(`Failed to load members for team ${team.id}:`, error);
        }
      }
      
      // Filter projects where user is creator OR member OR in a team that's assigned to the project
      const userProjects = [];
      for (const project of projectsRes.data) {
        // Check if user is creator
        if (project.createdBy === user.id) {
          userProjects.push(project);
          continue;
        }
        
        // Check if user is direct member of project
        try {
          const membersRes = await axios.get(
            `http://localhost:8083/api/projects/${project.id}/members`,
            { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
          );
          if (membersRes.data.some((m: any) => m.userId === user.id)) {
            userProjects.push(project);
            continue;
          }
        } catch (error) {
          console.error(`Failed to check members for project ${project.id}:`, error);
        }
        
        // Check if any of user's teams are assigned to this project
        try {
          const teamProjectsRes = await axios.get(
            `http://localhost:8083/api/team-projects/team/${project.id}`,
            { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
          );
          const projectTeamIds = teamProjectsRes.data;
          if (projectTeamIds.some((teamId: number) => userTeamIds.includes(teamId))) {
            userProjects.push(project);
          }
        } catch (error) {
          // If endpoint doesn't exist, check teamIds field
          if (project.teamIds && project.teamIds.some((teamId: number) => userTeamIds.includes(teamId))) {
            userProjects.push(project);
          }
        }
      }
      
      setProjects(userProjects);

      const allTasks: any[] = [];
      for (const project of userProjects) {
        try {
          const tasksRes = await axios.get(
            `http://localhost:8083/api/projects/${project.id}/tasks`,
            { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
          );
          allTasks.push(...tasksRes.data);
        } catch (error) {
          console.error(`Failed to load tasks for project ${project.id}:`, error);
        }
      }
      setTasks(allTasks);
    } catch (error: any) {
      if (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || !error.response) {
        if (error.config?.url?.includes('8083')) {
          setProjectServiceAvailable(false);
          setProjects([]);
          setTasks([]);
        } else if (error.config?.url?.includes('8082')) {
          setCompanyServiceAvailable(false);
        }
      } else {
        console.error('Failed to load data:', error);
      }
    }
  };

  // Filter tasks assigned to current user only
  const myTasks = tasks.filter(t => t.assigneeId === user?.id);

  // Calculate statistics
  const totalTasks = myTasks.length;
  const completedTasks = myTasks.filter(t => t.status === 'Hoàn thành').length;
  const inProgressTasks = myTasks.filter(t => t.status === 'Đang thực hiện').length;
  const notStartedTasks = myTasks.filter(t => t.status === 'Chưa bắt đầu').length;
  const overdueTasks = myTasks.filter(t => {
    const dueDate = new Date(t.dueDate);
    const today = new Date();
    return dueDate < today && t.status !== 'Hoàn thành';
  }).length;

  const statsData = [
    { name: 'Hoàn thành', value: completedTasks, color: '#10b981' },
    { name: 'Đang làm', value: inProgressTasks, color: '#3b82f6' },
    { name: 'Chưa bắt đầu', value: notStartedTasks, color: '#f59e0b' },
    { name: 'Quá hạn', value: overdueTasks, color: '#ef4444' },
  ];

  // Task status data
  const taskStatusData = [
    { name: 'Chưa bắt đầu', count: notStartedTasks, color: '#f59e0b' },
    { name: 'Đang làm', count: inProgressTasks, color: '#3b82f6' },
    { name: 'Hoàn thành', count: completedTasks, color: '#10b981' },
  ];

  // Paginate projects
  const paginatedProjects = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return projects.slice(startIndex, startIndex + itemsPerPage);
  }, [projects, currentPage]);

  const totalPages = Math.ceil(projects.length / itemsPerPage);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const getProjectName = (projectId: number) => {
    const project = projects.find(p => p.id === projectId);
    return project ? project.name : 'Không xác định';
  };

  return (
    <div className="space-y-6">
      {(!projectServiceAvailable || !companyServiceAvailable) && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
          <div className="flex items-center justify-center gap-2">
            <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span className="text-yellow-800 font-medium">
              {!projectServiceAvailable && 'Dịch vụ dự án'}
              {!projectServiceAvailable && !companyServiceAvailable && ' và '}
              {!companyServiceAvailable && 'dịch vụ nhóm'}
              {' không khả dụng - Đang tự động thử kết nối lại...'}
            </span>
          </div>
        </div>
      )}
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Tổng công việc</CardTitle>
            <FolderKanban className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{totalTasks}</div>
            <p className="text-xs text-gray-500 mt-1">
              Từ {projects.length} dự án
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Hoàn thành</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl text-green-600">{completedTasks}</div>
            <p className="text-xs text-gray-500 mt-1">
              {totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0}% tổng công việc
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Đang thực hiện</CardTitle>
            <Clock className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl text-blue-600">{inProgressTasks}</div>
            <p className="text-xs text-gray-500 mt-1">
              {totalTasks > 0 ? ((inProgressTasks / totalTasks) * 100).toFixed(1) : 0}% tổng công việc
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Quá hạn</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl text-red-600">{overdueTasks}</div>
            <p className="text-xs text-gray-500 mt-1">
              {overdueTasks > 0 ? 'Cần xử lý ngay' : 'Tốt lắm!'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Tiến độ công việc</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={taskStatusData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" label={{ position: 'top' }}>
                  {taskStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Phân bố trạng thái công việc</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statsData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statsData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Projects */}
      <Card>
        <CardHeader>
          <CardTitle>Dự án của tôi ({projects.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {paginatedProjects.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                Chưa có dự án nào
              </div>
            ) : (
              paginatedProjects.map((project) => {
                const projectTasks = tasks.filter(t => t.projectId === project.id);
                const completedCount = projectTasks.filter(t => t.status === 'Hoàn thành').length;
                const calculatedProgress = projectTasks.length === 0 ? 0 : Math.round((completedCount / projectTasks.length) * 100);
                
                return (
                  <div key={project.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3 flex-1">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: project.color }}
                        />
                        <div className="flex-1">
                          <h4 className="text-gray-900 mb-1">{project.name}</h4>
                          <p className="text-sm text-gray-500">{project.description}</p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          project.status === 'Hoàn thành'
                            ? 'default'
                            : project.status === 'Đang thực hiện'
                            ? 'default'
                            : 'secondary'
                        }
                        className={
                          project.status === 'Hoàn thành'
                            ? 'bg-green-100 text-green-800 hover:bg-green-100'
                            : project.status === 'Đang thực hiện'
                            ? 'bg-blue-100 text-blue-800 hover:bg-blue-100'
                            : ''
                        }
                      >
                        {project.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Calendar className="w-4 h-4" />
                        <span>{project.startDate} - {project.endDate}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <FolderKanban className="w-4 h-4" />
                        <span>{projectTasks.length} công việc</span>
                      </div>
                      <div className="flex-1">
                        <Progress value={calculatedProgress} className="h-2" />
                      </div>
                      <span className="text-sm text-gray-600">{calculatedProgress}%</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          {projects.length > itemsPerPage && (
            <div className="mt-4">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                itemsPerPage={itemsPerPage}
                totalItems={projects.length}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
