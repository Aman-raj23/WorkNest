import express from 'express';
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
} from '../controllers/taskController.js';
import { protect, authorize, MANAGER_ROLES } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getTasks)
  .post(authorize(...MANAGER_ROLES), createTask);

router.route('/:id')
  .put(updateTask)
  .delete(authorize(...MANAGER_ROLES), deleteTask);

export default router;
