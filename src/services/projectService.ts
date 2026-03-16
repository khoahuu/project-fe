import { api } from './api';

export interface ProjectRequest {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  companyId: number;
}

export const projectService = {
  getProjects: async () => {
    const response = await api.get('/api/projects/projects');
    return response.data;
  },

  getProject: async (id: number) => {
    const response = await api.get(`/api/projects/projects/${id}`);
    return response.data;
  },

  createProject: async (data: ProjectRequest) => {
    const response = await api.post('/api/projects/projects', data);
    return response.data;
  },

  updateProject: async (id: number, data: Partial<ProjectRequest>) => {
    const response = await api.put(`/api/projects/projects/${id}`, data);
    return response.data;
  },

  deleteProject: async (id: number) => {
    const response = await api.delete(`/api/projects/projects/${id}`);
    return response.data;
  },

  addMember: async (projectId: number, userId: number, role: string) => {
    const response = await api.post(`/api/projects/projects/${projectId}/members`, { userId, role });
    return response.data;
  },

  removeMember: async (projectId: number, userId: number) => {
    const response = await api.delete(`/api/projects/projects/${projectId}/members/${userId}`);
    return response.data;
  },

  getProjectMembers: async (projectId: number) => {
    const response = await api.get(`/api/projects/projects/${projectId}/members`);
    return response.data;
  }
};