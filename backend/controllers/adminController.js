/**
 * controllers/adminController.js
 * Admin-only operations:
 *   - Dashboard analytics
 *   - View & update all applications
 *   - View & manage all users
 *   - View & respond to support tickets
 *   - View activity log
 */

const { adminClient }      = require('../config/supabaseClient');
const response             = require('../utils/apiResponse');
const { handleValidation } = require('../utils/validateInput');

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DASHBOARD STATS
// GET /api/admin/dashboard
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getDashboardStats = async (req, res) => {
  try {
    // Pull from the precomputed view (created in schema Block 4)
    const { data: stats, error: statsError } = await adminClient
      .from('dashboard_stats')
      .select('*')
      .single();

    if (statsError) {
      console.error('dashboard_stats view error:', statsError);
      return response.serverError(res, 'Failed to load dashboard statistics.');
    }

    // ── Monthly trend data (last 6 months) ────────────────────
    const { data: monthlyData, error: monthlyError } = await adminClient
      .rpc('get_monthly_application_stats')
      .limit(6);

    // Fallback: manual query if RPC not set up
    let monthly = monthlyData || [];
    if (monthlyError || !monthlyData) {
      const { data: rawMonthly } = await adminClient
        .from('applications')
        .select('submitted_at, status')
        .gte('submitted_at', new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString());

      // Group by month client-side
      const grouped = {};
      (rawMonthly || []).forEach(app => {
        const month = new Date(app.submitted_at).toLocaleString('default', {
          month: 'short', year: 'numeric',
        });
        if (!grouped[month]) {
          grouped[month] = { month, total: 0, approved: 0, rejected: 0, pending: 0 };
        }
        grouped[month].total++;
        if (app.status === 'approved') grouped[month].approved++;
        if (app.status === 'rejected') grouped[month].rejected++;
        if (app.status === 'pending')  grouped[month].pending++;
      });
      monthly = Object.values(grouped).slice(-6);
    }

    // ── Recent applications (last 5) ──────────────────────────
    const { data: recentApps, error: recentError } = await adminClient
      .from('applications')
      .select(`
        id, provider_name, specialty, status, submitted_at,
        users ( full_name, email )
      `)
      .order('submitted_at', { ascending: false })
      .limit(5);

    if (recentError) console.error('Recent apps fetch error:', recentError);

    // ── Recent users (last 5) ─────────────────────────────────
    const { data: recentUsers, error: recentUsersError } = await adminClient
      .from('users')
      .select('id, full_name, email, role, created_at')
      .order('created_at', { ascending: false })
      .limit(5);

    if (recentUsersError) console.error('Recent users fetch error:', recentUsersError);

    // ── Status breakdown for pie chart ────────────────────────
    const statusBreakdown = [
      { status: 'pending',      count: parseInt(stats.pending_count)      || 0, color: '#F59E0B' },
      { status: 'under_review', count: parseInt(stats.under_review_count) || 0, color: '#3B82F6' },
      { status: 'approved',     count: parseInt(stats.approved_count)     || 0, color: '#10B981' },
      { status: 'rejected',     count: parseInt(stats.rejected_count)     || 0, color: '#EF4444' },
      { status: 'on_hold',      count: parseInt(stats.on_hold_count)      || 0, color: '#8B5CF6' },
    ];

    return response.success(res, 'Dashboard statistics retrieved.', {
      stats: {
        total_users          : parseInt(stats.total_users)          || 0,
        total_applications   : parseInt(stats.total_applications)   || 0,
        pending_count        : parseInt(stats.pending_count)        || 0,
        under_review_count   : parseInt(stats.under_review_count)   || 0,
        approved_count       : parseInt(stats.approved_count)       || 0,
        rejected_count       : parseInt(stats.rejected_count)       || 0,
        on_hold_count        : parseInt(stats.on_hold_count)        || 0,
        total_documents      : parseInt(stats.total_documents)      || 0,
        open_tickets         : parseInt(stats.open_tickets)         || 0,
        apps_last_30_days    : parseInt(stats.apps_last_30_days)    || 0,
        new_users_last_30_days: parseInt(stats.new_users_last_30_days) || 0,
      },
      status_breakdown: statusBreakdown,
      monthly_trend   : monthly,
      recent_applications: recentApps   || [],
      recent_users       : recentUsers  || [],
    });
  } catch (err) {
    console.error('getDashboardStats error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET ALL APPLICATIONS (Admin)
// GET /api/admin/applications
// Query params: page, limit, status, search, specialty
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getAllApplications = async (req, res) => {
  try {
    const page      = parseInt(req.query.page)  || 1;
    const limit     = parseInt(req.query.limit) || 15;
    const offset    = (page - 1) * limit;
    const status    = req.query.status;
    const search    = req.query.search?.trim();
    const specialty = req.query.specialty?.trim();
    const sortBy    = req.query.sort_by    || 'submitted_at';
    const sortOrder = req.query.sort_order === 'asc';

    let query = adminClient
      .from('applications')
      .select(`
        id,
        application_type,
        status,
        provider_name,
        provider_email,
        provider_phone,
        specialty,
        npi_number,
        facility_name,
        facility_city,
        facility_state,
        admin_notes,
        rejection_reason,
        submitted_at,
        updated_at,
        reviewed_at,
        users (
          id,
          full_name,
          email,
          organization
        ),
        documents ( id )
      `, { count: 'exact' })
      .order(sortBy, { ascending: sortOrder })
      .range(offset, offset + limit - 1);

    // Filters
    if (status)    query = query.eq('status', status);
    if (specialty) query = query.ilike('specialty', `%${specialty}%`);
    if (search) {
      query = query.or(
        `provider_name.ilike.%${search}%,` +
        `provider_email.ilike.%${search}%,` +
        `npi_number.ilike.%${search}%`
      );
    }

    const { data, error, count } = await query;

    if (error) {
      console.error('getAllApplications error:', error);
      return response.serverError(res, 'Failed to retrieve applications.');
    }

    // Annotate each application with document count
    const annotated = (data || []).map(app => ({
      ...app,
      document_count: app.documents?.length || 0,
      documents: undefined, // Remove raw documents array from list view
    }));

    return response.paginated(
      res,
      'Applications retrieved successfully.',
      annotated,
      { page, limit, total: count }
    );
  } catch (err) {
    console.error('getAllApplications error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET SINGLE APPLICATION (Admin — full detail)
// GET /api/admin/applications/:id
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getApplicationDetail = async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await adminClient
      .from('applications')
      .select(`
        *,
        users (
          id,
          full_name,
          email,
          phone,
          organization,
          npi_number,
          role,
          created_at
        ),
        documents (
          id,
          file_name,
          file_url,
          file_type,
          mime_type,
          file_size,
          is_verified,
          verified_at,
          notes,
          uploaded_at
        )
      `)
      .eq('id', id)
      .single();

    if (error || !data) {
      return response.notFound(res, 'Application not found.');
    }

    return response.success(res, 'Application retrieved successfully.', { application: data });
  } catch (err) {
    console.error('getApplicationDetail error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UPDATE APPLICATION STATUS (Admin)
// PATCH /api/admin/applications/:id/status
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const updateApplicationStatus = async (req, res) => {
  const errors = handleValidation(req);
  if (errors) return response.validationError(res, errors);

  try {
    const { id }     = req.params;
    const adminId    = req.user.id;
    const { status, admin_notes, rejection_reason } = req.body;

    // Fetch current application
    const { data: existing, error: findError } = await adminClient
      .from('applications')
      .select('id, status, provider_name, user_id')
      .eq('id', id)
      .single();

    if (findError || !existing) {
      return response.notFound(res, 'Application not found.');
    }

    // Build update payload
    const updates = {
      status,
      reviewed_by  : adminId,
      reviewed_at  : new Date().toISOString(),
    };

    if (admin_notes !== undefined)     updates.admin_notes     = admin_notes;
    if (rejection_reason !== undefined) updates.rejection_reason = rejection_reason;

    const { data, error } = await adminClient
      .from('applications')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('updateApplicationStatus error:', error);
      return response.serverError(res, 'Failed to update application status.');
    }

    return response.success(
      res,
      `Application status updated to "${status}" successfully.`,
      { application: data }
    );
  } catch (err) {
    console.error('updateApplicationStatus error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// VERIFY DOCUMENT (Admin)
// PATCH /api/admin/documents/:documentId/verify
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const verifyDocument = async (req, res) => {
  try {
    const { documentId } = req.params;
    const adminId = req.user.id;
    const { is_verified, notes } = req.body;

    const { data, error } = await adminClient
      .from('documents')
      .update({
        is_verified : Boolean(is_verified),
        verified_by : adminId,
        verified_at : new Date().toISOString(),
        notes       : notes || null,
      })
      .eq('id', documentId)
      .select()
      .single();

    if (error || !data) {
      return response.notFound(res, 'Document not found.');
    }

    return response.success(
      res,
      `Document marked as ${is_verified ? 'verified' : 'unverified'}.`,
      { document: data }
    );
  } catch (err) {
    console.error('verifyDocument error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET ALL USERS (Admin)
// GET /api/admin/users
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getAllUsers = async (req, res) => {
  try {
    const page   = parseInt(req.query.page)  || 1;
    const limit  = parseInt(req.query.limit) || 15;
    const offset = (page - 1) * limit;
    const search = req.query.search?.trim();
    const role   = req.query.role;

    let query = adminClient
      .from('users')
      .select(`
        id,
        full_name,
        email,
        role,
        phone,
        organization,
        npi_number,
        specialty,
        is_active,
        last_login,
        created_at
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (role)   query = query.eq('role', role);
    if (search) {
      query = query.or(
        `full_name.ilike.%${search}%,email.ilike.%${search}%,organization.ilike.%${search}%`
      );
    }

    const { data, error, count } = await query;

    if (error) {
      console.error('getAllUsers error:', error);
      return response.serverError(res, 'Failed to retrieve users.');
    }

    return response.paginated(
      res,
      'Users retrieved successfully.',
      data,
      { page, limit, total: count }
    );
  } catch (err) {
    console.error('getAllUsers error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET SINGLE USER (Admin)
// GET /api/admin/users/:id
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getUserDetail = async (req, res) => {
  try {
    const { id } = req.params;

    const { data: user, error: userError } = await adminClient
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (userError || !user) {
      return response.notFound(res, 'User not found.');
    }

    // Get their applications summary
    const { data: apps, error: appsError } = await adminClient
      .from('applications')
      .select('id, status, provider_name, specialty, submitted_at')
      .eq('user_id', id)
      .order('submitted_at', { ascending: false });

    if (appsError) console.error('getUserDetail apps error:', appsError);

    return response.success(res, 'User retrieved successfully.', {
      user,
      applications: apps || [],
    });
  } catch (err) {
    console.error('getUserDetail error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UPDATE USER ROLE (Admin)
// PATCH /api/admin/users/:id/role
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const updateUserRole = async (req, res) => {
  const errors = handleValidation(req);
  if (errors) return response.validationError(res, errors);

  try {
    const { id }   = req.params;
    const { role } = req.body;
    const adminId  = req.user.id;

    // Prevent admins from demoting themselves
    if (id === adminId) {
      return response.badRequest(res, 'You cannot change your own role.');
    }

    // Verify user exists
    const { data: existing, error: findError } = await adminClient
      .from('users')
      .select('id, full_name, role')
      .eq('id', id)
      .single();

    if (findError || !existing) {
      return response.notFound(res, 'User not found.');
    }

    const { data, error } = await adminClient
      .from('users')
      .update({ role })
      .eq('id', id)
      .select('id, full_name, email, role')
      .single();

    if (error) {
      console.error('updateUserRole error:', error);
      return response.serverError(res, 'Failed to update user role.');
    }

    // Log the role change
    await adminClient.from('activity_log').insert({
      user_id    : adminId,
      action     : 'user_role_changed',
      entity_type: 'user',
      entity_id  : id,
      metadata   : { old_role: existing.role, new_role: role, target_user: existing.full_name },
    });

    return response.success(
      res,
      `User role updated to "${role}" successfully.`,
      { user: data }
    );
  } catch (err) {
    console.error('updateUserRole error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TOGGLE USER ACTIVE STATUS (Admin)
// PATCH /api/admin/users/:id/toggle-active
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const toggleUserActive = async (req, res) => {
  try {
    const { id }   = req.params;
    const adminId  = req.user.id;

    if (id === adminId) {
      return response.badRequest(res, 'You cannot deactivate your own account.');
    }

    // Get current status
    const { data: existing, error: findError } = await adminClient
      .from('users')
      .select('id, full_name, is_active')
      .eq('id', id)
      .single();

    if (findError || !existing) {
      return response.notFound(res, 'User not found.');
    }

    const newStatus = !existing.is_active;

    const { data, error } = await adminClient
      .from('users')
      .update({ is_active: newStatus })
      .eq('id', id)
      .select('id, full_name, email, is_active')
      .single();

    if (error) {
      return response.serverError(res, 'Failed to update user status.');
    }

    return response.success(
      res,
      `User account ${newStatus ? 'activated' : 'deactivated'} successfully.`,
      { user: data }
    );
  } catch (err) {
    console.error('toggleUserActive error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET ALL SUPPORT TICKETS (Admin)
// GET /api/admin/support
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getAllTickets = async (req, res) => {
  try {
    const page   = parseInt(req.query.page)  || 1;
    const limit  = parseInt(req.query.limit) || 15;
    const offset = (page - 1) * limit;
    const status = req.query.status;
    const search = req.query.search?.trim();

    let query = adminClient
      .from('support_messages')
      .select(`
        id,
        sender_name,
        sender_email,
        subject,
        message,
        status,
        admin_reply,
        replied_at,
        created_at,
        updated_at,
        users ( id, full_name, email )
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) query = query.eq('status', status);
    if (search) {
      query = query.or(
        `sender_name.ilike.%${search}%,sender_email.ilike.%${search}%,subject.ilike.%${search}%`
      );
    }

    const { data, error, count } = await query;

    if (error) {
      console.error('getAllTickets error:', error);
      return response.serverError(res, 'Failed to retrieve support tickets.');
    }

    return response.paginated(
      res,
      'Support tickets retrieved successfully.',
      data,
      { page, limit, total: count }
    );
  } catch (err) {
    console.error('getAllTickets error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// REPLY TO SUPPORT TICKET (Admin)
// PATCH /api/admin/support/:id/reply
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const replyToTicket = async (req, res) => {
  try {
    const { id }         = req.params;
    const adminId        = req.user.id;
    const { admin_reply, status } = req.body;

    if (!admin_reply?.trim()) {
      return response.badRequest(res, 'Reply message is required.');
    }

    const { data, error } = await adminClient
      .from('support_messages')
      .update({
        admin_reply: admin_reply.trim(),
        replied_by : adminId,
        replied_at : new Date().toISOString(),
        status     : status || 'resolved',
      })
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      return response.notFound(res, 'Ticket not found.');
    }

    return response.success(res, 'Reply sent successfully.', { ticket: data });
  } catch (err) {
    console.error('replyToTicket error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET ACTIVITY LOG (Admin)
// GET /api/admin/activity
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getActivityLog = async (req, res) => {
  try {
    const page   = parseInt(req.query.page)  || 1;
    const limit  = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const { data, error, count } = await adminClient
      .from('activity_log')
      .select(`
        id,
        action,
        entity_type,
        entity_id,
        metadata,
        ip_address,
        created_at,
        users ( id, full_name, email )
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('getActivityLog error:', error);
      return response.serverError(res, 'Failed to retrieve activity log.');
    }

    return response.paginated(
      res,
      'Activity log retrieved successfully.',
      data,
      { page, limit, total: count }
    );
  } catch (err) {
    console.error('getActivityLog error:', err);
    return response.serverError(res);
  }
};

module.exports = {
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
};
