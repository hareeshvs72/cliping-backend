const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * Update user profile (name)
 * PATCH /api/v1/users/profile
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { name } = req.body;
  if (!name || name.trim().length < 2) {
    throw new ApiError(400, 'Name must be at least 2 characters long');
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  user.name = name.trim();
  await user.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        id: user._id,
        name: user.name,
        email: user.email
      },
      'Profile updated successfully'
    )
  );
});

module.exports = {
  updateProfile
};

