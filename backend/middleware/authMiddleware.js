/**
 * middleware/authMiddleware.js
 * Verifies the Bearer JWT token on every protected route.
 * On success, attaches req.user (Supabase auth user) and req.profile (public.users row).
 */

const { getUserFromToken, adminClient } = require('../config/supabaseClient');
const { unauthorized, serverError }     = require('../utils/apiResponse');

/**
 * authenticate
 * Middleware to protect private routes.
 * Extracts and verifies the Bearer token from the Authorization header.
 */
const authenticate = async (req, res, next) => {
  try {
    // ── 1. Extract token from Authorization header ────────────
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorized(res, 'No authentication token provided. Please log in.');
    }

    const token = authHeader.split(' ')[1];

    if (!token || token.trim() === '') {
      return unauthorized(res, 'Invalid authentication token format.');
    }

    // ── 2. Verify token with Supabase ─────────────────────────
    const { user, error } = await getUserFromToken(token);

    if (error || !user) {
      return unauthorized(res, 'Your session has expired or is invalid. Please log in again.');
    }

    // ── 3. Fetch user profile from public.users ───────────────
    // This gives us the role, full_name, and other profile fields
    const { data: profile, error: profileError } = await adminClient
      .from('users')
      .select('id, full_name, email, role, is_active, organization')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return unauthorized(res, 'User profile not found. Please contact support.');
    }

    // ── 4. Check if account is active ─────────────────────────
    if (!profile.is_active) {
      return unauthorized(res, 'Your account has been deactivated. Please contact support.');
    }

    // ── 5. Attach to request object ───────────────────────────
    req.user    = user;      // Supabase auth user (id, email, etc.)
    req.profile = profile;   // public.users profile (role, full_name, etc.)
    req.token   = token;     // Pass token forward if needed

    next();
  } catch (err) {
    console.error('authMiddleware error:', err.message);
    return serverError(res, 'Authentication failed due to a server error.');
  }
};

module.exports = { authenticate };
