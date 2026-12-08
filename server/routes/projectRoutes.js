import express from 'express';
import {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
} from '../controllers/projectController.js';
import { protect, authorize, MANAGER_ROLES } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getProjects)
  .post(authorize(...MANAGER_ROLES), createProject);

router.route('/:id')
  .get(getProjectById)
  .put(authorize(...MANAGER_ROLES), updateProject)
  .delete(authorize(...MANAGER_ROLES), deleteProject);

router.post('/:id/members', authorize(...MANAGER_ROLES), addProjectMember);
router.delete('/:id/members/:userId', authorize(...MANAGER_ROLES), removeProjectMember);

export default router;
