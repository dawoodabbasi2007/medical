/**
 * utils/validateInput.js
 * Reusable express-validator chains and a result handler.
 * Import the arrays into routes, call handleValidation in controllers.
 */

const { body, param, query, validationResult } = require('express-validator');

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// RESULT HANDLER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * handleValidation
 * Call at the top of every controller that uses validation rules.
 * Returns formatted errors or null if validation passed.
 */
const handleValidation = (req) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return result.array().map((e) => ({
      field   : e.path,
      message : e.msg,
    }));
  }
  return null;
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AUTH VALIDATORS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const registerValidation = [
  body('full_name')
    .trim()
    .notEmpty().withMessage('Full name is required.')
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be 2–100 characters.'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required.')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter.')
    .matches(/[0-9]/).withMessage('Password must contain at least one number.'),

  body('phone')
    .optional({ nullable: true })
    .trim()
    .isMobilePhone().withMessage('Please provide a valid phone number.'),
];

const loginValidation = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required.'),
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// APPLICATION VALIDATORS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const applicationValidation = [
  body('provider_name')
    .trim()
    .notEmpty().withMessage('Provider name is required.')
    .isLength({ min: 2, max: 150 }).withMessage('Provider name must be 2–150 characters.'),

  body('provider_email')
    .trim()
    .notEmpty().withMessage('Provider email is required.')
    .isEmail().withMessage('Please provide a valid provider email.')
    .normalizeEmail(),

  body('provider_phone')
    .optional({ nullable: true })
    .trim()
    .isMobilePhone().withMessage('Please provide a valid phone number.'),

  body('specialty')
    .trim()
    .notEmpty().withMessage('Medical specialty is required.')
    .isLength({ min: 2, max: 100 }).withMessage('Specialty must be 2–100 characters.'),

  body('application_type')
    .optional()
    .isIn(['initial', 're-credentialing', 'update'])
    .withMessage('Application type must be initial, re-credentialing, or update.'),

  body('npi_number')
    .optional({ nullable: true })
    .trim()
    .isLength({ min: 10, max: 10 }).withMessage('NPI number must be exactly 10 digits.')
    .isNumeric().withMessage('NPI number must contain only digits.'),

  body('dea_number')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 20 }).withMessage('DEA number must not exceed 20 characters.'),

  body('facility_name')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 200 }).withMessage('Facility name must not exceed 200 characters.'),

  body('facility_city')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 100 }).withMessage('City must not exceed 100 characters.'),

  body('facility_state')
    .optional({ nullable: true })
    .trim()
    .isLength({ min: 2, max: 2 }).withMessage('State must be a 2-letter abbreviation (e.g., NY).'),

  body('facility_zip')
    .optional({ nullable: true })
    .trim()
    .isPostalCode('US').withMessage('Please provide a valid US ZIP code.'),

  body('details')
    .optional({ nullable: true })
    .isObject().withMessage('Details must be a valid JSON object.'),
];

const statusUpdateValidation = [
  param('id')
    .isUUID().withMessage('Application ID must be a valid UUID.'),

  body('status')
    .notEmpty().withMessage('Status is required.')
    .isIn(['pending', 'under_review', 'approved', 'rejected', 'on_hold'])
    .withMessage('Status must be one of: pending, under_review, approved, rejected, on_hold.'),

  body('admin_notes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 2000 }).withMessage('Admin notes must not exceed 2000 characters.'),

  body('rejection_reason')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 1000 }).withMessage('Rejection reason must not exceed 1000 characters.'),
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SUPPORT VALIDATORS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const supportValidation = [
  body('sender_name')
    .trim()
    .notEmpty().withMessage('Name is required.')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters.'),

  body('sender_email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail(),

  body('subject')
    .trim()
    .notEmpty().withMessage('Subject is required.')
    .isLength({ min: 5, max: 200 }).withMessage('Subject must be 5–200 characters.'),

  body('message')
    .trim()
    .notEmpty().withMessage('Message is required.')
    .isLength({ min: 10, max: 5000 }).withMessage('Message must be 10–5000 characters.'),
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// USER / ADMIN VALIDATORS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const roleUpdateValidation = [
  param('id')
    .isUUID().withMessage('User ID must be a valid UUID.'),

  body('role')
    .notEmpty().withMessage('Role is required.')
    .isIn(['user', 'admin', 'super_admin'])
    .withMessage('Role must be one of: user, admin, super_admin.'),
];

const uuidParamValidation = [
  param('id')
    .isUUID().withMessage('ID must be a valid UUID.'),
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// PAGINATION VALIDATOR
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const paginationValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer.')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100.')
    .toInt(),
];

module.exports = {
  handleValidation,
  registerValidation,
  loginValidation,
  applicationValidation,
  statusUpdateValidation,
  supportValidation,
  roleUpdateValidation,
  uuidParamValidation,
  paginationValidation,
};
