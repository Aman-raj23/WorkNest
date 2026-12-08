import express from 'express';
import {
  getNotifications,
  markNotificationRead,
  markAllRead,
  acceptProjectInvitation,
  declineProjectInvitation,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/', getNotifications);
router.put('/read-all', markAllRead);
router.put('/:id/read', markNotificationRead);
router.post('/:id/accept', acceptProjectInvitation);
router.post('/:id/decline', declineProjectInvitation);

export default router;
