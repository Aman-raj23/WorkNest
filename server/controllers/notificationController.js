import Notification from '../models/Notification.js';
import Project from '../models/Project.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ recipient: req.user.id })
      .populate('invitedBy', 'name email role avatar')
      .populate('project', 'title category')
      .sort({ createdAt: -1 })
      .limit(30);

    return sendSuccess(res, 200, 'Notifications retrieved successfully', { notifications });
  } catch (error) {
    next(error);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user.id },
      { read: true },
      { new: true }
    );
    if (!notification) {
      return sendError(res, 404, 'Notification not found');
    }
    return sendSuccess(res, 200, 'Notification marked as read', { notification });
  } catch (error) {
    next(error);
  }
};

export const markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user.id, read: false },
      { read: true }
    );
    return sendSuccess(res, 200, 'All notifications marked as read');
  } catch (error) {
    next(error);
  }
};

export const acceptProjectInvitation = async (req, res, next) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user.id,
    });

    if (!notification || notification.type !== 'invitation') {
      return sendError(res, 404, 'Invitation notification not found');
    }

    if (notification.inviteStatus !== 'pending') {
      return sendError(
        res,
        400,
        `This invitation has already been ${notification.inviteStatus}`
      );
    }

    const project = await Project.findByIdAndUpdate(
      notification.project,
      { $addToSet: { team: req.user.id } },
      { new: true }
    );

    if (!project) {
      notification.inviteStatus = 'declined';
      notification.read = true;
      await notification.save();
      return sendError(res, 404, 'This project no longer exists');
    }

    notification.inviteStatus = 'accepted';
    notification.read = true;
    await notification.save();

    // Notify the inviter that the member accepted
    if (notification.invitedBy) {
      await Notification.create({
        recipient: notification.invitedBy,
        project: project._id,
        title: 'Invitation Accepted',
        description: `${req.user.name} (${req.user.role}) accepted your invitation and joined "${project.title}".`,
        type: 'success',
      });
    }

    return sendSuccess(res, 200, `You have joined "${project.title}"!`, {
      notification,
      project,
    });
  } catch (error) {
    next(error);
  }
};

export const declineProjectInvitation = async (req, res, next) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user.id,
    }).populate('project', 'title');

    if (!notification || notification.type !== 'invitation') {
      return sendError(res, 404, 'Invitation notification not found');
    }

    if (notification.inviteStatus !== 'pending') {
      return sendError(
        res,
        400,
        `This invitation has already been ${notification.inviteStatus}`
      );
    }

    notification.inviteStatus = 'declined';
    notification.read = true;
    await notification.save();

    if (notification.invitedBy) {
      await Notification.create({
        recipient: notification.invitedBy,
        project: notification.project?._id || notification.project,
        title: 'Invitation Declined',
        description: `${req.user.name} declined your invitation to "${notification.project?.title || 'a project'}".`,
        type: 'warning',
      });
    }

    return sendSuccess(res, 200, 'Invitation declined', { notification });
  } catch (error) {
    next(error);
  }
};
