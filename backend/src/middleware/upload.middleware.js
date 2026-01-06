const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure temp directory exists (use /tmp for Cloud Run compatibility)
const tempDir = process.env.NODE_ENV === 'production' ? '/tmp/uploads' : 'uploads/temp';
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

// Configure storage (memory storage for cloud upload)
const storage = multer.memoryStorage(); // Use memory storage for direct cloud upload

// Disk storage as fallback
const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, tempDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  // Accept PDFs, images, and videos
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/quicktime',
    'video/x-msvideo', // .avi
    'video/x-matroska' // .mkv
  ];
  
  if (allowedTypes.includes(file.mimetype) || 
      file.mimetype.startsWith('image/') || 
      file.mimetype.startsWith('video/')) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, image, and video files are allowed'), false);
  }
};

// Primary upload (memory storage for cloud)
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 1024 * 1024 * 1024 // 1GB max file size for videos
  }
});

// Upload for documents (500MB limit)
const documentUpload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and image files are allowed for documents'), false);
    }
  },
  limits: {
    fileSize: 500 * 1024 * 1024 // 500MB max for documents
  }
});

// Upload for videos (2GB limit)
const videoUpload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'];
    if (allowedTypes.includes(file.mimetype) || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'), false);
    }
  },
  limits: {
    fileSize: 2048 * 1024 * 1024 // 2GB max for videos
  }
});

// Disk upload (for local development or fallback)
const diskUpload = multer({
  storage: diskStorage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 1024 * 1024 * 1024 // 1GB max file size
  }
});

module.exports = upload;
module.exports.documentUpload = documentUpload;
module.exports.videoUpload = videoUpload;
module.exports.diskUpload = diskUpload;
