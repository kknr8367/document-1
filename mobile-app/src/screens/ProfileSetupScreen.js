import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { userAPI } from '../services/api';

export default function ProfileSetupScreen({ route, navigation }) {
  const { user, updateProfile, login } = useAuth();
  const { phoneNumber, otp, isNewUser } = route.params || {};
  
  const [formData, setFormData] = useState({
    fullName: user?.name || '',
    school: user?.school || '',
    village: user?.village || '',
    class: user?.class || '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!formData.fullName.trim()) {
      if (Platform.OS === 'web') {
        alert('Please enter your name');
      } else {
        Alert.alert('Error', 'Please enter your name');
      }
      return;
    }
    if (!formData.school.trim()) {
      if (Platform.OS === 'web') {
        alert('Please enter your school');
      } else {
        Alert.alert('Error', 'Please enter your school');
      }
      return;
    }
    if (!formData.village.trim()) {
      if (Platform.OS === 'web') {
        alert('Please enter your village');
      } else {
        Alert.alert('Error', 'Please enter your village');
      }
      return;
    }
    if (!formData.class.trim()) {
      if (Platform.OS === 'web') {
        alert('Please enter your class');
      } else {
        Alert.alert('Error', 'Please enter your class');
      }
      return;
    }

    setLoading(true);
    try {
      // If this is a new user registration, complete the login with profile data
      if (isNewUser && phoneNumber && otp) {
        console.log('Completing registration with profile data...');
        const profileData = {
          name: formData.fullName,
          school: formData.school,
          village: formData.village,
          class: formData.class,
        };
        
        const result = await login(phoneNumber, otp, profileData);
        
        if (result.success) {
          navigation.replace('MainTabs');
        } else {
          if (Platform.OS === 'web') {
            alert(result.error || 'Registration failed. Please try again.');
          } else {
            Alert.alert('Error', result.error || 'Registration failed. Please try again.');
          }
        }
      } else {
        // Existing user updating profile
        await userAPI.updateProfile(formData);
        await updateProfile({ ...formData, isProfileComplete: true });
        navigation.replace('MainTabs');
      }
    } catch (error) {
      console.error('Profile setup error:', error);
      if (Platform.OS === 'web') {
        alert('Failed to update profile. Please try again.');
      } else {
        Alert.alert('Error', 'Failed to update profile. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {isNewUser ? 'Register Your Account 📝' : 'Complete Your Profile 📝'}
          </Text>
          <Text style={styles.subtitle}>
            {isNewUser ? 'Please provide your details to complete registration' : 'Help us personalize your experience'}
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              value={formData.fullName}
              onChangeText={(text) =>
                setFormData({ ...formData, fullName: text })
              }
              editable={!loading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>School *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Navodaya Vidyalaya"
              value={formData.school}
              onChangeText={(text) =>
                setFormData({ ...formData, school: text })
              }
              editable={!loading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Village/City *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your village or city"
              value={formData.village}
              onChangeText={(text) =>
                setFormData({ ...formData, village: text })
              }
              editable={!loading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Class *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 10th, 12th"
              value={formData.class}
              onChangeText={(text) =>
                setFormData({ ...formData, class: text })
              }
              editable={!loading}
            />
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Continue</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 60,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  form: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    height: 56,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#1f2937',
    backgroundColor: '#f9fafb',
  },
  button: {
    backgroundColor: '#667eea',
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    elevation: 2,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  buttonDisabled: {
    backgroundColor: '#9ca3af',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
