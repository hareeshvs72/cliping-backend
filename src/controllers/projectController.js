const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const projectService = require('../services/projectService');
const { validateCreateProject } = require('../validators/projectValidator');
const ApiError = require('../utils/ApiError');

/**
 * Create a new project (Upload or URL)
 * POST /api/v1/projects
 */
const createProject = asyncHandler(async (req, res) => {
  const { isValid, errors } = validateCreateProject(req.body, req.file);
  if (!isValid) {
    throw new ApiError(400, 'Validation failed', errors);
  }

  const { title, sourceType, videoUrl } = req.body;
  const project = await projectService.createProject({
    userId: req.user._id,
    title,
    file: req.file,
    sourceType,
    videoUrl
  });

  return res.status(201).json(new ApiResponse(201, project, 'Project created successfully'));
});

/**
 * Get all user projects with pagination
 * GET /api/v1/projects
 */
const getProjects = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const result = await projectService.getUserProjects(req.user._id, { page, limit });

  return res.status(200).json(new ApiResponse(200, result, 'Projects retrieved successfully'));
});

/**
 * Get single project by ID
 * GET /api/v1/projects/:id
 */
const getProjectById = asyncHandler(async (req, res) => {
  const result = await projectService.getProjectById(req.params.id, req.user._id);
  return res.status(200).json(new ApiResponse(200, result, 'Project details retrieved successfully'));
});

/**
 * Delete project by ID
 * DELETE /api/v1/projects/:id
 */
const deleteProject = asyncHandler(async (req, res) => {
  const result = await projectService.deleteProject(req.params.id, req.user._id);
  return res.status(200).json(new ApiResponse(200, result, 'Project deleted successfully'));
});

/**
 * Get dashboard stats
 * GET /api/v1/projects/dashboard/stats
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await projectService.getDashboardStats(req.user._id);
  return res.status(200).json(new ApiResponse(200, stats, 'Dashboard stats retrieved successfully'));
});

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  deleteProject,
  getDashboardStats
};

