/**
 * config/supabaseClient.js
 * Initializes two Supabase clients:
 *   - adminClient : uses SERVICE_ROLE_KEY — bypasses RLS, for server-side operations
 *   - anonClient  : uses ANON_KEY — respects RLS, for token-based user operations
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL              = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY         = process.env.SUPABASE_ANON_KEY;

// ── Validate required env vars on startup ────────────────────
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !SUPABASE_ANON_KEY) {
  console.error('');
  console.error('❌  FATAL: Missing Supabase environment variables.');
  console.error('   Required: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY');
  console.error('   Check your backend/.env file.');
  console.error('');
  process.exit(1);
}

/**
 * adminClient — SERVICE ROLE
 * ⚠️  NEVER expose this to the frontend.
 * Used for: reading all data, updating any row, managing users,
 *           bypassing RLS for admin operations.
 */
const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken  : false,
    persistSession    : false,
    detectSessionInUrl: false,
  },
});

/**
 * anonClient — ANON KEY
 * Safe for verifying user JWT tokens.
 * Used for: authenticating incoming requests (getUser with JWT).
 */
const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken  : false,
    persistSession    : false,
    detectSessionInUrl: false,
  },
});

/**
 * getUserFromToken
 * Verifies a JWT access token and returns the authenticated user.
 * @param {string} token - Bearer token from Authorization header
 * @returns {object} { user, error }
 */
const getUserFromToken = async (token) => {
  const { data, error } = await anonClient.auth.getUser(token);
  return { user: data?.user || null, error };
};

module.exports = { adminClient, anonClient, getUserFromToken };
