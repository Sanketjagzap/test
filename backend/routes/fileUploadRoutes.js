const express = require('express');
const multer = require('multer');
const fileUploadController = require('../controllers/fileUploadController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Setup multer for file uploads (in-memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: process.env.MAX_FILE_SIZE || 10 * 1024 * 1024, // 10MB
  },
});

// Protect all routes
router.use(protect);

// Upload file
router.post('/upload', upload.single('file'), fileUploadController.uploadFile);

// Download file
router.get('/download/:fileId', fileUploadController.downloadFile);

// Get file metadata
router.get('/:fileId/metadata', fileUploadController.getFileMetadata);

// Get file info
router.get('/:fileId/info', fileUploadController.getFileInfo);

// Delete file
router.delete('/:fileId', authorize('EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'), fileUploadController.deleteFile);

module.exports = router;
