/**
 * controllers/authController.js
 * Handles user registration, login, logout, and profile retrieval.
 */

const { adminClient }   = require('../config/supabaseClient');
const response          = require('../utils/apiResponse');
const { handleValidation } = require('../utils/validateInput');

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// REGISTER
// POST /api/auth/register
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const register = async (req, res) => {
  // Validate inputs
  const errors = handleValidation(req);
  if (errors) return response.validationError(res, errors);

  const { full_name, email, password, phone, organization } = req.body;

  try {
    // ── 1. Create user in Supabase Auth ───────────────────────
    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,          // Skip email verification in dev
      user_metadata: { full_name }, // Passed to trigger for public.users insert
    });

    if (authError) {
      // Supabase returns "User already registered" for duplicate emails
      if (authError.message.includes('already registered') || authError.status === 422) {
        return response.conflict(res, 'An account with this email already exists.');
      }
      console.error('Supabase createUser error:', authError);
      return response.serverError(res, 'Failed to create account. Please try again.');
    }

    const userId = authData.user.id;

    // ── 2. Update public.users with additional profile fields ──
    // The trigger creates the row, we just update extra fields
    const { error: profileError } = await adminClient
      .from('users')
      .update({ phone, organization })
      .eq('id', userId);

    if (profileError) {
      console.error('Profile update error:', profileError);
      // Don't fail registration for this — user is created
    }

    // ── 3. Sign in to get JWT tokens ──────────────────────────
    const { data: sessionData, error: signInError } = await adminClient.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      console.error('Auto sign-in after register failed:', signInError);
      // User is created, just couldn't auto-login — not a fatal error
      return response.created(res, 'Account created successfully. Please log in.', {
        user: { id: userId, email, full_name, role: 'user' },
      });
    }

    return response.created(res, 'Account created successfully. Welcome to Quad Solutions!', {
      user: {
        id       : userId,
        email,
        full_name,
        role     : 'user',
        phone    : phone || null,
        organization: organization || null,
      },
      session: {
        access_token : sessionData.session.access_token,
        refresh_token: sessionData.session.refresh_token,
        expires_in   : sessionData.session.expires_in,
      },
    });
  } catch (err) {
    console.error('register error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LOGIN
// POST /api/auth/login
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const login = async (req, res) => {
  const errors = handleValidation(req);
  if (errors) return response.validationError(res, errors);

  const { email, password } = req.body;

  try {
    // ── 1. Sign in with Supabase Auth ─────────────────────────
    const { data, error: authError } = await adminClient.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      // Be vague to prevent user enumeration attacks
      return response.unauthorized(res, 'Invalid email or password. Please try again.');
    }

    // ── 2. Fetch user profile with role ───────────────────────
    const { data: profile, error: profileError } = await adminClient
      .from('users')
      .select('id, full_name, email, role, phone, organization, npi_number, specialty, avatar_url, is_active')
      .eq('id', data.user.id)
      .single();

    if (profileError || !profile) {
      return response.serverError(res, 'Failed to load user profile.');
    }

    if (!profile.is_active) {
      return response.unauthorized(res, 'Your account has been deactivated. Please contact support.');
    }

    // ── 3. Update last_login timestamp ────────────────────────
    await adminClient
      .from('users')
      .update({ last_login: new Date().toISOString() })
      .eq('id', profile.id);

    return response.success(res, 'Login successful. Welcome back!', {
      user: profile,
      session: {
        access_token : data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_in   : data.session.expires_in,
        expires_at   : data.session.expires_at,
      },
    });
  } catch (err) {
    console.error('login error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LOGOUT
// POST /api/auth/logout
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const logout = async (req, res) => {
  try {
    // Supabase invalidates the token server-side
    await adminClient.auth.admin.signOut(req.token);
    return response.success(res, 'You have been logged out successfully.');
  } catch (err) {
    // Even if this fails, the client should clear local tokens
    return response.success(res, 'Logged out.');
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET CURRENT USER PROFILE
// GET /api/auth/me
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getMe = async (req, res) => {
  try {
    const { data: profile, error } = await adminClient
      .from('users')
      .select('id, full_name, email, role, phone, organization, npi_number, specialty, avatar_url, created_at, last_login')
      .eq('id', req.user.id)
      .single();

    if (error || !profile) {
      return response.notFound(res, 'User profile not found.');
    }

    return response.success(res, 'Profile retrieved successfully.', { user: profile });
  } catch (err) {
    console.error('getMe error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UPDATE PROFILE
// PATCH /api/auth/me
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const updateProfile = async (req, res) => {
  try {
    // Only allow updating safe fields — never role
    const { full_name, phone, organization, npi_number, specialty } = req.body;

    const updates = {};
    if (full_name)    updates.full_name    = full_name.trim();
    if (phone)        updates.phone        = phone.trim();
    if (organization) updates.organization = organization.trim();
    if (npi_number)   updates.npi_number   = npi_number.trim();
    if (specialty)    updates.specialty    = specialty.trim();

    if (Object.keys(updates).length === 0) {
      return response.badRequest(res, 'No valid fields provided for update.');
    }

    const { data, error } = await adminClient
      .from('users')
      .update(updates)
      .eq('id', req.user.id)
      .select('id, full_name, email, role, phone, organization, npi_number, specialty')
      .single();

    if (error) {
      console.error('updateProfile error:', error);
      return response.serverError(res, 'Failed to update profile.');
    }

    return response.success(res, 'Profile updated successfully.', { user: data });
  } catch (err) {
    console.error('updateProfile error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// REFRESH TOKEN
// POST /api/auth/refresh
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const refreshToken = async (req, res) => {
  try {
    const { refresh_token } = req.body;

    if (!refresh_token) {
      return response.badRequest(res, 'Refresh token is required.');
    }

    const { data, error } = await adminClient.auth.refreshSession({ refresh_token });

    if (error || !data.session) {
      return response.unauthorized(res, 'Refresh token is invalid or expired. Please log in again.');
    }

    return response.success(res, 'Token refreshed successfully.', {
      session: {
        access_token : data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_in   : data.session.expires_in,
      },
    });
  } catch (err) {
    console.error('refreshToken error:', err);
    return response.serverError(res);
  }
};

module.exports = { register, login, logout, getMe, updateProfile, refreshToken };
