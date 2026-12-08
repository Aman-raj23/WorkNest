import api from './api';

export const getNotifications = async () => {
  const res = await api.get('/notifications');
  return res.data?.data?.notifications || [];
};

export const markNotificationRead = async (id) => {
  const res = await api.put(`/notifications/${id}/read`);
  return res.data?.data?.notification;
};

export const markAllNotificationsRead = async () => {
  const res = await api.put('/notifications/read-all');
  return res.data;
};

export const acceptProjectInvitation = async (id) => {
  const res = await api.post(`/notifications/${id}/accept`);
  return res.data;
};

export const declineProjectInvitation = async (id) => {
  const res = await api.post(`/notifications/${id}/decline`);
  return res.data;
};
