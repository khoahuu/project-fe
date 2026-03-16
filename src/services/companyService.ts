import axios from 'axios';

const COMPANY_API_URL = 'http://localhost:8082/api/companies';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` })
  };
};

export interface CompanyRequest {
  name: string;
  description?: string;
  address?: string;
  phone?: string;
  email?: string;
}

export const companyService = {
  getCompanies: async (userId?: number) => {
    const url = userId ? `${COMPANY_API_URL}?userId=${userId}` : COMPANY_API_URL;
    const response = await axios.get(url, { headers: getAuthHeaders(), timeout: 3000 });
    return response.data;
  },

  getCompany: async (id: number) => {
    const response = await axios.get(`${COMPANY_API_URL}/${id}`, { headers: getAuthHeaders() });
    return response.data;
  },

  createCompany: async (data: CompanyRequest & { userId: number }) => {
    const response = await axios.post(COMPANY_API_URL, data, { headers: getAuthHeaders() });
    return response.data;
  },

  updateCompany: async (id: number, data: Partial<CompanyRequest> & Record<string, any>) => {
    const response = await axios.put(`${COMPANY_API_URL}/${id}`, data, { headers: getAuthHeaders() });
    return response.data;
  },

  deleteCompany: async (id: number, userId: number) => {
    const response = await axios.delete(`${COMPANY_API_URL}/${id}?userId=${userId}`, { headers: getAuthHeaders() });
    return response.data;
  },

  addUser: async (companyId: number, userId: number, role: string) => {
    const response = await axios.post(`${COMPANY_API_URL}/${companyId}/users`, { userId, role }, { headers: getAuthHeaders() });
    return response.data;
  },

  removeUser: async (companyId: number, userId: number) => {
    const response = await axios.delete(`${COMPANY_API_URL}/${companyId}/users/${userId}`, { headers: getAuthHeaders() });
    return response.data;
  }
};