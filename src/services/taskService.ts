import { api } from './api';

export interface TaskRequest {
  title: string;
  description: string;
  projectId: number;
  assigneeId?: number;
  dueDate?: string;
  priority: string;
  status: string;
}

export const taskService = {
  getTasks: async (projectId?: number) => {
    const url = projectId ? `/api/projects/tasks?projectId=${projectId}` : '/api/projects/tasks';
    const response = await api.get(url);
    return response.data;
  },

  getTask: async (id: number) => {
    const response = await api.get(`/api/projects/tasks/${id}`);
    return response.data;
  },

  createTask: async (data: TaskRequest) => {
    const response = await api.post('/api/projects/tasks', data);
    return response.data;
  },

  updateTask: async (id: number, data: Partial<TaskRequest>) => {
    const response = await api.put(`/api/projects/tasks/${id}`, data);
    return response.data;
  },

  deleteTask: async (id: number) => {
    const response = await api.delete(`/api/projects/tasks/${id}`);
    return response.data;
  },

  addComment: async (taskId: number, content: string) => {
    const response = await api.post(`/api/projects/tasks/${taskId}/comments`, { content });
    return response.data;
  },

  getComments: async (taskId: number) => {
    const response = await api.get(`/api/projects/tasks/${taskId}/comments`);
    return response.data;
  }
};