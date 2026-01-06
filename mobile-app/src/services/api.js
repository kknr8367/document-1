import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Backend API URL from admin-frontend
const API_BASE_URL = 'https://pdf-platform-backend-15713977719.us-central1.run.app/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired, clear storage
      await AsyncStorage.removeItem('userToken');
      await AsyncStorage.removeItem('userProfile');
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  sendOTP: (phoneNumber) => api.post('/auth/mobile/send-otp', { phoneNumber }),
  verifyOTP: (phoneNumber, otp, profileData = null) => {
    const payload = { phoneNumber, otp };
    if (profileData) {
      payload.profileData = profileData;
    }
    return api.post('/auth/mobile/verify-otp', payload);
  },
  getMe: () => api.get('/auth/me'),
};

// User API
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  getDownloads: () => api.get('/users/downloads'),
  getPurchases: () => api.get('/users/purchases'),
};

// Modules API (Categories)
export const modulesAPI = {
  getAll: () => api.get('/modules'),
  getById: (id) => api.get(`/modules/${id}`),
};

// Products API
export const productsAPI = {
  getAll: (params) => api.get('/products', { params }), // ?module=id&search=query&page=1&limit=20
  getById: (id) => api.get(`/products/${id}`),
  getByModule: (moduleId) => api.get(`/products?module=${moduleId}`),
  search: (query) => api.get(`/products/search?q=${query}`),
};

// Orders API
export const ordersAPI = {
  create: (productId, paymentMethod) => 
    api.post('/orders', { productId, paymentMethod }),
  getMyOrders: () => api.get('/orders/my-orders'),
  getById: (id) => api.get(`/orders/${id}`),
};

// Payment API
export const paymentAPI = {
  createRazorpayOrder: (orderId) => 
    api.post('/payments/create-order', { orderId }),
  verifyPayment: (paymentData) => 
    api.post('/payments/verify', paymentData),
};

// Courses API
export const coursesAPI = {
  getAll: () => api.get('/courses'),
  getBySlug: (slug) => api.get(`/courses/${slug}`),
};

// Documents API
export const documentsAPI = {
  getAll: (params) => api.get('/documents', { params }),
  getByCourse: (courseSlug) => api.get(`/documents/course/${courseSlug}`),
  getById: (id) => api.get(`/documents/${id}`),
  getAccessUrl: (id) => api.get(`/documents/${id}/access`),
};

// Videos API
export const videosAPI = {
  getAll: (params) => api.get('/videos', { params }),
  getByCourse: (courseSlug) => api.get(`/videos/course/${courseSlug}`),
  getById: (id) => api.get(`/videos/${id}`),
  getStreamUrl: (id) => api.get(`/videos/${id}/stream`),
};

// Purchases API
export const purchasesAPI = {
  getMyPurchases: () => api.get('/purchases/my-purchases'),
  checkStatus: (contentId, contentType) => 
    api.get('/purchases/check-status', { 
      params: { content_id: contentId, content_type: contentType } 
    }),
  createPurchase: (contentId, contentType, price) => 
    api.post('/purchases/create', { 
      content_id: contentId, 
      content_type: contentType,
      amount: price 
    }),
};

export default api;
