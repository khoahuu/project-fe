import axios from 'axios';

const NOTIFICATION_API = axios.create({
  baseURL: 'http://localhost:8080',
  headers: { 'Content-Type': 'application/json' }
});

NOTIFICATION_API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export interface Notification {
  id: number;
  userId: number;
  title: string;
  content: string;
  channel: string;
  status: string;
  read: boolean;
  scheduledAt: string | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const notificationApi = {
  getUserNotifications: (userId: number) => 
    NOTIFICATION_API.get<Notification[]>(`/api/notifications/api/notifications/user/${userId}`),
  
  getUnreadCount: (userId: number) => 
    NOTIFICATION_API.get<{ unreadCount: number }>(`/api/notifications/api/notifications/user/${userId}/unread-count`),
  
  markAsRead: (id: number) => 
    NOTIFICATION_API.post<Notification>(`/api/notifications/api/notifications/${id}/read`),
  
  deleteNotification: (id: number) => 
    NOTIFICATION_API.delete(`/api/notifications/api/notifications/${id}`)
};
