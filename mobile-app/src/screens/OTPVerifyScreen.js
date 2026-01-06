import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';

export default function OTPVerifyScreen({ route, navigation }) {
  const { phoneNumber } = route.params;
  const { login } = useAuth();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const inputRefs = useRef([]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleOtpChange = (value, index) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (newOtp.every((digit) => digit !== '') && newOtp.join('').length === 6) {
      handleVerifyOTP(newOtp.join(''));
    }
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async (otpValue = otp.join('')) => {
    console.log('Verifying OTP:', otpValue);
    
    if (otpValue.length !== 6) {
      if (Platform.OS === 'web') {
        alert('Please enter complete 6-digit OTP');
      } else {
        Alert.alert('Error', 'Please enter complete OTP');
      }
      return;
    }

    setLoading(true);
    try {
      console.log('Calling login with:', phoneNumber, otpValue);
      const result = await login(phoneNumber, otpValue);
      console.log('Login result:', result);
      
      if (result.success) {
        console.log('Login successful, isNewUser:', result.isNewUser);
        if (result.isNewUser || !result.user.isProfileComplete) {
          navigation.replace('ProfileSetup', { phoneNumber, otp: otpValue });
        } else {
          navigation.replace('Main');
        }
      } else if (result.requiresProfile) {
        console.log('New user - navigating to registration');
        // New user needs to register with profile
        navigation.replace('ProfileSetup', { 
          phoneNumber, 
          otp: otpValue,
          isNewUser: true 
        });
      } else {
        console.error('Login failed:', result.error);
        if (Platform.OS === 'web') {
          alert(result.error || 'Invalid OTP. Please try again.');
        } else {
          Alert.alert('Error', result.error);
        }
        setOtp(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch (error) {
      console.error('Error verifying OTP:', error);
      if (Platform.OS === 'web') {
        alert('Invalid OTP. Please try again.');
      } else {
        Alert.alert('Error', 'Invalid OTP. Please try again.');
      }
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setResendLoading(true);
    try {
      // DUMMY OTP MODE - Just reset timer
      setTimer(60);
      if (Platform.OS === 'web') {
        alert('TEST MODE: Enter any 6-digit OTP to login (e.g., 123456)');
      } else {
        Alert.alert('Test Mode', 'Enter any 6-digit OTP to login (e.g., 123456)');
      }
      
      // To use real backend OTP, uncomment below:
      // await authAPI.sendOTP(phoneNumber);
      // Alert.alert('Success', 'OTP sent successfully!');
    } catch (error) {
      if (Platform.OS === 'web') {
        alert('Failed to resend OTP');
      } else {
        Alert.alert('Error', 'Failed to resend OTP');
      }
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Verify OTP 🔐</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code sent to{'\n'}
            <Text style={styles.phone}>{phoneNumber}</Text>
          </Text>
        </View>

        <View style={styles.otpContainer}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => (inputRefs.current[index] = ref)}
              style={[
                styles.otpInput,
                digit && styles.otpInputFilled,
              ]}
              value={digit}
              onChangeText={(value) => handleOtpChange(value, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              keyboardType="number-pad"
              maxLength={1}
              editable={!loading}
              autoFocus={index === 0}
            />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={() => handleVerifyOTP()}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Verify OTP</Text>
          )}
        </TouchableOpacity>

        <View style={styles.resendContainer}>
          {timer > 0 ? (
            <Text style={styles.timer}>
              Resend OTP in {timer}s
            </Text>
          ) : (
            <TouchableOpacity
              onPress={handleResendOTP}
              disabled={resendLoading}
            >
              <Text style={styles.resendText}>
                {resendLoading ? 'Sending...' : 'Resend OTP'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>Change Number</Text>
        </TouchableOpacity>
      </View>
    </View>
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
    alignItems: 'center',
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
    textAlign: 'center',
    lineHeight: 24,
  },
  phone: {
    fontWeight: '600',
    color: '#667eea',
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  otpInput: {
    width: 50,
    height: 60,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '600',
    color: '#1f2937',
    backgroundColor: '#f9fafb',
  },
  otpInputFilled: {
    borderColor: '#667eea',
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#667eea',
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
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
  resendContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  timer: {
    fontSize: 14,
    color: '#6b7280',
  },
  resendText: {
    fontSize: 16,
    color: '#667eea',
    fontWeight: '600',
  },
  backButton: {
    alignItems: 'center',
    padding: 8,
  },
  backText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '500',
  },
});
