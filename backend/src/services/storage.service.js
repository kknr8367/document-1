const { Storage } = require('@google-cloud/storage');
const fs = require('fs');
const path = require('path');

class StorageService {
  constructor() {
    // Initialize Google Cloud Storage with your project details
    this.projectId = process.env.GCP_PROJECT_ID || 'kamal-test-322704';
    this.bucketName = process.env.GCS_BUCKET_NAME || 'garudaexams-uploads';
    
    // Cloud Run and production environments use Application Default Credentials
    if (process.env.NODE_ENV === 'production' || process.env.K_SERVICE) {
      // K_SERVICE is set by Cloud Run
      this.storage = new Storage({ projectId: this.projectId });
      this.bucket = this.storage.bucket(this.bucketName);
      console.log(`Google Cloud Storage initialized (production): ${this.bucketName}`);
    } else if (process.env.GCP_KEY_FILE || process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      // Local development with service account key
      this.storage = new Storage({
        projectId: this.projectId,
        keyFilename: process.env.GCP_KEY_FILE || process.env.GOOGLE_APPLICATION_CREDENTIALS
      });
      this.bucket = this.storage.bucket(this.bucketName);
      console.log(`Google Cloud Storage initialized (local): ${this.bucketName}`);
    } else {
      console.warn('GCP credentials not found, using local storage fallback');
    }
  }

  /**
   * Upload course content (documents/videos) with proper folder structure
   * @param {Object} file - Multer file object
   * @param {String} courseName - Course name (SAINIK, RMS, etc.)
   * @param {String} contentType - DOCUMENT or VIDEO
   * @returns {Object} - Upload result with storage path
   */
  async uploadCourseContent(file, courseName, contentType) {
    try {
      if (!this.storage) {
        throw new Error('Cloud storage not available');
      }

      // Normalize course name for folder structure
      const normalizedCourseName = courseName.toUpperCase().replace(/\s+/g, '-');
      const folderType = contentType === 'VIDEO' ? 'videos' : 'documents';
      
      // Generate unique filename
      const timestamp = Date.now();
      const ext = path.extname(file.originalname);
      const basename = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9-_]/g, '-');
      const filename = `${basename}-${timestamp}${ext}`;
      
      // Storage path: courses/{COURSE}/documents|videos/{filename}
      const storagePath = `courses/${normalizedCourseName}/${folderType}/${filename}`;
      const blob = this.bucket.file(storagePath);

      // Read file content
      const fileContent = file.buffer || fs.readFileSync(file.path);

      await blob.save(fileContent, {
        contentType: file.mimetype,
        metadata: {
          originalName: file.originalname,
          courseName: courseName,
          contentType: contentType,
          uploadedAt: new Date().toISOString()
        },
        public: false // IMPORTANT: Files are NOT publicly accessible
      });

      // Delete temp file if it exists
      if (file.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }

