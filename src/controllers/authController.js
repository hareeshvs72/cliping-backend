const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const authService = require('../services/authService');
const { validateRegister, validateLogin } = require('../validators/authValidator');
const ApiError = require('../utils/ApiError');

/**
 * Register new user
 * POST /api/v1/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { isValid, errors } = validateRegister(req.body);
  if (!isValid) {
    throw new ApiError(400, 'Validation failed', errors);
  }

  const { name, email, password } = req.body;
  const result = await authService.register({ name, email, password });

  return res.status(201).json(new ApiResponse(201, result, 'User registered successfully'));
});

/**
 * Login user
 * POST /api/v1/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { isValid, errors } = validateLogin(req.body);
  if (!isValid) {
    throw new ApiError(400, 'Validation failed', errors);
  }

  const { email, password } = req.body;
  const result = await authService.login({ email, password });

  return res.status(200).json(new ApiResponse(200, result, 'Logged in successfully'));
});

/**
 * Logout user
 * POST /api/v1/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  // Stateless JWT: Instruct client to drop token
  return res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
});

/**
 * Get current authenticated user profile
 * GET /api/v1/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  const profile = await authService.getProfile(req.user._id);
  return res.status(200).json(new ApiResponse(200, profile, 'User profile fetched successfully'));
});

module.exports = {
  register,
  login,
  logout,
  getMe
};

