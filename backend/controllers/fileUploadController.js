const FileUploadService = require('../services/fileUploadService');

// Upload file
exports.uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' });
    }

    const { tenantId } = req;
    const userId = req.user.id;
    const { entityType, entityId, description } = req.body;

    if (!entityType || !entityId) {
      return res.status(400).json({
        message: 'Entity type and entity ID are required',
      });
    }

    // Validate file
    FileUploadService.validateFile(req.file);

    // Upload file
    const result = await FileUploadService.uploadFile({
      buffer: req.file.buffer,
      originalFilename: req.file.originalname,
      mimeType: req.file.mimetype,
      tenantId,
      entityType,
      entityId,
      description,
    });

    // Log audit
    const auditLog = require('./auditLoggingHelper');
    await auditLog.manualAuditLog({
      tenantId,
      entityType: 'FileUpload',
      entityId: result.fileId,
      action: 'CREATE',
      oldData: {},
      newData: { ...result },
      userId,
      description: `Uploaded file: ${req.file.originalname}`,
    });

    res.status(201).json({
      message: 'File uploaded successfully',
      data: result,
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    res.status(400).json({
      message: error.message || 'Error uploading file',
    });
  }
};

// Download file
exports.downloadFile = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { tenantId } = req;

    const file = await FileUploadService.downloadFile(fileId, tenantId);

    res.set('Content-Disposition', `attachment; filename="${file.originalFilename}"`);
    res.set('Content-Type', file.mimeType);
    res.send(file.buffer);
  } catch (error) {
    console.error('Error downloading file:', error);
    res.status(400).json({ message: error.message || 'Error downloading file' });
  }
};

// Get file metadata
exports.getFileMetadata = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { tenantId } = req;

    const metadata = await FileUploadService.getFileMetadata(fileId, tenantId);

    res.json({ data: metadata });
  } catch (error) {
    console.error('Error getting file metadata:', error);
    res.status(400).json({ message: error.message || 'Error getting metadata' });
  }
};

// Delete file
exports.deleteFile = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { tenantId } = req;
    const userId = req.user.id;

    const result = await FileUploadService.deleteFile(fileId, tenantId);

    // Log audit
    const auditLog = require('./auditLoggingHelper');
    await auditLog.manualAuditLog({
      tenantId,
      entityType: 'FileUpload',
      entityId: fileId,
      action: 'DELETE',
      oldData: {},
      newData: {},
      userId,
      description: `Deleted file: ${fileId}`,
    });

    res.json({
      message: 'File deleted successfully',
      data: result,
    });
  } catch (error) {
    console.error('Error deleting file:', error);
    res.status(400).json({ message: error.message || 'Error deleting file' });
  }
};

// Get file info (for preview, etc.)
exports.getFileInfo = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { tenantId } = req;

    const metadata = await FileUploadService.getFileMetadata(fileId, tenantId);

    res.json({
      data: {
        fileId: metadata.fileId,
        originalFilename: metadata.originalFilename,
        size: metadata.size,
        mimeType: metadata.mimeType,
        uploadedAt: metadata.uploadedAt,
        description: metadata.description,
      },
    });
  } catch (error) {
    console.error('Error getting file info:', error);
    res.status(400).json({ message: error.message || 'Error getting file info' });
  }
};
