/**
 * middleware/roleMiddleware.js
 * Role-based access control guards.
 * Always use AFTER authenticate middleware.
 *
 * Usage in routes:
 *   router.get('/admin/users', authenticate, requireAdmin, controller)
 *   router.get('/any-user',    authenticate, requireUser,  controller)
 */

const { forbidden } = require('../utils/apiResponse');

/**
 * requireRole
 * Factory function — returns middleware that checks for one of the allowed roles.
 * @param {...string} roles - Allowed roles (e.g., 'admin', 'super_admin')
 */
const requireRole = (...roles) => (req, res, next) => {
  if (!req.profile) {
    return forbidden(res, 'Access denied. Authentication required.');
  }

  if (!roles.includes(req.profile.role)) {
    return forbidden(
      res,
      `Access denied. Required role: [${roles.join(', ')}]. Your role: ${req.profile.role}.`
    );
  }

  next();
};

/**
 * requireAdmin
 * Allows both 'admin' and 'super_admin' roles.
 */
const requireAdmin = requireRole('admin', 'super_admin');

/**
 * requireSuperAdmin
 * Allows only 'super_admin' role (for destructive or highly privileged actions).
 */
const requireSuperAdmin = requireRole('super_admin');

/**
 * requireUser
 * Allows any authenticated user (user, admin, super_admin).
 * Useful for routes that need authentication but no specific role.
 */
const requireUser = requireRole('user', 'admin', 'super_admin');

/**
 * requireOwnerOrAdmin
 * Allows access if the authenticated user owns the resource OR is an admin.
 * Expects the resource's user_id to be passed as req.resourceOwnerId.
 * Set req.resourceOwnerId in the controller before calling this, or chain it manually.
 *
 * Typically used inline in controllers rather than as route middleware.
 */
const isOwnerOrAdmin = (req) => {
  const isAdmin = ['admin', 'super_admin'].includes(req.profile?.role);
  const isOwner = req.profile?.id === req.resourceOwnerId;
  return isAdmin || isOwner;
};

module.exports = {
  requireRole,
  requireAdmin,
  requireSuperAdmin,
  requireUser,
  isOwnerOrAdmin,
};
