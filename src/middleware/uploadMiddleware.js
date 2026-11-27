const multer = require('multer');
const upload = require('../config/multer');
const ApiError = require('../utils/ApiError');
const { MAX_FILE_SIZE_MB } = require('../config/environment');

const uploadVideo = (fieldName = 'video') => {
  const multerUpload = upload.single(fieldName);

  return (req, res, next) => {
    multerUpload(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new ApiError(400, `Video file exceeds maximum allowed size of ${MAX_FILE_SIZE_MB}MB`));
        }
        return next(new ApiError(400, `Upload error: ${err.message}`));
      } else if (err) {
        return next(err);
      }
      next();
    });
  };
};

module.exports = { uploadVideo };

