/**
 * routes/adminRoutes.js
 * Admin-only endpoints — all require admin or super_admin role.
 *
 * Base path: /api/admin
 */

const express = require('express');
const router  = express.Router();

const {
  getDashboardStats,
  getAllApplications,
  getApplicationDetail,
  updateApplicationStatus,
  verifyDocument,
  getAllUsers,
  getUserDetail,
  updateUserRole,
  toggleUserActive,
  getAllTickets,
  replyToTicket,
  getActivityLog,
} = require('../controllers/adminController');

const { authenticate }  = require('../middleware/authMiddleware');
const { requireAdmin }  = require('../middleware/roleMiddleware');

const {
  statusUpdateValidation,
  roleUpdateValidation,
  uuidParamValidation,
  paginationValidation,
} = require('../utils/validateInput');

// ── All admin routes require authentication + admin role ─────
router.use(authenticate);
router.use(requireAdmin);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DASHBOARD
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// GET /api/admin/dashboard
// Returns aggregate stats, charts data, recent items
router.get('/dashboard', getDashboardStats);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// APPLICATIONS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// GET /api/admin/applications
// Query: page, limit, status, search, specialty, sort_by, sort_order
router.get('/applications', paginationValidation, getAllApplications);

// GET /api/admin/applications/:id
// Full application detail with user info and documents
router.get('/applications/:id', uuidParamValidation, getApplicationDetail);

// PATCH /api/admin/applications/:id/status
// Update application status + optional admin notes / rejection reason
router.patch('/applications/:id/status', statusUpdateValidation, updateApplicationStatus);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DOCUMENTS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// PATCH /api/admin/documents/:documentId/verify
// Mark a document as verified or unverified
router.patch('/documents/:documentId/verify', verifyDocument);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// USERS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// GET /api/admin/users
// Query: page, limit, role, search
router.get('/users', paginationValidation, getAllUsers);

// GET /api/admin/users/:id
// Full user profile + their application history
router.get('/users/:id', uuidParamValidation, getUserDetail);

// PATCH /api/admin/users/:id/role
// Change a user's role (user / admin / super_admin)
router.patch('/users/:id/role', roleUpdateValidation, updateUserRole);

// PATCH /api/admin/users/:id/toggle-active
// Activate or deactivate a user account
router.patch('/users/:id/toggle-active', uuidParamValidation, toggleUserActive);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SUPPORT TICKETS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// GET /api/admin/support
// Query: page, limit, status, search
router.get('/support', paginationValidation, getAllTickets);

// PATCH /api/admin/support/:id/reply
// Send an admin reply and update ticket status
router.patch('/support/:id/reply', uuidParamValidation, replyToTicket);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ACTIVITY LOG
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// GET /api/admin/activity
// Audit trail — recent system actions
router.get('/activity', paginationValidation, getActivityLog);

module.exports = router;
