const { errorResponse } = require('../utils/apiResponse');

/**
 * Role-Based Access Control (RBAC) Middleware
 * Restricts access to specified roles
 * @param  {...string} roles - Permitted roles (e.g. 'Admin')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 401, 'Unauthorized: User not authenticated');
    }

    if (!roles.includes(req.user.role)) {
      return errorResponse(
        res,
        403,
        `Access Forbidden: Role '${req.user.role}' is not authorized to perform this action`
      );
    }

    next();
  };
};

module.exports = authorize;
