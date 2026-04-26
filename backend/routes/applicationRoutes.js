/**
 * routes/applicationRoutes.js
 * User-facing credentialing application endpoints.
 *
 * Base path: /api/applications
 * All routes require authentication.
 */

const express = require('express');
const router  = express.Router();

const {
  getMyApplications,
  getApplicationById,
  submitApplication,
  updateApplication,
  deleteApplication,
} = require('../controllers/applicationController');

const { authenticate }           = require('../middleware/authMiddleware');
const { requireUser }            = require('../middleware/roleMiddleware');
const { applicationValidation, uuidParamValidation } = require('../utils/validateInput');

// All routes require a valid JWT
router.use(authenticate);
router.use(requireUser);

// GET  /api/applications        — List current user's applications (paginated)
router.get('/', getMyApplications);

// GET  /api/applications/:id    — Get a specific application + documents
router.get('/:id', uuidParamValidation, getApplicationById);

// POST /api/applications        — Submit a new credentialing application
router.post('/', applicationValidation, submitApplication);

// PATCH /api/applications/:id   — Update a pending application
router.patch('/:id', uuidParamValidation, updateApplication);

// DELETE /api/applications/:id  — Withdraw/delete a pending application
router.delete('/:id', uuidParamValidation, deleteApplication);

module.exports = router;
