/**
 * controllers/supportController.js
 * Handles support message submission and retrieval.
 * Public users can submit; authenticated users see their own history.
 */

const { adminClient }      = require('../config/supabaseClient');
const response             = require('../utils/apiResponse');
const { handleValidation } = require('../utils/validateInput');

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SUBMIT SUPPORT MESSAGE (Public — no auth required)
// POST /api/support
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const submitMessage = async (req, res) => {
  const errors = handleValidation(req);
  if (errors) return response.validationError(res, errors);

  try {
    const { sender_name, sender_email, subject, message } = req.body;

    // Attach user_id if the request is authenticated
    const userId = req.user?.id || null;

    const { data, error } = await adminClient
      .from('support_messages')
      .insert({
        user_id     : userId,
        sender_name : sender_name.trim(),
        sender_email: sender_email.trim().toLowerCase(),
        subject     : subject.trim(),
        message     : message.trim(),
        status      : 'open',
      })
      .select()
      .single();

    if (error) {
      console.error('submitMessage error:', error);
      return response.serverError(res, 'Failed to submit your message. Please try again.');
    }

    return response.created(
      res,
      'Your message has been submitted successfully. Our team will respond within 1–2 business days.',
      { ticket: { id: data.id, subject: data.subject, status: data.status, created_at: data.created_at } }
    );
  } catch (err) {
    console.error('submitMessage error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET USER'S OWN SUPPORT TICKETS
// GET /api/support/my-tickets
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getMyTickets = async (req, res) => {
  try {
    const userId = req.user.id;
    const page   = parseInt(req.query.page)  || 1;
    const limit  = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const { data, error, count } = await adminClient
      .from('support_messages')
      .select('id, subject, message, status, admin_reply, replied_at, created_at', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('getMyTickets error:', error);
      return response.serverError(res, 'Failed to retrieve your support tickets.');
    }

    return response.paginated(
      res,
      'Support tickets retrieved successfully.',
      data,
      { page, limit, total: count }
    );
  } catch (err) {
    console.error('getMyTickets error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET SINGLE TICKET
// GET /api/support/:id
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getTicketById = async (req, res) => {
  try {
    const { id }  = req.params;
    const userId  = req.user.id;
    const isAdmin = ['admin', 'super_admin'].includes(req.profile.role);

    let query = adminClient
      .from('support_messages')
      .select('*')
      .eq('id', id)
      .single();

    // Non-admins can only see their own tickets
    if (!isAdmin) query = query.eq('user_id', userId);

    const { data, error } = await query;

    if (error || !data) {
      return response.notFound(res, 'Support ticket not found.');
    }

    return response.success(res, 'Ticket retrieved successfully.', { ticket: data });
  } catch (err) {
    console.error('getTicketById error:', err);
    return response.serverError(res);
  }
};

module.exports = { submitMessage, getMyTickets, getTicketById };
