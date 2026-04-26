/**
 * controllers/documentController.js
 * Handles document upload, retrieval, and deletion using Supabase Storage.
 * Files are stored at: documents/{user_id}/{application_id}/{filename}
 */

const multer           = require('multer');
const { v4: uuidv4 }  = require('uuid');
const { adminClient }  = require('../config/supabaseClient');
const response         = require('../utils/apiResponse');

// ── Multer: In-memory storage (we stream to Supabase, not disk) ─
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

const MAX_FILE_SIZE = (parseInt(process.env.MAX_FILE_SIZE_MB) || 10) * 1024 * 1024;

const multerStorage = multer.memoryStorage();

const multerFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, JPEG, PNG, and WebP files are allowed.'), false);
  }
};

const upload = multer({
  storage  : multerStorage,
  fileFilter: multerFilter,
  limits   : { fileSize: MAX_FILE_SIZE },
});

// Export the multer middleware for use in routes
const uploadMiddleware = upload.single('file');

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UPLOAD DOCUMENT
// POST /api/documents/upload
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const uploadDocument = async (req, res) => {
  try {
    // Multer attaches file to req.file
    if (!req.file) {
      return response.badRequest(res, 'No file provided. Please attach a file to upload.');
    }

    const { application_id, document_type } = req.body;
    const userId = req.user.id;

    if (!application_id) {
      return response.badRequest(res, 'application_id is required.');
    }

    // ── Verify the application belongs to this user ────────────
    const { data: app, error: appError } = await adminClient
      .from('applications')
      .select('id, status, user_id')
      .eq('id', application_id)
      .eq('user_id', userId)
      .single();

    if (appError || !app) {
      return response.notFound(res, 'Application not found or access denied.');
    }

    if (app.status === 'approved' || app.status === 'rejected') {
      return response.badRequest(
        res,
        `Cannot upload documents to a ${app.status} application.`
      );
    }

    // ── Build storage path ────────────────────────────────────
    // Path format: {user_id}/{application_id}/{uuid}-{original_name}
    const fileExtension = req.file.originalname.split('.').pop().toLowerCase();
    const safeFileName  = req.file.originalname
      .replace(/[^a-zA-Z0-9.-]/g, '_')  // Sanitize filename
      .toLowerCase();
    const storagePath   = `${userId}/${application_id}/${uuidv4()}-${safeFileName}`;

    // ── Upload to Supabase Storage ────────────────────────────
    const { data: storageData, error: storageError } = await adminClient.storage
      .from('documents')
      .upload(storagePath, req.file.buffer, {
        contentType : req.file.mimetype,
        upsert      : false,           // Don't overwrite — each upload gets unique UUID
        cacheControl: '3600',
      });

    if (storageError) {
      console.error('Supabase storage upload error:', storageError);
      return response.serverError(res, 'Failed to upload file. Please try again.');
    }

    // ── Insert document record in database ────────────────────
    const { data: doc, error: dbError } = await adminClient
      .from('documents')
      .insert({
        application_id,
        user_id   : userId,
        file_name : req.file.originalname,
        file_url  : storageData.path,        // Storage path (not public URL)
        file_type : document_type || 'other',
        mime_type : req.file.mimetype,
        file_size : req.file.size,
      })
      .select()
      .single();

    if (dbError) {
      console.error('Document DB insert error:', dbError);
      // Clean up: remove uploaded file since DB insert failed
      await adminClient.storage.from('documents').remove([storagePath]);
      return response.serverError(res, 'Failed to save document record.');
    }

    // ── Log the upload ─────────────────────────────────────────
    await adminClient.from('activity_log').insert({
      user_id    : userId,
      action     : 'document_uploaded',
      entity_type: 'document',
      entity_id  : doc.id,
      metadata   : {
        application_id,
        file_name: req.file.originalname,
        file_type: document_type || 'other',
        file_size: req.file.size,
      },
    });

    return response.created(res, 'Document uploaded successfully.', { document: doc });
  } catch (err) {
    console.error('uploadDocument error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET DOCUMENTS FOR AN APPLICATION
// GET /api/documents/:applicationId
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getDocuments = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const userId = req.user.id;
    const isAdmin = ['admin', 'super_admin'].includes(req.profile.role);

    // Verify access: user owns the application, or user is admin
    if (!isAdmin) {
      const { data: app, error: appError } = await adminClient
        .from('applications')
        .select('id')
        .eq('id', applicationId)
        .eq('user_id', userId)
        .single();

      if (appError || !app) {
        return response.forbidden(res, 'Access denied to these documents.');
      }
    }

    const { data, error } = await adminClient
      .from('documents')
      .select('id, file_name, file_url, file_type, mime_type, file_size, is_verified, notes, uploaded_at')
      .eq('application_id', applicationId)
      .order('uploaded_at', { ascending: false });

    if (error) {
      console.error('getDocuments error:', error);
      return response.serverError(res, 'Failed to retrieve documents.');
    }

    return response.success(res, 'Documents retrieved successfully.', { documents: data });
  } catch (err) {
    console.error('getDocuments error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET SIGNED URL (for viewing/downloading a file)
// GET /api/documents/:documentId/url
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getSignedUrl = async (req, res) => {
  try {
    const { documentId } = req.params;
    const userId = req.user.id;
    const isAdmin = ['admin', 'super_admin'].includes(req.profile.role);

    // Fetch document record
    const { data: doc, error: docError } = await adminClient
      .from('documents')
      .select('id, file_url, file_name, user_id, application_id')
      .eq('id', documentId)
      .single();

    if (docError || !doc) {
      return response.notFound(res, 'Document not found.');
    }

    // Check ownership
    if (!isAdmin && doc.user_id !== userId) {
      return response.forbidden(res, 'Access denied to this document.');
    }

    // Generate a signed URL valid for 1 hour (3600 seconds)
    const { data: urlData, error: urlError } = await adminClient.storage
      .from('documents')
      .createSignedUrl(doc.file_url, 3600, {
        download: false, // Set true to force download dialog
      });

    if (urlError) {
      console.error('Signed URL error:', urlError);
      return response.serverError(res, 'Failed to generate file URL.');
    }

    return response.success(res, 'Signed URL generated successfully.', {
      url       : urlData.signedUrl,
      file_name : doc.file_name,
      expires_in: 3600,
    });
  } catch (err) {
    console.error('getSignedUrl error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET SIGNED DOWNLOAD URL
// GET /api/documents/:documentId/download
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const getDownloadUrl = async (req, res) => {
  // Same as getSignedUrl but forces download
  req.forceDownload = true;
  try {
    const { documentId } = req.params;
    const userId  = req.user.id;
    const isAdmin = ['admin', 'super_admin'].includes(req.profile.role);

    const { data: doc, error: docError } = await adminClient
      .from('documents')
      .select('id, file_url, file_name, user_id')
      .eq('id', documentId)
      .single();

    if (docError || !doc) {
      return response.notFound(res, 'Document not found.');
    }

    if (!isAdmin && doc.user_id !== userId) {
      return response.forbidden(res, 'Access denied to this document.');
    }

    const { data: urlData, error: urlError } = await adminClient.storage
      .from('documents')
      .createSignedUrl(doc.file_url, 3600, { download: true });

    if (urlError) {
      return response.serverError(res, 'Failed to generate download URL.');
    }

    return response.success(res, 'Download URL generated.', {
      url      : urlData.signedUrl,
      file_name: doc.file_name,
    });
  } catch (err) {
    console.error('getDownloadUrl error:', err);
    return response.serverError(res);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DELETE DOCUMENT
// DELETE /api/documents/:documentId
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const deleteDocument = async (req, res) => {
  try {
    const { documentId } = req.params;
    const userId  = req.user.id;
    const isAdmin = ['admin', 'super_admin'].includes(req.profile.role);

    // Fetch document
    const { data: doc, error: docError } = await adminClient
      .from('documents')
      .select('id, file_url, user_id, application_id')
      .eq('id', documentId)
      .single();

    if (docError || !doc) {
      return response.notFound(res, 'Document not found.');
    }

    // Check ownership
    if (!isAdmin && doc.user_id !== userId) {
      return response.forbidden(res, 'You can only delete your own documents.');
    }

    // Verify application is still pending (users can't remove docs from reviewed apps)
    if (!isAdmin) {
      const { data: app } = await adminClient
        .from('applications')
        .select('status')
        .eq('id', doc.application_id)
        .single();

      if (app && app.status !== 'pending') {
        return response.badRequest(
          res,
          `Cannot remove documents from a ${app.status} application.`
        );
      }
    }

    // Delete from Supabase Storage
    const { error: storageError } = await adminClient.storage
      .from('documents')
      .remove([doc.file_url]);

    if (storageError) {
      console.error('Storage delete error:', storageError);
      // Continue to delete DB record even if storage delete fails
    }

    // Delete from database
    const { error: dbError } = await adminClient
      .from('documents')
      .delete()
      .eq('id', documentId);

    if (dbError) {
      console.error('Document DB delete error:', dbError);
      return response.serverError(res, 'Failed to delete document record.');
    }

    return response.success(res, 'Document deleted successfully.');
  } catch (err) {
    console.error('deleteDocument error:', err);
    return response.serverError(res);
  }
};

module.exports = {
  uploadMiddleware,
  uploadDocument,
  getDocuments,
  getSignedUrl,
  getDownloadUrl,
  deleteDocument,
};
