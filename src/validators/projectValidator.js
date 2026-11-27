const { URL } = require('url');

const validateCreateProject = (data, file) => {
  const errors = [];
  const { title, sourceType, videoUrl } = data;

  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    errors.push('Project title is required');
  } else if (title.trim().length > 120) {
    errors.push('Project title cannot exceed 120 characters');
  }

  if (sourceType === 'url') {
    if (!videoUrl || typeof videoUrl !== 'string') {
      errors.push('A valid video URL is required when sourceType is url');
    } else {
      try {
        const parsed = new URL(videoUrl);
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          errors.push('Only HTTP and HTTPS URLs are allowed');
        }

        const hostname = parsed.hostname.toLowerCase();
        // Prevent SSRF: block local loopback, link-local, private IP ranges
        const isLocalOrPrivate =
          hostname === 'localhost' ||
          hostname === '127.0.0.1' ||
          hostname === '0.0.0.0' ||
          hostname.startsWith('10.') ||
          hostname.startsWith('192.168.') ||
          hostname.startsWith('169.254.') ||
          hostname.endsWith('.local') ||
          hostname.endsWith('.internal');

        if (isLocalOrPrivate) {
          errors.push('Internal, localhost, or private network URLs are prohibited');
        }
      } catch (err) {
        errors.push('Invalid video URL format');
      }
    }
  } else {
    // sourceType is 'upload'
    if (!file) {
      errors.push('A video file must be uploaded');
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

module.exports = {
  validateCreateProject
};

