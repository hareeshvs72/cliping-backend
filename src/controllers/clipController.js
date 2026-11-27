const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const Clip = require('../models/Clip');
const Project = require('../models/Project');
const fs = require('fs');
const path = require('path');
const storageService = require('../services/storageService');
const aiService = require('../services/aiService');

/**
 * Get all clips for a project
 * GET /api/v1/projects/:id/clips
 */
const getProjectClips = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const clips = await Clip.find({ projectId: project._id, userId: req.user._id }).sort({ startTime: 1 });
  return res.status(200).json(new ApiResponse(200, clips, 'Clips retrieved successfully'));
});

/**
 * Get single clip by ID
 * GET /api/v1/clips/:clipId
 */
const getClipById = asyncHandler(async (req, res) => {
  const clip = await Clip.findOne({ _id: req.params.clipId, userId: req.user._id });
  if (!clip) {
    throw new ApiError(404, 'Clip not found');
  }
  return res.status(200).json(new ApiResponse(200, clip, 'Clip details retrieved successfully'));
});

/**
 * Update clip details / timing / captionSettings
 * PATCH /api/v1/clips/:clipId
 */
const updateClip = asyncHandler(async (req, res) => {
  const clip = await Clip.findOne({ _id: req.params.clipId, userId: req.user._id });
  if (!clip) {
    throw new ApiError(404, 'Clip not found');
  }

  const { title, description, startTime, endTime, aspectRatio, captionSettings, subtitles } = req.body;

  if (title !== undefined) clip.title = title;
  if (description !== undefined) clip.description = description;
  if (startTime !== undefined) clip.startTime = Math.max(0, parseFloat(startTime));
  if (endTime !== undefined) clip.endTime = Math.max(clip.startTime + 1, parseFloat(endTime));
  if (aspectRatio !== undefined) clip.aspectRatio = aspectRatio;
  if (captionSettings !== undefined) clip.captionSettings = { ...clip.captionSettings, ...captionSettings };
  if (subtitles !== undefined) clip.subtitles = subtitles;

  await clip.save();
  return res.status(200).json(new ApiResponse(200, clip, 'Clip updated successfully'));
});

/**
 * Regenerate clip rendering
 * POST /api/v1/clips/:clipId/regenerate
 */
const regenerateClip = asyncHandler(async (req, res) => {
  const clip = await Clip.findOne({ _id: req.params.clipId, userId: req.user._id });
  if (!clip) {
    throw new ApiError(404, 'Clip not found');
  }

  const project = await Project.findById(clip.projectId);
  if (!project) {
    throw new ApiError(404, 'Associated project not found');
  }

  clip.status = 'rendering';
  await clip.save();

  // Trigger render asynchronously via aiService
  aiService
    .renderClip({
      clipId: clip._id,
      videoPath: project.localVideoPath || project.originalVideo,
      startTime: clip.startTime,
      endTime: clip.endTime,
      aspectRatio: clip.aspectRatio,
      captionSettings: clip.captionSettings,
      subtitles: clip.subtitles
    })
    .catch((err) => {
      console.warn(`[ClipController] Python clip render not reachable: ${err.message}`);
    });

  return res.status(202).json(new ApiResponse(202, clip, 'Clip regeneration queued'));
});

/**
 * Download finished clip
 * GET /api/v1/clips/:clipId/download
 */
const downloadClip = asyncHandler(async (req, res) => {
  const clip = await Clip.findOne({ _id: req.params.clipId, userId: req.user._id });
  if (!clip) {
    throw new ApiError(404, 'Clip not found');
  }

  const targetPath = clip.processedPath || clip.originalPath;
  if (!targetPath || !fs.existsSync(targetPath)) {
    throw new ApiError(404, 'Clip video file is not yet rendered or available for download');
  }

  const filename = `${clip.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.mp4`;
  return res.download(targetPath, filename);
});

/**
 * Delete a clip
 * DELETE /api/v1/clips/:clipId
 */
const deleteClip = asyncHandler(async (req, res) => {
  const clip = await Clip.findOne({ _id: req.params.clipId, userId: req.user._id });
  if (!clip) {
    throw new ApiError(404, 'Clip not found');
  }

  if (clip.processedPath) {
    await storageService.deleteFile(clip.processedPath);
  }

  await Clip.deleteOne({ _id: clip._id });
  return res.status(200).json(new ApiResponse(200, null, 'Clip deleted successfully'));
});

/**
 * Internal callback to update rendered clip path
 * PATCH /api/v1/clips/:clipId/internal-rendered
 */
const updateInternalClipRender = asyncHandler(async (req, res) => {
  const secret = req.headers['x-service-secret'];
  const { INTERNAL_SERVICE_SECRET } = require('../config/environment');
  if (!secret || secret !== INTERNAL_SERVICE_SECRET) {
    throw new ApiError(403, 'Forbidden: Invalid service secret');
  }

  const { processedPath } = req.body;
  const clip = await Clip.findByIdAndUpdate(
    req.params.clipId,
    {
      processedPath,
      status: 'ready'
    },
    { new: true }
  );

  if (!clip) {
    throw new ApiError(404, 'Clip not found');
  }

  return res.status(200).json(new ApiResponse(200, clip, 'Clip rendering updated'));
});

module.exports = {
  getProjectClips,
  getClipById,
  updateClip,
  regenerateClip,
  downloadClip,
  deleteClip,
  updateInternalClipRender
};

