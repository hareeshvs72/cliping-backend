const ProcessingJob = require('../models/ProcessingJob');
const Project = require('../models/Project');
const Clip = require('../models/Clip');
const ApiError = require('../utils/ApiError');
const aiService = require('./aiService');

class ProcessingService {
  /**
   * Start processing a project
   */
  async startJob(projectId, userId) {
    const project = await Project.findOne({ _id: projectId, userId });
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    if (project.status === 'processing') {
      throw new ApiError(400, 'A processing job is already running for this project');
    }

    // Create a new ProcessingJob
    const job = await ProcessingJob.create({
      projectId: project._id,
      userId,
      status: 'pending',
      progress: 0,
      currentStep: 'Initializing AI processing pipeline',
      startedAt: new Date()
    });

    project.status = 'processing';
    await project.save();

    // Trigger AI service asynchronously - pass original URL if URL source type, or local path
    const videoSource = project.sourceType === 'url' && project.sourceUrl ? project.sourceUrl : project.originalVideo;
    aiService
      .submitProcessingJob({
        jobId: job._id,
        projectId: project._id,
        videoPath: videoSource
      })
      .catch(async (err) => {
        console.warn(`[ProcessingService] Python AI service not reachable: ${err.message}. Local job marked pending/queued.`);
      });

    return job;
  }

  /**
   * Retrieve a processing job by ID with ownership check
   */
  async getJobById(jobId, userId) {
    const job = await ProcessingJob.findOne({ _id: jobId, userId });
    if (!job) {
      throw new ApiError(404, 'Processing job not found');
    }
    return job;
  }

  /**
   * Update job status from internal service
   */
  async updateJobStatus(jobId, { status, progress, currentStep, errorMessage, localVideoPath }) {
    const updates = {};
    if (status !== undefined) updates.status = status;
    if (progress !== undefined) updates.progress = progress;
    if (currentStep !== undefined) updates.currentStep = currentStep;
    if (errorMessage !== undefined) updates.errorMessage = errorMessage;
    if (status === 'completed' || status === 'failed') updates.completedAt = new Date();

    const job = await ProcessingJob.findByIdAndUpdate(jobId, updates, { new: true });
    if (!job) {
      throw new ApiError(404, 'Job not found');
    }

    if (localVideoPath) {
      await Project.findByIdAndUpdate(job.projectId, { localVideoPath });
    }

    if (status === 'completed') {
      await Project.findByIdAndUpdate(job.projectId, { status: 'completed' });
    } else if (status === 'failed') {
      await Project.findByIdAndUpdate(job.projectId, { status: 'failed' });
    }
    return job;
  }

  /**
   * Save AI suggested clips
   */
  async saveSuggestedClips(jobId, projectId, clipsList) {
    const job = await ProcessingJob.findById(jobId);
    if (!job) {
      throw new ApiError(404, 'Job not found');
    }

    const createdClips = [];
    for (const c of clipsList) {
      const clip = await Clip.create({
        projectId: job.projectId,
        userId: job.userId,
        title: c.title,
        description: c.description || '',
        startTime: c.start_time !== undefined ? c.start_time : c.startTime,
        endTime: c.end_time !== undefined ? c.end_time : c.endTime,
        highlightScore: c.highlight_score !== undefined ? c.highlight_score : (c.highlightScore || 80),
        aspectRatio: c.aspect_ratio || c.aspectRatio || '9:16',
        subtitles: c.subtitles || [],
        status: 'suggested'
      });
      createdClips.push(clip);
    }

    return createdClips;
  }

  /**
   * Cancel an ongoing processing job
   */
  async cancelJob(jobId, userId) {
    const job = await ProcessingJob.findOne({ _id: jobId, userId });
    if (!job) {
      throw new ApiError(404, 'Processing job not found');
    }

    if (['completed', 'failed', 'cancelled'].includes(job.status)) {
      throw new ApiError(400, `Cannot cancel job in '${job.status}' state`);
    }

    job.status = 'cancelled';
    job.currentStep = 'Cancelled by user';
    job.completedAt = new Date();
    await job.save();

    await Project.findByIdAndUpdate(job.projectId, { status: 'created' });

    return job;
  }
}

module.exports = new ProcessingService();

