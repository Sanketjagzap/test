const fs = require('fs');
const path = require('path');
const AWS = require('aws-sdk');
const crypto = require('crypto');

class FileUploadService {
  static s3Client = null;
  static localStoragePath = null;

  /**
   * Initialize file upload service
   */
  static initialize() {
    const provider = process.env.FILE_STORAGE_PROVIDER || 'local';

    if (provider === 's3') {
      this.s3Client = new AWS.S3({
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        region: process.env.AWS_REGION || 'us-east-1',
      });
    } else if (provider === 'local') {
      this.localStoragePath = process.env.LOCAL_STORAGE_PATH || path.join(__dirname, '../../uploads');
      // Ensure directory exists
      if (!fs.existsSync(this.localStoragePath)) {
        fs.mkdirSync(this.localStoragePath, { recursive: true });
      }
    } else {
      console.warn('Unknown file storage provider:', provider);
    }

    console.log(`File upload service initialized with provider: ${provider}`);
  }

  /**
   * Upload file
   */
  static async uploadFile(fileData) {
    try {
      const {
        buffer,
        originalFilename,
        mimeType,
        tenantId,
        entityType,
        entityId,
        description = '',
      } = fileData;

      const provider = process.env.FILE_STORAGE_PROVIDER || 'local';
      const fileId = crypto.randomBytes(16).toString('hex');
      const fileExtension = path.extname(originalFilename);
      const fileName = `${fileId}${fileExtension}`;

      const metadata = {
        fileId,
        fileName,
        originalFilename,
        mimeType,
        size: buffer.length,
        tenantId,
        entityType,
        entityId,
        description,
        uploadedAt: new Date(),
        expiresAt: null, // Set if file should expire
      };

      if (provider === 's3') {
        return await this.uploadToS3(buffer, fileName, mimeType, metadata);
      } else {
        return await this.uploadToLocal(buffer, fileName, metadata);
      }
    } catch (error) {
      console.error('File upload error:', error);
      throw new Error('Failed to upload file: ' + error.message);
    }
  }

  /**
   * Upload file to AWS S3
   */
  static async uploadToS3(buffer, fileName, mimeType, metadata) {
    try {
      const key = `${metadata.tenantId}/${metadata.entityType}/${fileName}`;

      const params = {
        Bucket: process.env.AWS_S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        Metadata: {
          'original-filename': metadata.originalFilename,
          'entity-type': metadata.entityType,
          'entity-id': metadata.entityId,
        },
      };

      const result = await this.s3Client.upload(params).promise();

      return {
        success: true,
        fileId: metadata.fileId,
        fileName: metadata.fileName,
        originalFilename: metadata.originalFilename,
        size: metadata.size,
        uploadedAt: metadata.uploadedAt,
        url: result.Location,
        signedUrl: await this.getSignedUrl(key, 3600), // 1 hour
      };
    } catch (error) {
      console.error('S3 upload error:', error);
      throw error;
    }
  }

  /**
   * Upload file to local storage
   */
  static async uploadToLocal(buffer, fileName, metadata) {
    try {
      const tenantDir = path.join(this.localStoragePath, metadata.tenantId);
      const entityDir = path.join(tenantDir, metadata.entityType);

      // Ensure directories exist
      if (!fs.existsSync(entityDir)) {
        fs.mkdirSync(entityDir, { recursive: true });
      }

      const filePath = path.join(entityDir, fileName);
      fs.writeFileSync(filePath, buffer);

      // Save metadata
      const metadataPath = path.join(entityDir, `${fileName}.json`);
      fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

      return {
        success: true,
        fileId: metadata.fileId,
        fileName: metadata.fileName,
        originalFilename: metadata.originalFilename,
        size: metadata.size,
        uploadedAt: metadata.uploadedAt,
        relativePath: `/${metadata.tenantId}/${metadata.entityType}/${fileName}`,
        url: `/api/files/download/${metadata.fileId}`,
      };
    } catch (error) {
      console.error('Local upload error:', error);
      throw error;
    }
  }

  /**
   * Get signed URL for S3 file (for direct access without exposing bucket)
   */
  static async getSignedUrl(key, expirationSeconds = 3600) {
    try {
      const signedUrl = this.s3Client.getSignedUrl('getObject', {
        Bucket: process.env.AWS_S3_BUCKET,
        Key: key,
        Expires: expirationSeconds,
      });

      return signedUrl;
    } catch (error) {
      console.error('Error generating signed URL:', error);
      throw error;
    }
  }

