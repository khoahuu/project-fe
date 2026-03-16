import axios from 'axios';

const TEAM_API_URL = 'http://localhost:8082/api/teams';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` })
  };
};

export interface TeamRequest {
  name: string;
  description: string;
  companyId: number;
  color?: string;
  createdBy?: number;
}

export const teamService = {
  getTeams: async () => {
    const response = await api.get(TEAM_API_URL);
    return response.data;
  },

  getTeam: async (id: number) => {
    const response = await api.get(`${TEAM_API_URL}/${id}`);
    return response.data;
  },

  createTeam: async (data: TeamRequest) => {
    const response = await api.post(TEAM_API_URL, data);
    return response.data;
  },

  updateTeam: async (id: number, data: Partial<TeamRequest>) => {
    const response = await api.put(`${TEAM_API_URL}/${id}`, data);
    return response.data;
  },

  deleteTeam: async (id: number) => {
    const response = await api.delete(`${TEAM_API_URL}/${id}`);
    return response.data;
  },

  addMember: async (teamId: number, userId: number, role: string) => {
    const response = await api.post(`${TEAM_API_URL}/${teamId}/members`, { 
      userId, 
      role
    });
    return response.data;
  },

  removeMember: async (teamId: number, userId: number) => {
    const response = await api.delete(`${TEAM_API_URL}/${teamId}/members/${userId}`);
    return response.data;
  },

  getTeamMembers: async (teamId: number) => {
    const response = await api.get(`${TEAM_API_URL}/${teamId}/members`);
    return response.data;
  },

  joinTeam: async (inviteCode: string, userId: number, role?: string) => {
    const response = await api.post(`${TEAM_API_URL}/join`, { inviteCode, userId, role: role || 'Member' });
    return response.data;
  }
};