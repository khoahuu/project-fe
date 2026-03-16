import { userApi } from './userApi';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  type: string;
  userId: number;
  email: string;
  fullName: string;
}

export const userService = {
  login: async (data: LoginRequest): Promise<AuthResponse> => {
    console.log('Login request:', data);
    const response = await userApi.post('/api/auth/login', data);
    console.log('Login response:', response.data);
    return response.data;
  },

  register: async (data: RegisterRequest): Promise<AuthResponse> => {
    console.log('Register request:', data);
    const response = await userApi.post('/api/auth/register', data);
    console.log('Register response:', response.data);
    return response.data;
  }
};