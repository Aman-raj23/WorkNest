import express from 'express';
import {
  register,
  login,
  sendLoginOtp,
  verifyLoginOtp,
  forgotPassword,
  resetPassword,
  getMe,
  getUsers,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/send-login-otp', sendLoginOtp);
router.post('/verify-login-otp', verifyLoginOtp);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', protect, getMe);
router.get('/users', protect, getUsers);

export default router;
