/**
 * routes/authRoutes.js
 * Authentication endpoints — register, login, logout, profile
 *
 * Base path: /api/auth
 */

const express = require('express');
const router  = express.Router();

const {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  refreshToken,
} = require('../controllers/authController');

const { authenticate } = require('../middleware/authMiddleware');

const {
  registerValidation,
  loginValidation,
} = require('../utils/validateInput');

// ── Public Routes (no auth required) ────────────────────────

// POST /api/auth/register — Create a new user account
router.post('/register', registerValidation, register);

// POST /api/auth/login — Login and get JWT tokens
router.post('/login', loginValidation, login);

// POST /api/auth/refresh — Refresh an expired access token
router.post('/refresh', refreshToken);

// ── Protected Routes (require valid JWT) ─────────────────────

// POST /api/auth/logout — Invalidate current session
router.post('/logout', authenticate, logout);

// GET /api/auth/me — Get current user's profile
router.get('/me', authenticate, getMe);

// PATCH /api/auth/me — Update current user's profile
router.patch('/me', authenticate, updateProfile);

module.exports = router;
