import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  TOKEN: 'userToken',
  PROFILE: 'userProfile',
  PHONE: 'userPhone',
};

export const StorageService = {
  // Token management
  async saveToken(token) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.TOKEN, token);
    } catch (error) {
      console.error('Error saving token:', error);
    }
  },

  async getToken() {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.TOKEN);
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  },

  async removeToken() {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.TOKEN);
    } catch (error) {
      console.error('Error removing token:', error);
    }
  },

  // Profile management
  async saveProfile(profile) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    } catch (error) {
      console.error('Error saving profile:', error);
    }
  },

  async getProfile() {
    try {
      const profile = await AsyncStorage.getItem(STORAGE_KEYS.PROFILE);
      return profile ? JSON.parse(profile) : null;
    } catch (error) {
      console.error('Error getting profile:', error);
      return null;
    }
  },

  async removeProfile() {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.PROFILE);
    } catch (error) {
      console.error('Error removing profile:', error);
    }
  },

  // Phone number
  async savePhone(phone) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PHONE, phone);
    } catch (error) {
      console.error('Error saving phone:', error);
    }
  },

  async getPhone() {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.PHONE);
    } catch (error) {
      console.error('Error getting phone:', error);
      return null;
    }
  },

  // Clear all
  async clearAll() {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.TOKEN,
        STORAGE_KEYS.PROFILE,
        STORAGE_KEYS.PHONE,
      ]);
    } catch (error) {
      console.error('Error clearing storage:', error);
    }
  },
};
