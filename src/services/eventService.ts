import { eventApi } from './eventApi';

export interface EventRequest {
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  type: string;
  companyId: number;
}

export const eventService = {
  getEvents: async () => {
    const response = await eventApi.get('/events');
    return response.data;
  },

  getEvent: async (id: number) => {
    const response = await eventApi.get(`/events/${id}`);
    return response.data;
  },

  createEvent: async (data: EventRequest) => {
    const response = await eventApi.post('/events', data);
    return response.data;
  },

  updateEvent: async (id: number, data: Partial<EventRequest>) => {
    const response = await eventApi.put(`/events/${id}`, data);
    return response.data;
  },

  deleteEvent: async (id: number) => {
    const response = await eventApi.delete(`/events/${id}`);
    return response.data;
  },

  addParticipant: async (eventId: number, userId: number) => {
    const response = await eventApi.post(`/events/${eventId}/participants`, { userId });
    return response.data;
  },

  removeParticipant: async (eventId: number, userId: number) => {
    const response = await eventApi.delete(`/events/${eventId}/participants/${userId}`);
    return response.data;
  }
};