  /**
   * Download file
   */
  static async downloadFile(fileId, tenantId) {
    try {
      const provider = process.env.FILE_STORAGE_PROVIDER || 'local';

      if (provider === 's3') {
        return await this.downloadFromS3(fileId, tenantId);
      } else {
        return await this.downloadFromLocal(fileId, tenantId);
      }
    } catch (error) {
      console.error('File download error:', error);
      throw error;
    }
  }

  /**
   * Download from S3
   */
  static async downloadFromS3(fileId, tenantId) {
    try {
      // Find metadata file or retrieve from database
      // This is a simplified approach - you could store file mappings in DB
      throw new Error('S3 download requires file mapping database (todo)');
    } catch (error) {
      console.error('S3 download error:', error);
      throw error;
    }
  }

  /**
   * Download from local storage
   */
  static async downloadFromLocal(fileId, tenantId) {
    try {
      const tenantDir = path.join(this.localStoragePath, tenantId);

      // Search for file with matching ID
      if (!fs.existsSync(tenantDir)) {
        throw new Error('File not found');
      }

      // Search recursively
      const files = this.searchFileById(tenantDir, fileId);
      if (files.length === 0) {
        throw new Error('File not found');
      }

      const filePath = files[0];
      const metadataPath = filePath + '.json';

      const fileBuffer = fs.readFileSync(filePath);
      const metadata = fs.existsSync(metadataPath)
        ? JSON.parse(fs.readFileSync(metadataPath, 'utf8'))
        : {};

      return {
        buffer: fileBuffer,
        fileName: metadata.fileName,
        originalFilename: metadata.originalFilename,
        mimeType: metadata.mimeType,
        size: metadata.size,
      };
    } catch (error) {
      console.error('Local download error:', error);
      throw error;
    }
  }

  /**
   * Search for file by ID recursively
   */
  static searchFileById(dir, fileId, results = []) {
    const files = fs.readdirSync(dir);

    files.forEach((file) => {
      const fullPath = path.join(dir, file);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        this.searchFileById(fullPath, fileId, results);
      } else if (file.startsWith(fileId)) {
        results.push(fullPath);
      }
    });

    return results;
  }

  /**
   * Delete file
   */
  static async deleteFile(fileId, tenantId) {
    try {
      const provider = process.env.FILE_STORAGE_PROVIDER || 'local';

      if (provider === 's3') {
        return await this.deleteFromS3(fileId, tenantId);
      } else {
        return await this.deleteFromLocal(fileId, tenantId);
      }
    } catch (error) {
      console.error('File deletion error:', error);
      throw error;
    }
  }

  /**
   * Delete from S3
   */
  static async deleteFromS3(fileId, tenantId) {
    // Implementation: use S3 deleteObject API
    throw new Error('S3 delete not yet implemented (todo)');
  }

  /**
   * Delete from local storage
   */
  static async deleteFromLocal(fileId, tenantId) {
    try {
      const tenantDir = path.join(this.localStoragePath, tenantId);
      const files = this.searchFileById(tenantDir, fileId);

      if (files.length === 0) {
        throw new Error('File not found');
      }

      files.forEach((file) => {
        // Delete file
        fs.unlinkSync(file);
        // Delete metadata
        if (fs.existsSync(file + '.json')) {
          fs.unlinkSync(file + '.json');
        }
      });

      return { message: 'File deleted successfully' };
    } catch (error) {
      console.error('Local deletion error:', error);
      throw error;
    }
  }

  /**
   * Get file metadata
   */
  static async getFileMetadata(fileId, tenantId) {
    try {
      const metadataPath = path.join(this.localStoragePath, tenantId);
      const files = this.searchFileById(metadataPath, fileId);

      if (files.length === 0) {
        throw new Error('File not found');
      }

      const metadataJsonPath = files[0] + '.json';
      if (!fs.existsSync(metadataJsonPath)) {
        throw new Error('Metadata not found');
      }

      const metadata = JSON.parse(fs.readFileSync(metadataJsonPath, 'utf8'));
      return metadata;
    } catch (error) {
      console.error('Error getting file metadata:', error);
      throw error;
    }
  }

  /**
   * Validate file before upload
   */
  static validateFile(file, options = {}) {
    const {
      maxSize = 10 * 1024 * 1024, // 10MB default
      allowedMimeTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ],
    } = options;

    if (!file) {
      throw new Error('No file provided');
    }

    if (file.size > maxSize) {
      throw new Error(`File size exceeds maximum limit of ${maxSize / 1024 / 1024}MB`);
    }

    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new Error(`File type not allowed. Allowed types: ${allowedMimeTypes.join(', ')}`);
    }

    return true;
  }
}

// Initialize on module load
FileUploadService.initialize();

module.exports = FileUploadService;
