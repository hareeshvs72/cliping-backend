const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const processingService = require('../services/processingService');

/**
 * Start AI processing for a project
 * POST /api/v1/projects/:id/process
 */
const startProcessing = asyncHandler(async (req, res) => {
  const job = await processingService.startJob(req.params.id, req.user._id);
  return res.status(202).json(new ApiResponse(202, job, 'Processing job initiated successfully'));
});

/**
 * Get processing job status
 * GET /api/v1/jobs/:jobId
 */
const getJobStatus = asyncHandler(async (req, res) => {
  const job = await processingService.getJobById(req.params.jobId, req.user._id);
  return res.status(200).json(new ApiResponse(200, job, 'Job status fetched successfully'));
});

/**
 * Cancel a processing job
 * POST /api/v1/jobs/:jobId/cancel
 */
const cancelJob = asyncHandler(async (req, res) => {
  const job = await processingService.cancelJob(req.params.jobId, req.user._id);
  return res.status(200).json(new ApiResponse(200, job, 'Job cancelled successfully'));
});

/**
 * Internal callback to update job progress from Python AI microservice
 * PATCH /api/v1/jobs/:jobId/internal-status
 */
const updateInternalJobStatus = asyncHandler(async (req, res) => {
  const secret = req.headers['x-service-secret'];
  const { INTERNAL_SERVICE_SECRET } = require('../config/environment');
  if (!secret || secret !== INTERNAL_SERVICE_SECRET) {
    throw new ApiError(403, 'Forbidden: Invalid service secret');
  }

  const { status, progress, currentStep, errorMessage, localVideoPath } = req.body;
  const job = await processingService.updateJobStatus(req.params.jobId, {
    status,
    progress,
    currentStep,
    errorMessage,
    localVideoPath
  });

  return res.status(200).json(new ApiResponse(200, job, 'Job status updated'));
});

/**
 * Internal callback to save suggested clips from Python AI microservice
 * POST /api/v1/jobs/:jobId/internal-clips
 */
const saveInternalClips = asyncHandler(async (req, res) => {
  const secret = req.headers['x-service-secret'];
  const { INTERNAL_SERVICE_SECRET } = require('../config/environment');
  if (!secret || secret !== INTERNAL_SERVICE_SECRET) {
    throw new ApiError(403, 'Forbidden: Invalid service secret');
  }

  const { clips, projectId } = req.body;
  const createdClips = await processingService.saveSuggestedClips(req.params.jobId, projectId, clips);

  return res.status(201).json(new ApiResponse(201, createdClips, 'Suggested clips saved successfully'));
});

module.exports = {
  startProcessing,
  getJobStatus,
  cancelJob,
  updateInternalJobStatus,
  saveInternalClips
};

