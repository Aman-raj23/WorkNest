import Project from '../models/Project.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { userProjectFilter, isProjectMember } from '../utils/access.js';
import { sendSuccess, sendError } from '../utils/response.js';

const getPendingInvitationsForProject = async (projectId) => {
  return await Notification.find({
    project: projectId,
    type: 'invitation',
    inviteStatus: 'pending',
  })
    .populate('recipient', 'name email role avatar')
    .sort({ createdAt: -1 });
};

export const getProjects = async (req, res, next) => {
  try {
    const projects = await Project.find(userProjectFilter(req.user.id))
      .populate('owner', 'name email avatar role')
      .populate('team', 'name email avatar role')
      .sort({ createdAt: -1 });
    return sendSuccess(res, 200, 'Projects retrieved successfully', { projects });
  } catch (error) {
    next(error);
  }
};

export const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email avatar role')
      .populate('team', 'name email avatar role');

    if (!project) {
      return sendError(res, 404, 'Project not found');
    }

    if (!isProjectMember(project, req.user.id)) {
      return sendError(res, 403, 'Access denied: You are not a member of this project');
    }

    const pendingInvitations = await getPendingInvitationsForProject(project._id);

    return sendSuccess(res, 200, 'Project details retrieved', {
      project,
      pendingInvitations,
    });
  } catch (error) {
    next(error);
  }
};

export const createProject = async (req, res, next) => {
  try {
    const { title, category, description, dueDate, priority, progress } = req.body;
    const creatorId = req.user.id;

    const created = await Project.create({
      title,
      category,
      description,
      dueDate,
      priority: priority || 'Medium',
      progress: progress || 0,
      owner: creatorId,
      team: [creatorId],
    });

    const project = await Project.findById(created._id)
      .populate('owner', 'name email avatar role')
      .populate('team', 'name email avatar role');

    return sendSuccess(res, 201, 'Project created successfully', { project });
  } catch (error) {
    next(error);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const existing = await Project.findById(req.params.id);
    if (!existing) {
      return sendError(res, 404, 'Project not found');
    }

    if (!isProjectMember(existing, req.user.id)) {
      return sendError(res, 403, 'Access denied: You are not a member of this project');
    }

    const { title, category, description, status, priority, progress, dueDate } = req.body;
    const updates = {};
    if (title !== undefined) updates.title = title;
    if (category !== undefined) updates.category = category;
    if (description !== undefined) updates.description = description;
    if (status !== undefined) updates.status = status;
    if (priority !== undefined) updates.priority = priority;
    if (progress !== undefined) updates.progress = progress;
    if (dueDate !== undefined) updates.dueDate = dueDate;

    const project = await Project.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
      .populate('owner', 'name email avatar role')
      .populate('team', 'name email avatar role');

    return sendSuccess(res, 200, 'Project updated successfully', { project });
  } catch (error) {
    next(error);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    const existing = await Project.findById(req.params.id);
    if (!existing) {
      return sendError(res, 404, 'Project not found');
    }

    if (!isProjectMember(existing, req.user.id)) {
      return sendError(res, 403, 'Access denied: You are not a member of this project');
    }

    await Notification.deleteMany({ project: existing._id });
    await Project.findByIdAndDelete(req.params.id);
    return sendSuccess(res, 200, 'Project deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const addProjectMember = async (req, res, next) => {
  try {
    const { userId, email } = req.body;
    if (!userId && !email) {
      return sendError(res, 400, 'Please provide a registered teammate email');
    }

    const existing = await Project.findById(req.params.id)
      .populate('owner', 'name email avatar role')
      .populate('team', 'name email avatar role');

    if (!existing) {
      return sendError(res, 404, 'Project not found');
    }

    if (!isProjectMember(existing, req.user.id)) {
      return sendError(res, 403, 'Access denied: Only project members can manage this team');
    }

    const member = userId
      ? await User.findById(userId)
      : await User.findOne({ email: email.toLowerCase().trim() });

    if (!member) {
      return sendError(
        res,
        404,
        'No account found with that email. Ask your teammate to register first.'
      );
    }

    if (isProjectMember(existing, member._id)) {
      return sendError(res, 400, `${member.name} is already a member of this project`);
    }

    const alreadyInvited = await Notification.findOne({
      project: existing._id,
      recipient: member._id,
      type: 'invitation',
      inviteStatus: 'pending',
    });

    if (alreadyInvited) {
      return sendError(res, 400, `An invitation is already pending for ${member.email}`);
    }

    const invitation = await Notification.create({
      recipient: member._id,
      invitedBy: req.user.id,
      project: existing._id,
      title: `Project Invitation: ${existing.title}`,
      description: `${req.user.name} (${req.user.role}) invited you to join "${existing.title}".`,
      type: 'invitation',
      inviteStatus: 'pending',
    });

    const pendingInvitations = await getPendingInvitationsForProject(existing._id);

    return sendSuccess(
      res,
      200,
      `Invitation sent to ${member.name} (${member.email}). They will join once they accept.`,
      {
        project: existing,
        pendingInvitations,
        invitation,
      }
    );
  } catch (error) {
    next(error);
  }
};

export const removeProjectMember = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const existing = await Project.findById(req.params.id);
    if (!existing) {
      return sendError(res, 404, 'Project not found');
    }

    if (!isProjectMember(existing, req.user.id)) {
      return sendError(res, 403, 'Access denied: Only project members can manage this team');
    }

    if (existing.owner && existing.owner.toString() === userId) {
      return sendError(res, 400, 'Project owner cannot be removed from the project');
    }

    if ((existing.team || []).length <= 1) {
      return sendError(res, 400, 'A project must have at least one team member');
    }

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { $pull: { team: userId } },
      { new: true }
    )
      .populate('owner', 'name email avatar role')
      .populate('team', 'name email avatar role');

    return sendSuccess(res, 200, 'Member removed from project team', { project });
  } catch (error) {
    next(error);
  }
};
