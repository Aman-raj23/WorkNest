import Task from '../models/Task.js';
import Project from '../models/Project.js';
import User from '../models/User.js';
import { MANAGER_ROLES } from '../middleware/auth.js';
import { getAccessibleProjects, isProjectMember, userProjectFilter } from '../utils/access.js';
import { sendSuccess, sendError } from '../utils/response.js';

const syncProjectProgress = async (projectId) => {
  try {
    if (!projectId) return;
    const tasks = await Task.find({ project: projectId }).select('status');
    const progress =
      tasks.length === 0
        ? 0
        : Math.round((tasks.filter((t) => t.status === 'Completed').length / tasks.length) * 100);
    await Project.findByIdAndUpdate(projectId, { progress });
  } catch (err) {
    console.warn('[Project Progress Sync] Skipped:', err.message);
  }
};

const canAccessTask = async (task, userId) => {
  const uid = userId.toString();
  if (task.createdBy && task.createdBy.toString() === uid) return true;
  if (task.assigneeUser && task.assigneeUser.toString() === uid) return true;
  if (task.project) {
    const project = await Project.findById(task.project).select('owner team');
    return isProjectMember(project, uid);
  }
  return false;
};

export const getTasks = async (req, res, next) => {
  try {
    const accessibleProjects = await getAccessibleProjects(req.user.id);
    const projectIds = accessibleProjects.map((p) => p._id);

    const tasks = await Task.find({
      $or: [
        { project: { $in: projectIds } },
        { assigneeUser: req.user.id },
        { createdBy: req.user.id },
      ],
    })
      .populate('assigneeUser', 'name email role avatar')
      .sort({ order: 1, createdAt: -1 });

    return sendSuccess(res, 200, 'Tasks retrieved successfully', { tasks });
  } catch (error) {
    next(error);
  }
};

export const createTask = async (req, res, next) => {
  try {
    const {
      title,
      description,
      project,
      projectName,
      status,
      priority,
      assignee,
      assigneeUser,
      dueDate,
    } = req.body;

    // Resolve and verify project membership
    let targetProject = null;
    if (project) {
      targetProject = await Project.findById(project);
      if (!targetProject) {
        return sendError(res, 404, 'Selected project not found');
      }
      if (!isProjectMember(targetProject, req.user.id)) {
        return sendError(res, 403, 'Access denied: You are not a member of this project');
      }
    } else if (projectName && projectName !== 'General') {
      targetProject = await Project.findOne({
        title: projectName,
        ...userProjectFilter(req.user.id),
      });
      if (!targetProject) {
        return sendError(
          res,
          403,
          'Access denied: You can only add tasks to projects you belong to'
        );
      }
    }

    let resolvedAssignee = assignee || 'Unassigned';
    let resolvedAssigneeId = assigneeUser || null;

    if (assigneeUser) {
      const assignedUser = await User.findById(assigneeUser).select('name');
      if (!assignedUser) {
        return sendError(res, 404, 'Selected assignee user not found');
      }
      if (targetProject && !isProjectMember(targetProject, assignedUser._id)) {
        return sendError(
          res,
          400,
          'Selected user must be added to this project team before assigning tasks to them'
        );
      }
      resolvedAssignee = assignedUser.name;
      resolvedAssigneeId = assignedUser._id;
    }

    const created = await Task.create({
      title,
      description,
      project: targetProject ? targetProject._id : null,
      projectName: targetProject ? targetProject.title : projectName || 'General',
      status: status || 'To Do',
      priority: priority || 'Medium',
      assignee: resolvedAssignee,
      assigneeUser: resolvedAssigneeId,
      createdBy: req.user.id,
      dueDate: dueDate || 'Today',
    });

    if (targetProject) {
      await syncProjectProgress(targetProject._id);
    }

    const task = await Task.findById(created._id).populate(
      'assigneeUser',
      'name email role avatar'
    );

    return sendSuccess(res, 201, 'Task created successfully', { task });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const existingTask = await Task.findById(req.params.id);
    if (!existingTask) {
      return sendError(res, 404, 'Task not found');
    }

    const hasAccess = await canAccessTask(existingTask, req.user.id);
    if (!hasAccess) {
      return sendError(res, 403, 'Access denied: You do not have access to this task');
    }

    const isManager = MANAGER_ROLES.includes(req.user?.role);
    const updates = { ...req.body };

    if (!isManager) {
      const nonStatusKeys = Object.keys(updates).filter((k) => k !== 'status');
      if (nonStatusKeys.length > 0) {
        return sendError(
          res,
          403,
          'Forbidden: Only Project Lead, Product Owner, or Admin can reassign or edit task details. You can update task status.'
        );
      }
    }

    if (Object.prototype.hasOwnProperty.call(updates, 'assigneeUser')) {
      if (updates.assigneeUser) {
        const assignedUser = await User.findById(updates.assigneeUser).select('name');
        if (!assignedUser) {
          return sendError(res, 404, 'Selected assignee user not found');
        }
        if (existingTask.project) {
          const proj = await Project.findById(existingTask.project).select('owner team');
          if (proj && !isProjectMember(proj, assignedUser._id)) {
            return sendError(
              res,
              400,
              'Selected user must be added to this project team before assigning tasks to them'
            );
          }
        }
        updates.assignee = assignedUser.name;
        updates.assigneeUser = assignedUser._id;
      } else {
        updates.assigneeUser = null;
        if (!updates.assignee) updates.assignee = 'Unassigned';
      }
    }

    const task = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('assigneeUser', 'name email role avatar');

    await syncProjectProgress(task.project);

    return sendSuccess(res, 200, 'Task updated successfully', { task });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const existingTask = await Task.findById(req.params.id);
    if (!existingTask) {
      return sendError(res, 404, 'Task not found');
    }

    const hasAccess = await canAccessTask(existingTask, req.user.id);
    if (!hasAccess) {
      return sendError(res, 403, 'Access denied: You do not have permission to delete this task');
    }

    await Task.findByIdAndDelete(req.params.id);
    await syncProjectProgress(existingTask.project);
    return sendSuccess(res, 200, 'Task deleted successfully');
  } catch (error) {
    next(error);
  }
};
