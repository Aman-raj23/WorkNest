import api from './api';

export const getProjects = async () => {
  const res = await api.get('/projects');
  return res.data?.data?.projects || [];
};

export const getProjectById = async (id) => {
  const res = await api.get(`/projects/${id}`);
  return res.data?.data?.project || null;
};

export const getProjectDetails = async (id) => {
  const res = await api.get(`/projects/${id}`);
  return {
    project: res.data?.data?.project || null,
    pendingInvitations: res.data?.data?.pendingInvitations || [],
  };
};

export const createProject = async (projectData) => {
  const res = await api.post('/projects', projectData);
  return res.data?.data?.project;
};

export const updateProject = async (id, projectData) => {
  const res = await api.put(`/projects/${id}`, projectData);
  return res.data?.data?.project;
};

export const deleteProject = async (id) => {
  const res = await api.delete(`/projects/${id}`);
  return res.data;
};

export const addProjectMember = async (projectId, userIdOrEmail) => {
  const payload =
    typeof userIdOrEmail === 'object'
      ? userIdOrEmail
      : userIdOrEmail.includes('@')
      ? { email: userIdOrEmail }
      : { userId: userIdOrEmail };
  const res = await api.post(`/projects/${projectId}/members`, payload);
  return {
    message: res.data?.message,
    project: res.data?.data?.project,
    pendingInvitations: res.data?.data?.pendingInvitations || [],
  };
};

export const removeProjectMember = async (projectId, userId) => {
  const res = await api.delete(`/projects/${projectId}/members/${userId}`);
  return res.data?.data?.project;
};
