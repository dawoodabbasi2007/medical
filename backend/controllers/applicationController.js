/**
 * controllers/applicationController.js
 * Credentialing application CRUD for authenticated users.
 * Users can only access their own applications.
 */

const { adminClient }      = require('../config/supabaseClient');
const response             = require('../utils/apiResponse');
const { handleValidation } = require('../utils/validateInput');

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET ALL USER'S APPLICATIONS
// GET /api/applications
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getMyApplications = async (req, res) => {
  try {
    const userId = req.user.id;
    const page   = parseInt(req.query.page)  || 1;
    const limit  = parseInt(req.query.limit) || 10;
    const status = req.query.status; // Optional status filter
    const offset = (page - 1) * limit;

    // Build query
    let query = adminClient
      .from('applications')
      .select(`
        id,
        application_type,
        status,
        provider_name,
        provider_email,
        specialty,
        npi_number,
        facility_name,
        facility_city,
        facility_state,
        submitted_at,
        updated_at,
        admin_notes,
        rejection_reason,
        documents (
          id,
          file_name,
          file_type,
          uploaded_at
        )
      `, { count: 'exact' })
      .eq('user_id', userId)
      .order('submitted_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Apply status filter if provided
    if (status) query = query.eq('status', status);

    const { data, error, count } = await query;

    if (error) {
      console.error('getMyApplications error:', error);
      return response.serverError(res, 'Failed to retrieve applications.');
    }

    return response.paginated(
      res,
      'Applications retrieved successfully.',
      data,
      { page, limit, total: count }
    );
  } catch (err) {
    console.error('getMyApplications error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET SINGLE APPLICATION
// GET /api/applications/:id
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getApplicationById = async (req, res) => {
  try {
    const { id }   = req.params;
    const userId   = req.user.id;
    const isAdmin  = ['admin', 'super_admin'].includes(req.profile.role);

    let query = adminClient
      .from('applications')
      .select(`
        *,
        documents (
          id,
          file_name,
          file_url,
          file_type,
          mime_type,
          file_size,
          is_verified,
          notes,
          uploaded_at
        )
      `)
      .eq('id', id)
      .single();

    // Non-admins can only see their own applications
    if (!isAdmin) query = query.eq('user_id', userId);

    const { data, error } = await query;

    if (error || !data) {
      return response.notFound(res, 'Application not found.');
    }

    return response.success(res, 'Application retrieved successfully.', { application: data });
  } catch (err) {
    console.error('getApplicationById error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SUBMIT NEW APPLICATION
// POST /api/applications
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const submitApplication = async (req, res) => {
  const errors = handleValidation(req);
  if (errors) return response.validationError(res, errors);

  try {
    const userId = req.user.id;
    const {
      application_type,
      provider_name,
      provider_email,
      provider_phone,
      specialty,
      npi_number,
      dea_number,
      facility_name,
      facility_address,
      facility_city,
      facility_state,
      facility_zip,
      details,
    } = req.body;

    // ── Check for existing pending application ─────────────────
    const { data: existing } = await adminClient
      .from('applications')
      .select('id, status')
      .eq('user_id', userId)
      .in('status', ['pending', 'under_review'])
      .limit(1)
      .single();

    // Allow re-submission only if no active application exists
    if (existing) {
      return response.conflict(
        res,
        `You already have an active application with status "${existing.status}". ` +
        'Please wait for it to be reviewed before submitting a new one.'
      );
    }

    // ── Insert new application ─────────────────────────────────
    const { data, error } = await adminClient
      .from('applications')
      .insert({
        user_id         : userId,
        application_type: application_type || 'initial',
        status          : 'pending',
        provider_name,
        provider_email,
        provider_phone  : provider_phone  || null,
        specialty,
        npi_number      : npi_number      || null,
        dea_number      : dea_number      || null,
        facility_name   : facility_name   || null,
        facility_address: facility_address|| null,
        facility_city   : facility_city   || null,
        facility_state  : facility_state  || null,
        facility_zip    : facility_zip    || null,
        details         : details         || {},
      })
      .select()
      .single();

    if (error) {
      console.error('submitApplication insert error:', error);
      return response.serverError(res, 'Failed to submit application.');
    }

    // ── Log the action ─────────────────────────────────────────
    await adminClient.from('activity_log').insert({
      user_id    : userId,
      action     : 'application_submitted',
      entity_type: 'application',
      entity_id  : data.id,
      metadata   : { provider_name, specialty, status: 'pending' },
    });

    return response.created(
      res,
      'Your credentialing application has been submitted successfully. We will review it shortly.',
      { application: data }
    );
  } catch (err) {
    console.error('submitApplication error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UPDATE APPLICATION (user — only pending apps)
// PATCH /api/applications/:id
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const updateApplication = async (req, res) => {
  try {
    const { id }  = req.params;
    const userId  = req.user.id;

    // Verify ownership and pending status
    const { data: existing, error: findError } = await adminClient
      .from('applications')
      .select('id, status, user_id')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (findError || !existing) {
      return response.notFound(res, 'Application not found.');
    }

    if (existing.status !== 'pending') {
      return response.badRequest(
        res,
        `Only pending applications can be edited. Current status: ${existing.status}.`
      );
    }

    // Only allow updating safe fields
    const allowedFields = [
      'provider_name', 'provider_email', 'provider_phone',
      'specialty', 'npi_number', 'dea_number',
      'facility_name', 'facility_address', 'facility_city', 'facility_state', 'facility_zip',
      'details',
    ];

    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    if (Object.keys(updates).length === 0) {
      return response.badRequest(res, 'No valid fields to update.');
    }

    const { data, error } = await adminClient
      .from('applications')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('updateApplication error:', error);
      return response.serverError(res, 'Failed to update application.');
    }

    return response.success(res, 'Application updated successfully.', { application: data });
  } catch (err) {
    console.error('updateApplication error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DELETE APPLICATION (user — only pending apps)
// DELETE /api/applications/:id
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const deleteApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const { data: existing, error: findError } = await adminClient
      .from('applications')
      .select('id, status, user_id')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (findError || !existing) {
      return response.notFound(res, 'Application not found.');
    }

    if (existing.status !== 'pending') {
      return response.badRequest(
        res,
        'Only pending applications can be deleted. Contact support for other statuses.'
      );
    }

    const { error } = await adminClient
      .from('applications')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('deleteApplication error:', error);
      return response.serverError(res, 'Failed to delete application.');
    }

    return response.success(res, 'Application withdrawn and deleted successfully.');
  } catch (err) {
    console.error('deleteApplication error:', err);
    return response.serverError(res);
  }
};

module.exports = {
  getMyApplications,
  getApplicationById,
  submitApplication,
  updateApplication,
  deleteApplication,
};
