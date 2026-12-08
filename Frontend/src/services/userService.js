import api from './api';

export const getUsers = async () => {
  const res = await api.get('/auth/users');
  return res.data?.data?.users || [];
};
