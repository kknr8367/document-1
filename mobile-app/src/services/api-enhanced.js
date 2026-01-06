/**
 * Enhanced API Service for Garuda Exams
 * Complete course system with documents, videos, and purchases
 */

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Backend API URL - UPDATE THIS AFTER DEPLOYMENT
const API_URL = 'https://pdf-platform-backend-15713977719.us-central1.run.app/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ==================== AUTH APIs ====================

export const sendOTP = async (phoneNumber) => {
  const response = await api.post('/auth/send-otp', { phone_number: phoneNumber });
  return response.data;
};

export const verifyOTP = async (phoneNumber, otp) => {
  const response = await api.post('/auth/verify-otp', {
    phone_number: phoneNumber,
    otp: otp,
  });
  return response.data;
};

export const completeProfile = async (profileData) => {
  const response = await api.post('/auth/complete-profile', profileData);
  return response.data;
};

// ==================== COURSE APIs ====================

export const getCourses = async () => {
  const response = await api.get('/courses');
  return response.data;
};

export const getCourseBySlug = async (slug) => {
  const response = await api.get(`/courses/${slug}`);
  return response.data;
};

export const getCourseWithStats = async (slug) => {
  const response = await api.get(`/courses/${slug}/stats`);
  return response.data;
};

// ==================== DOCUMENT APIs ====================

export const getAllDocuments = async (params = {}) => {
  const response = await api.get('/documents', { params });
  return response.data;
};

export const getDocumentsByCourse = async (courseSlug) => {
  const response = await api.get(`/documents/course/${courseSlug}`);
  return response.data;
};

export const getDocumentById = async (documentId) => {
  const response = await api.get(`/documents/${documentId}`);
  return response.data;
};

export const getDocumentAccessUrl = async (documentId) => {
  const response = await api.get(`/documents/${documentId}/access`);
  return response.data;
};

// ==================== VIDEO APIs ====================

export const getAllVideos = async (params = {}) => {
  const response = await api.get('/videos', { params });
  return response.data;
};

export const getVideosByCourse = async (courseSlug) => {
  const response = await api.get(`/videos/course/${courseSlug}`);
  return response.data;
};

export const getVideoById = async (videoId) => {
  const response = await api.get(`/videos/${videoId}`);
  return response.data;
};

export const getVideoStreamUrl = async (videoId) => {
  const response = await api.get(`/videos/${videoId}/stream`);
  return response.data;
};

// ==================== PURCHASE APIs ====================

export const getUserPurchases = async (contentType = null) => {
  const params = contentType ? { content_type: contentType } : {};
  const response = await api.get('/purchases/my-purchases', { params });
  return response.data;
};

export const checkPurchaseStatus = async (contentId, contentType) => {
  const response = await api.get('/purchases/check-status', {
    params: { content_id: contentId, content_type: contentType },
  });
  return response.data;
};

// ==================== PAYMENT APIs ====================

export const createPurchaseOrder = async (items) => {
  // items = [{content_id, content_type}]
  const response = await api.post('/payment-v2/create-order', { items });
  return response.data;
};

export const verifyPayment = async (paymentData) => {
  // paymentData = {order_id, razorpay_order_id, razorpay_payment_id, razorpay_signature}
  const response = await api.post('/payment-v2/verify', paymentData);
  return response.data;
};

export const getOrderStatus = async (orderId) => {
  const response = await api.get(`/payment-v2/order/${orderId}`);
  return response.data;
};

// ==================== USER APIs ====================

export const getUserProfile = async () => {
  const response = await api.get('/users/profile');
  return response.data;
};

export const updateUserProfile = async (profileData) => {
  const response = await api.put('/users/profile', profileData);
  return response.data;
};

// ==================== LEGACY APIs (Backward Compatibility) ====================

export const getModules = async () => {
  // Redirect to courses API
  return getCourses();
};

export const getProducts = async (moduleId) => {
  const response = await api.get('/products', {
    params: { module: moduleId },
  });
  return response.data;
};

// ==================== HELPER FUNCTIONS ====================

/**
 * Format file size
 */
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

/**
 * Format duration (seconds to mm:ss)
 */
export const formatDuration = (seconds) => {
  if (!seconds) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Format price
 */
export const formatPrice = (amount) => {
  return `₹${parseFloat(amount).toFixed(2)}`;
};

/**
 * Check if content is purchased
 */
export const isContentPurchased = (contentId, purchases) => {
  return purchases.some(p => p.content_id === contentId);
};

export default api;
