import { notificationApi, Notification } from './notificationApi';

export type { Notification };

export interface NotificationRequest {
  userId: number;
  title: string;
  content: string;
  channel?: string;
  scheduledAt?: string;
}

export const notificationService = {
  getUserNotifications: async (userId: number): Promise<Notification[]> => {
    const response = await notificationApi.getUserNotifications(userId);
    return response.data;
  },

  getUnreadCount: async (userId: number): Promise<number> => {
    const response = await notificationApi.getUnreadCount(userId);
    return response.data.unreadCount;
  },

  markAsRead: async (notificationId: number): Promise<Notification> => {
    const response = await notificationApi.markAsRead(notificationId);
    return response.data;
  },

  deleteNotification: async (notificationId: number): Promise<void> => {
    await notificationApi.deleteNotification(notificationId);
  },

  createNotification: async (request: NotificationRequest): Promise<Notification> => {
    const response = await notificationApi.getUserNotifications(request.userId);
    return response.data[0];
  }
};