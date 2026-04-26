/**
 * server.js — Quad Solutions Backend Entry Point
 * Express server with security middleware, routing, and error handling
 */

require('dotenv').config();

const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');

// ── Route Imports ─────────────────────────────────────────────
const authRoutes        = require('./routes/authRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const documentRoutes    = require('./routes/documentRoutes');
const supportRoutes     = require('./routes/supportRoutes');
const adminRoutes       = require('./routes/adminRoutes');

// ── App Init ──────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 5000;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SECURITY MIDDLEWARE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Helmet sets secure HTTP response headers
app.use(helmet());

// CORS — only allow requests from the configured frontend origin
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Global rate limiter — 100 requests per 15 minutes per IP
const globalLimiter = rateLimit({
  windowMs : 15 * 60 * 1000,   // 15 minutes
  max      : 100,
  message  : {
    success : false,
    message : 'Too many requests from this IP. Please try again later.',
  },
  standardHeaders : true,
  legacyHeaders   : false,
});
app.use(globalLimiter);

// Strict limiter for auth endpoints — 10 requests per 15 minutes
const authLimiter = rateLimit({
  windowMs : 15 * 60 * 1000,
  max      : 10,
  message  : {
    success : false,
    message : 'Too many auth attempts. Please wait before trying again.',
  },
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GENERAL MIDDLEWARE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Parse incoming JSON with a 10mb limit (for base64 previews etc.)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP request logging (dev: colored, prod: combined)
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ROUTES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Health check — quick ping to verify server is alive
app.get('/health', (req, res) => {
  res.status(200).json({
    success   : true,
    message   : 'Quad Solutions API is running',
    version   : '1.0.0',
    timestamp : new Date().toISOString(),
    env       : process.env.NODE_ENV,
  });
});

// API routes
app.use('/api/auth',         authLimiter, authRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/documents',    documentRoutes);
app.use('/api/support',      supportRoutes);
app.use('/api/admin',        adminRoutes);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 404 HANDLER — Catches any unmatched route
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
app.use((req, res) => {
  res.status(404).json({
    success : false,
    message : `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GLOBAL ERROR HANDLER
// Must have 4 parameters for Express to treat it as error middleware
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('─── UNHANDLED ERROR ───────────────────────');
  console.error('Path   :', req.method, req.originalUrl);
  console.error('Message:', err.message);
  console.error('Stack  :', err.stack);
  console.error('────────────────────────────────────────────');

  // Multer file size error
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success : false,
      message : `File too large. Maximum size is ${process.env.MAX_FILE_SIZE_MB || 10}MB.`,
    });
  }

  // Supabase / postgres errors
  if (err.code && err.code.startsWith('23')) {
    return res.status(409).json({
      success : false,
      message : 'Database conflict error. Record may already exist.',
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    success : false,
    message : process.env.NODE_ENV === 'production'
      ? 'An internal server error occurred.'
      : err.message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// START SERVER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════╗');
  console.log('║   Quad Solutions API Server              ║');
  console.log(`║   Running on http://localhost:${PORT}       ║`);
  console.log(`║   Environment: ${process.env.NODE_ENV || 'development'}               ║`);
  console.log('╚══════════════════════════════════════════╝');
  console.log('');
});

module.exports = app;
