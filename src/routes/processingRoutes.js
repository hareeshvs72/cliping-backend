const express = require('express');
const router = express.Router();
const {
  getJobStatus,
  cancelJob,
  updateInternalJobStatus,
  saveInternalClips
} = require('../controllers/processingController');
const { protect } = require('../middleware/authMiddleware');

// Internal microservice callbacks (secured with x-service-secret)
router.patch('/:jobId/internal-status', updateInternalJobStatus);
router.post('/:jobId/internal-clips', saveInternalClips);

// Client endpoints require user auth
router.use(protect);

router.get('/:jobId', getJobStatus);
router.post('/:jobId/cancel', cancelJob);

module.exports = router;

