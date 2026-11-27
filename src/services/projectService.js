const Project = require('../models/Project');
const Clip = require('../models/Clip');
const ProcessingJob = require('../models/ProcessingJob');
const ApiError = require('../utils/ApiError');
const storageService = require('./storageService');
const videoService = require('./videoService');

class ProjectService {
  /**
   * Create a new project (Upload or URL)
   */
  async createProject({ userId, title, file, sourceType = 'upload', videoUrl }) {
    let videoSource;
    let fileSize = 0;
    let mimeType = '';
    let duration = 0;
    let metadata = {};

    if (sourceType === 'upload') {
      if (!file) {
        throw new ApiError(400, 'Video file is required for upload source type');
      }
      videoSource = file.path;
      fileSize = file.size;
      mimeType = file.mimetype;

      // Probe duration and stream metadata
      const probe = await videoService.probeVideo(file.path);
      duration = probe.duration;
      metadata = {
        width: probe.width,
        height: probe.height,
        codec: probe.codec
      };
    } else if (sourceType === 'url') {
      if (!videoUrl) {
        throw new ApiError(400, 'Video URL is required for url source type');
      }
      videoSource = videoUrl.trim();
    } else {
      throw new ApiError(400, 'Invalid source type');
    }

    const project = await Project.create({
      userId,
      title: title.trim(),
      originalVideo: videoSource,
      sourceUrl: sourceType === 'url' ? videoSource : '',
      sourceType,
      fileSize,
      mimeType,
      duration,
      metadata,
      status: 'created'
    });

    return project;
  }

  /**
   * Get all projects for an authenticated user with pagination
   */
  async getUserProjects(userId, { page = 1, limit = 10 } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [projects, total] = await Promise.all([
      Project.find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Project.countDocuments({ userId })
    ]);

    return {
      projects,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    };
  }

  /**
   * Get single project by ID with clips and active job
   */
  async getProjectById(projectId, userId) {
    const project = await Project.findOne({ _id: projectId, userId });
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    const [clips, latestJob] = await Promise.all([
      Clip.find({ projectId: project._id, userId }).sort({ startTime: 1 }),
      ProcessingJob.findOne({ projectId: project._id, userId }).sort({ createdAt: -1 })
    ]);

    return {
      project,
      clips,
      latestJob
    };
  }

  /**
   * Delete a project, its clips, associated jobs, and uploaded file
   */
  async deleteProject(projectId, userId) {
    const project = await Project.findOne({ _id: projectId, userId });
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    // Delete local video file if it was uploaded
    if (project.sourceType === 'upload' && project.originalVideo) {
      await storageService.deleteFile(project.originalVideo);
    }

    // Delete generated clips and processed files
    const clips = await Clip.find({ projectId: project._id });
    for (const clip of clips) {
      if (clip.processedPath) {
        await storageService.deleteFile(clip.processedPath);
      }
    }

    await Promise.all([
      Project.deleteOne({ _id: project._id }),
      Clip.deleteMany({ projectId: project._id }),
      ProcessingJob.deleteMany({ projectId: project._id })
    ]);

    return { message: 'Project and all associated assets deleted successfully' };
  }

  /**
   * Get user dashboard statistics
   */
  async getDashboardStats(userId) {
    const [totalProjects, totalClips, recentProjects, activeJobs] = await Promise.all([
      Project.countDocuments({ userId }),
      Clip.countDocuments({ userId }),
      Project.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
      ProcessingJob.find({ userId, status: { $in: ['pending', 'processing'] } })
        .sort({ createdAt: -1 })
        .populate('projectId', 'title')
        .lean()
    ]);

    return {
      stats: {
        totalProjects,
        totalClips,
        activeJobsCount: activeJobs.length
      },
      recentProjects,
      activeJobs
    };
  }
}

module.exports = new ProjectService();