      return {
        storagePath: storagePath,
        filename: filename,
        size: file.size,
        mimeType: file.mimetype
      };
    } catch (error) {
      console.error('Course content upload error:', error);
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  }

  /**
   * Generate signed URL for secure file access
   * @param {String} storagePath - Path in cloud storage
   * @param {Number} expiresInMinutes - URL expiration time (default: 60 minutes)
   * @returns {String} - Signed URL
   */
  async getSignedUrl(storagePath, expiresInMinutes = 60) {
    try {
      if (!this.storage) {
        throw new Error('Cloud storage not available');
      }

      const file = this.bucket.file(storagePath);

      // Check if file exists
      const [exists] = await file.exists();
      if (!exists) {
        throw new Error('File not found in storage');
      }

      const [url] = await file.getSignedUrl({
        version: 'v4',
        action: 'read',
        expires: Date.now() + expiresInMinutes * 60 * 1000,
      });

      return url;
    } catch (error) {
      console.error('Signed URL generation error:', error);
      throw new Error(`Failed to generate signed URL: ${error.message}`);
    }
  }

  /**
   * Generate signed URL for video streaming (longer expiration)
   */
  async getVideoStreamUrl(storagePath) {
    return this.getSignedUrl(storagePath, 240); // 4 hours for video streaming
  }

  /**
   * Generate signed URL for document download (shorter expiration)
   */
  async getDocumentDownloadUrl(storagePath) {
    return this.getSignedUrl(storagePath, 30); // 30 minutes for documents
  }

  /**
   * Generate signed upload URL for direct client-side uploads
   * @param {String} courseName - Course name
   * @param {String} contentType - 'DOCUMENT' or 'VIDEO'
   * @param {String} filename - Original filename
   * @param {String} mimeType - File MIME type
   * @returns {Object} - Upload URL and storage path
   */
  async getSignedUploadUrl(courseName, contentType, filename, mimeType) {
    try {
      if (!this.storage) {
        throw new Error('Cloud storage not available');
      }

      // Normalize course name for folder structure
      const normalizedCourseName = courseName.toUpperCase().replace(/\s+/g, '-');
      const folderType = contentType === 'VIDEO' ? 'videos' : 'documents';
      
      // Generate unique filename
      const timestamp = Date.now();
      const ext = path.extname(filename);
      const basename = path.basename(filename, ext).replace(/[^a-zA-Z0-9-_]/g, '-');
      const uniqueFilename = `${basename}-${timestamp}${ext}`;
      
      // Storage path
      const storagePath = `courses/${normalizedCourseName}/${folderType}/${uniqueFilename}`;
      const file = this.bucket.file(storagePath);

      // Generate signed URL for upload
      const [uploadUrl] = await file.getSignedUrl({
        version: 'v4',
        action: 'write',
        expires: Date.now() + 15 * 60 * 1000, // 15 minutes
        contentType: mimeType,
      });

      return {
        uploadUrl,
        storagePath,
        filename: uniqueFilename
      };
    } catch (error) {
      console.error('Signed upload URL generation error:', error);
      throw new Error(`Failed to generate upload URL: ${error.message}`);
    }
  }

  /**
   * Legacy upload method for backward compatibility
   */
  async uploadFile(file, folder = 'uploads', productId = null) {
    try {
      if (!this.storage) {
        // Fallback: save to local filesystem
        const uploadDir = path.join(__dirname, '../../uploads', folder);
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        const filename = `${Date.now()}-${file.originalname}`;
        const filepath = path.join(uploadDir, filename);
        fs.copyFileSync(file.path, filepath);
        fs.unlinkSync(file.path); // Delete temp file
        return `/uploads/${folder}/${filename}`;
      }

      // Create organized folder structure: folder/productId/filename
      const timestamp = Date.now();
      const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
      const folderPath = productId ? `${folder}/${productId}` : folder;
      const filename = `${folderPath}/${timestamp}-${safeName}`;
      const blob = this.bucket.file(filename);

      await blob.save(fs.readFileSync(file.path), {
        contentType: file.mimetype,
        metadata: {
          originalName: file.originalname,
          uploadedAt: new Date().toISOString(),
          cacheControl: 'public, max-age=31536000'
        },
        public: false
      });

      // Delete temp file
      fs.unlinkSync(file.path);

      // Generate a signed URL valid for 7 days
      const [signedUrl] = await blob.getSignedUrl({
        version: 'v4',
        action: 'read',
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      return signedUrl;
    } catch (error) {
      console.error('File upload error:', error);
      throw error;
    }
  }

  async deleteFile(fileUrl) {
    try {
      if (!this.storage) {
        // Delete from local filesystem
        const filepath = path.join(__dirname, '../..', fileUrl);
        if (fs.existsSync(filepath)) {
          fs.unlinkSync(filepath);
        }
        return true;
      }

      // Extract filename from URL or use as-is if it's a path
      let filename = fileUrl;
      if (fileUrl.includes('/')) {
        const parts = fileUrl.split('/');
        filename = parts[parts.length - 1];
      }
      
      await this.bucket.file(filename).delete();
      return true;
    } catch (error) {
      console.error('File deletion error:', error);
      return false;
    }
  }

  /**
   * Delete file by storage path
   */
  async deleteByPath(storagePath) {
    try {
      if (!this.storage) {
        return false;
      }

      const file = this.bucket.file(storagePath);
      await file.delete();
      return true;
    } catch (error) {
      console.error('File deletion error:', error);
      return false;
    }
  }

  /**
   * Get file metadata
   */
  async getFileMetadata(storagePath) {
    try {
      if (!this.storage) {
        throw new Error('Cloud storage not available');
      }

      const file = this.bucket.file(storagePath);
      const [metadata] = await file.getMetadata();
      
      return {
        name: metadata.name,
        size: parseInt(metadata.size),
        contentType: metadata.contentType,
        created: metadata.timeCreated,
        updated: metadata.updated
      };
    } catch (error) {
      console.error('Get metadata error:', error);
      throw new Error(`Failed to get file metadata: ${error.message}`);
    }
  }

  /**
   * Check if file exists in storage
   */
  async fileExists(storagePath) {
    try {
      if (!this.storage) {
        return false;
      }

      const file = this.bucket.file(storagePath);
      const [exists] = await file.exists();
      return exists;
    } catch (error) {
      return false;
    }
  }
}

module.exports = new StorageService();

module.exports = new StorageService();
