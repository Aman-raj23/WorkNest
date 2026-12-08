import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Project from '../models/Project.js';
import { ENV } from '../config/env.js';
import { sendOtpEmail } from '../services/emailService.js';
import { userProjectFilter } from '../utils/access.js';
import { sendSuccess, sendError } from '../utils/response.js';

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_ATTEMPTS = 5;

const generateToken = (id) => {
  return jwt.sign({ id }, ENV.JWT_SECRET, {
    expiresIn: ENV.JWT_EXPIRES_IN,
  });
};

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
});

const hashOtp = (otp) => {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
};

const issueAndSendOtp = async (user, purpose) => {
  const otp = crypto.randomInt(100000, 1000000).toString();
  user.otpCodeHash = hashOtp(otp);
  user.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
  user.otpPurpose = purpose;
  user.otpAttempts = 0;
  await user.save();

  return await sendOtpEmail({
    toEmail: user.email,
    toName: user.name,
    otp,
    purpose,
  });
};

const verifyUserOtp = async (email, otp, expectedPurpose) => {
  const normalizedEmail = (email || '').toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select(
    '+otpCodeHash +otpExpiresAt +otpPurpose +otpAttempts +password'
  );

  if (!user) {
    return { error: { status: 404, message: 'No account found with this email' } };
  }

  if (!user.otpCodeHash || user.otpPurpose !== expectedPurpose || !user.otpExpiresAt) {
    return { error: { status: 400, message: 'No active OTP found. Please request a new code.' } };
  }

  if (user.otpExpiresAt.getTime() < Date.now()) {
    return { error: { status: 400, message: 'OTP has expired. Please request a new code.' } };
  }

  if ((user.otpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
    return {
      error: {
        status: 429,
        message: 'Too many invalid OTP attempts. Please request a new code.',
      },
    };
  }

  const submittedHash = hashOtp(otp);
  if (submittedHash !== user.otpCodeHash) {
    user.otpAttempts = (user.otpAttempts || 0) + 1;
    await user.save();
    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - user.otpAttempts);
    return {
      error: {
        status: 400,
        message: `Invalid OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      },
    };
  }

  return { user };
};

const clearOtpFields = (user) => {
  user.otpCodeHash = undefined;
  user.otpExpiresAt = undefined;
  user.otpPurpose = null;
  user.otpAttempts = 0;
};

const PUBLIC_ROLES = [
  'Project Lead',
  'Developer',
  'UI/UX Designer',
  'QA Engineer',
  'Product Owner',
];

export const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return sendError(res, 400, 'Please provide name, email, and password');
    }

    if (role && !PUBLIC_ROLES.includes(role)) {
      return sendError(res, 400, 'Invalid role selected for registration');
    }

    const userExists = await User.findOne({ email: email.toLowerCase().trim() });
    if (userExists) {
      return sendError(res, 400, 'User already exists with this email');
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'Developer',
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
    });

    const token = generateToken(user._id);

    return sendSuccess(res, 201, 'User registered successfully', {
      user: formatUser(user),
      token,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, 400, 'Please provide email and password');
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return sendError(res, 401, 'Invalid email or password');
    }

    const token = generateToken(user._id);

    return sendSuccess(res, 200, 'Login successful', {
      user: formatUser(user),
      token,
    });
  } catch (error) {
    next(error);
  }
};

export const sendLoginOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return sendError(res, 400, 'Please provide your email address');
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return sendError(res, 404, 'No account found with this email. Please register first.');
    }

    const emailResult = await issueAndSendOtp(user, 'login');
    return sendSuccess(
      res,
      200,
      emailResult.delivered
        ? 'Login OTP sent to your email address'
        : 'Login OTP generated (check server console in dev mode)',
      { deliveryMode: emailResult.mode }
    );
  } catch (error) {
    next(error);
  }
};

export const verifyLoginOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return sendError(res, 400, 'Please provide both email and 6-digit OTP');
    }

    const { user, error } = await verifyUserOtp(email, otp, 'login');
    if (error) {
      return sendError(res, error.status, error.message);
    }

    clearOtpFields(user);
    await user.save();

    const token = generateToken(user._id);
    return sendSuccess(res, 200, 'OTP login successful', {
      user: formatUser(user),
      token,
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return sendError(res, 400, 'Please provide your registered email address');
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return sendError(res, 404, 'No account found with this email address');
    }

    const emailResult = await issueAndSendOtp(user, 'reset');
    return sendSuccess(
      res,
      200,
      emailResult.delivered
        ? 'Password reset OTP sent to your email address'
        : 'Reset OTP generated (check server console in dev mode)',
      { deliveryMode: emailResult.mode }
    );
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return sendError(res, 400, 'Please provide email, OTP, and new password');
    }
    if (newPassword.length < 8) {
      return sendError(res, 400, 'New password must be at least 8 characters long');
    }

    const { user, error } = await verifyUserOtp(email, otp, 'reset');
    if (error) {
      return sendError(res, error.status, error.message);
    }

    user.password = newPassword;
    clearOtpFields(user);
    await user.save();

    return sendSuccess(res, 200, 'Password reset successful. You can now sign in.');
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return sendError(res, 404, 'User not found');
    }

    return sendSuccess(res, 200, 'User profile retrieved', { user });
  } catch (error) {
    next(error);
  }
};

export const getUsers = async (req, res, next) => {
  try {
    // Only return users who collaborate on at least one project with the current user (plus self)
    const projects = await Project.find(userProjectFilter(req.user.id)).select('owner team');
    const teammateIds = new Set([req.user.id.toString()]);

    for (const proj of projects) {
      if (proj.owner) teammateIds.add(proj.owner.toString());
      for (const memberId of proj.team || []) {
        teammateIds.add(memberId.toString());
      }
    }

    const users = await User.find({ _id: { $in: Array.from(teammateIds) } })
      .select('name email role avatar')
      .sort({ name: 1 });
    return sendSuccess(res, 200, 'Teammates retrieved successfully', { users });
  } catch (error) {
    next(error);
  }
};
