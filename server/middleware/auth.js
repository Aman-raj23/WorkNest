import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ENV } from '../config/env.js';
import { sendError } from '../utils/response.js';

export const MANAGER_ROLES = ['Project Lead', 'Product Owner', 'Admin'];

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return sendError(res, 401, 'Unauthorized: Access token is missing');
  }

  try {
    const decoded = jwt.verify(token, ENV.JWT_SECRET);
    const user = await User.findById(decoded.id).select('name email role avatar');
    if (!user) {
      return sendError(res, 401, 'Unauthorized: User account no longer exists');
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    };
    next();
  } catch {
    return sendError(res, 401, 'Unauthorized: Invalid or expired access token');
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return sendError(
        res,
        403,
        `Forbidden: Only ${roles.join(', ')} can perform this action`
      );
    }
    next();
  };
};
