/**
 * routes/documentRoutes.js
 * Document upload, retrieval, and deletion endpoints.
 *
 * Base path: /api/documents
 * All routes require authentication.
 */

const express = require('express');
const router  = express.Router();

const {
  uploadMiddleware,
  uploadDocument,
  getDocuments,
  getSignedUrl,
  getDownloadUrl,
  deleteDocument,
} = require('../controllers/documentController');

const { authenticate } = require('../middleware/authMiddleware');
const { requireUser }  = require('../middleware/roleMiddleware');

// All routes require auth
router.use(authenticate);
router.use(requireUser);

// POST /api/documents/upload
// Upload a document — multipart/form-data with 'file' field
// Body fields: application_id (required), document_type (optional)
router.post('/upload', uploadMiddleware, uploadDocument);

// GET /api/documents/application/:applicationId
// Get all documents for a specific application
router.get('/application/:applicationId', getDocuments);

// GET /api/documents/:documentId/url
// Get a signed viewing URL for a document (valid 1 hour)
router.get('/:documentId/url', getSignedUrl);

// GET /api/documents/:documentId/download
// Get a signed download URL for a document (forces file download)
router.get('/:documentId/download', getDownloadUrl);

// DELETE /api/documents/:documentId
// Delete a document (user: only pending apps | admin: any)
router.delete('/:documentId', deleteDocument);

module.exports = router;
