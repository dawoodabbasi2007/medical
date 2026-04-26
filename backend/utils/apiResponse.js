/**
 * utils/apiResponse.js
 * Standardized response helpers — keeps all API responses consistent.
 * Every controller uses these instead of writing res.json() directly.
 */

/**
 * Send a 200 OK success response
 */
const success = (res, message, data = null, statusCode = 200) => {
  const payload = { success: true, message };
  if (data !== null) payload.data = data;
  return res.status(statusCode).json(payload);
};

/**
 * Send a 201 Created response
 */
const created = (res, message, data = null) => {
  return success(res, message, data, 201);
};

/**
 * Send an error response
 */
const error = (res, message, statusCode = 500, errors = null) => {
  const payload = { success: false, message };
  if (errors) payload.errors = errors;
  return res.status(statusCode).json(payload);
};

/**
 * 400 Bad Request
 */
const badRequest = (res, message = 'Bad request', errors = null) => {
  return error(res, message, 400, errors);
};

/**
 * 401 Unauthorized
 */
const unauthorized = (res, message = 'Authentication required. Please log in.') => {
  return error(res, message, 401);
};

/**
 * 403 Forbidden
 */
const forbidden = (res, message = 'You do not have permission to perform this action.') => {
  return error(res, message, 403);
};

/**
 * 404 Not Found
 */
const notFound = (res, message = 'The requested resource was not found.') => {
  return error(res, message, 404);
};

/**
 * 409 Conflict
 */
const conflict = (res, message = 'A conflict occurred with the current state of the resource.') => {
  return error(res, message, 409);
};

/**
 * 422 Unprocessable Entity — validation errors
 */
const validationError = (res, errors) => {
  return error(res, 'Validation failed. Please check the provided data.', 422, errors);
};

/**
 * 500 Internal Server Error
 */
const serverError = (res, message = 'An internal server error occurred.') => {
  return error(res, message, 500);
};

/**
 * Paginated response wrapper
 */
const paginated = (res, message, data, pagination) => {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination: {
      page      : pagination.page,
      limit     : pagination.limit,
      total     : pagination.total,
      totalPages: Math.ceil(pagination.total / pagination.limit),
    },
  });
};

module.exports = {
  success,
  created,
  error,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  validationError,
  serverError,
  paginated,
};
