const ApiError = require('../utils/ApiError');

/**
 * Higher-order middleware to run a validator function on req.body
 */
const validate = (validatorFn) => {
  return (req, res, next) => {
    const { isValid, errors } = validatorFn(req.body);
    if (!isValid) {
      return next(new ApiError(400, 'Validation failed', errors));
    }
    next();
  };
};

module.exports = validate;

