import api from './api';

export const generateAIProjectPlan = async (goal, techStack = 'MERN Stack') => {
  const res = await api.post('/ai/plan', { goal, techStack });
  return res.data?.data?.plan;
};

export const decomposeTaskWithAI = async (title, context = '') => {
  const res = await api.post('/ai/breakdown', { title, context });
  return res.data?.data?.subtasks || [];
};

export const predictSprintRiskWithAI = async (sprintData = {}) => {
  const res = await api.post('/ai/risk-analysis', sprintData);
  return res.data?.data?.riskAnalysis;
};

export const askCopilotWithAI = async (prompt, context = '') => {
  const res = await api.post('/ai/copilot', { prompt, context });
  return res.data?.data?.reply;
};
