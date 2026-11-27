const express = require('express');
const router = express.Router();
const {
  getClipById,
  updateClip,
  regenerateClip,
  downloadClip,
  deleteClip,
  updateInternalClipRender
} = require('../controllers/clipController');
const { protect } = require('../middleware/authMiddleware');

// Internal microservice callback
router.patch('/:clipId/internal-rendered', updateInternalClipRender);

// Client endpoints require authentication
router.use(protect);

router.route('/:clipId')
  .get(getClipById)
  .patch(updateClip)
  .delete(deleteClip);

router.post('/:clipId/regenerate', regenerateClip);
router.get('/:clipId/download', downloadClip);

module.exports = router;

