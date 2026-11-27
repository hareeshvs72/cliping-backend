const express = require('express');
const router = express.Router();
const {
  createProject,
  getProjects,
  getProjectById,
  deleteProject,
  getDashboardStats
} = require('../controllers/projectController');
const { startProcessing } = require('../controllers/processingController');
const { getProjectClips } = require('../controllers/clipController');
const { protect } = require('../middleware/authMiddleware');
const { uploadVideo } = require('../middleware/uploadMiddleware');

// All project routes require authentication
router.use(protect);

router.get('/dashboard/stats', getDashboardStats);
router.route('/')
  .post(uploadVideo('video'), createProject)
  .get(getProjects);

router.route('/:id')
  .get(getProjectById)
  .delete(deleteProject);

// AI processing trigger for a project
router.post('/:id/process', startProcessing);

// Clips for a project
router.get('/:id/clips', getProjectClips);

module.exports = router;

