/**
 * routes/supportRoutes.js
 * Support message / contact form endpoints.
 *
 * Base path: /api/support
 */

const express = require('express');
const router  = express.Router();

const {
  submitMessage,
  getMyTickets,
  getTicketById,
} = require('../controllers/supportController');

const { authenticate } = require('../middleware/authMiddleware');
const { requireUser }  = require('../middleware/roleMiddleware');
const { supportValidation, uuidParamValidation } = require('../utils/validateInput');

// ── Public Route ─────────────────────────────────────────────
// POST /api/support — Submit a support message (public contact form)
// Optionally authenticated — user_id attached if token present
router.post('/', (req, res, next) => {
  // Try to authenticate but don't block if not logged in
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authenticate(req, res, () => next());
  }
  next();
}, supportValidation, submitMessage);

// ── Protected Routes ─────────────────────────────────────────
// GET /api/support/my-tickets — Get current user's own tickets
router.get('/my-tickets', authenticate, requireUser, getMyTickets);

// GET /api/support/:id — Get a single ticket (own or admin)
router.get('/:id', authenticate, requireUser, uuidParamValidation, getTicketById);

module.exports = router;
