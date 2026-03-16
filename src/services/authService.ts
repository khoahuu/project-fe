import { userApi } from './userApi';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  company?: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    company?: string;
    role?: string;
    phone?: string;
  };
}

export const authService = {
  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const response = await userApi.post('/auth/login', data);
    return response.data;
  },

  register: async (data: RegisterRequest): Promise<AuthResponse> => {
    const response = await userApi.post('/auth/register', data);
    return response.data;
  },

  getCurrentUser: async () => {
    const response = await userApi.get('/users/me');
    return response.data;
  },

  updateProfile: async (data: any) => {
    const response = await userApi.put('/users/me', data);
    return response.data;
  }
};