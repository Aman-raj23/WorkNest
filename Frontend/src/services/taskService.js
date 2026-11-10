import api from './api';

export const getTasks = async () => {
  const res = await api.get('/tasks');
  return res.data?.data?.tasks || [];
};

export const createTask = async (taskData) => {
  const res = await api.post('/tasks', taskData);
  return res.data?.data?.task;
};

export const updateTask = async (id, taskData) => {
  const res = await api.put(`/tasks/${id}`, taskData);
  return res.data?.data?.task;
};

export const deleteTask = async (id) => {
  const res = await api.delete(`/tasks/${id}`);
  return res.data;
};
