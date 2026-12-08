import Project from '../models/Project.js';

export const userProjectFilter = (userId) => ({
  $or: [{ owner: userId }, { team: userId }],
});

export const isProjectMember = (project, userId) => {
  if (!project || !userId) return false;
  const uid = userId.toString();
  if (project.owner && (project.owner._id || project.owner).toString() === uid) {
    return true;
  }
  return (project.team || []).some((m) => (m._id || m).toString() === uid);
};

export const getAccessibleProjects = async (userId) => {
  return await Project.find(userProjectFilter(userId)).select('_id title owner team');
};
