import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { authAPI } from '../services/api';

export default function LoginScreen({ navigation }) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);

  const validatePhone = (phone) => {
    // Remove spaces and validate format
    const cleaned = phone.replace(/\s/g, '');
    return /^\+?[1-9]\d{9,14}$/.test(cleaned);
  };

  const handleSendOTP = async () => {
    console.log('Send OTP button clicked');
    console.log('Phone number:', phoneNumber);
    
    if (!phoneNumber.trim()) {
      if (Platform.OS === 'web') {
        alert('Please enter your mobile number');
      } else {
        Alert.alert('Error', 'Please enter your mobile number');
      }
      return;
    }

    const formattedPhone = phoneNumber.startsWith('+') 
      ? phoneNumber 
      : `+91${phoneNumber}`;

    console.log('Formatted phone:', formattedPhone);

    if (!validatePhone(formattedPhone)) {
      if (Platform.OS === 'web') {
        alert('Please enter a valid mobile number (10 digits)');
      } else {
        Alert.alert('Error', 'Please enter a valid mobile number');
      }
      return;
    }

    setLoading(true);
    try {
      // DUMMY OTP MODE - Bypass actual OTP sending
      console.log('Navigating to OTP screen...');
      
      // Direct navigation without Alert for web compatibility
      if (Platform.OS === 'web') {
        alert('TEST MODE: Enter any 6-digit OTP to login (e.g., 123456)');
      }
      
      navigation.navigate('OTPVerify', { phoneNumber: formattedPhone });
      
      // To use real backend OTP, uncomment below:
      // await authAPI.sendOTP(formattedPhone);
      // navigation.navigate('OTPVerify', { phoneNumber: formattedPhone });
    } catch (error) {
      console.error('Error sending OTP:', error);
      if (Platform.OS === 'web') {
        alert('Failed to send OTP. Please try again.');
      } else {
        Alert.alert('Error', error.response?.data?.error || 'Failed to send OTP. Please try again.');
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
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Welcome! 👋</Text>
          <Text style={styles.subtitle}>
            Login to access Navodaya & Sainik School PDFs
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Mobile Number</Text>
          <View style={styles.phoneInput}>
            <Text style={styles.countryCode}>+91</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter 10-digit mobile number"
              keyboardType="phone-pad"
              maxLength={10}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              editable={!loading}
            />
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSendOTP}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Send OTP</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.info}>
            You'll receive a 6-digit OTP on your mobile number
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    marginBottom: 48,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    lineHeight: 24,
  },
  form: {
    width: '100%',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  phoneInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    marginBottom: 24,
    backgroundColor: '#f9fafb',
  },
  countryCode: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    paddingLeft: 16,
    paddingRight: 8,
  },
  input: {
    flex: 1,
    height: 56,
    fontSize: 16,
    color: '#1f2937',
    paddingRight: 16,
  },
  button: {
    backgroundColor: '#667eea',
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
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
  info: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});
