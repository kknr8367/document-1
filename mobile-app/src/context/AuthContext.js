import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI } from '../services/api';
import { StorageService } from '../services/storage';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await StorageService.getToken();
      const profile = await StorageService.getProfile();
      
      if (token && profile) {
        setUser(profile);
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error('Auth check error:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (phoneNumber, otp, profileData = null) => {
    try {
      console.log('AuthContext - Login called with:', phoneNumber, otp, profileData ? 'with profile' : 'without profile');
      
      try {
        // Call the backend API with or without profile data
        const response = await authAPI.verifyOTP(phoneNumber, otp, profileData);
        console.log('Backend response:', response.data);
        
        const { token, user: userData, isNewUser } = response.data;
        
        console.log('Saving token and profile to storage...');
        await StorageService.saveToken(token);
        await StorageService.saveProfile(userData);
        await StorageService.savePhone(phoneNumber);
        
        console.log('Updating state...');
        setUser(userData);
        setIsAuthenticated(true);
        
        console.log('Login successful!');
        return { success: true, isNewUser: isNewUser || false, user: userData };
      } catch (backendError) {
        console.error('Backend API error:', backendError);
        
        // Check if it's a new user requiring profile
        if (backendError.response?.data?.requiresProfile) {
          console.log('New user detected - profile required');
          return { 
            success: false, 
            requiresProfile: true,
            error: backendError.response?.data?.error || 'Profile data required for registration'
          };
        }
        
        // Other errors
        return { 
          success: false, 
          error: backendError.response?.data?.error || 'Authentication failed. Please try again.' 
        };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Login failed. Please check your OTP.' 
      };
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const updatedProfile = { ...user, ...profileData };
      await StorageService.saveProfile(updatedProfile);
      setUser(updatedProfile);
      return { success: true };
    } catch (error) {
      console.error('Update profile error:', error);
      return { success: false, error: 'Failed to update profile' };
    }
  };

  const logout = async () => {
    try {
      await StorageService.clearAll();
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const refreshProfile = async () => {
    try {
      const response = await authAPI.getMe();
      const userData = response.data.user;
      await StorageService.saveProfile(userData);
      setUser(userData);
    } catch (error) {
      console.error('Refresh profile error:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        loading,
        login,
        logout,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
