const axios = require('axios');

class SMSService {
  async sendOTP(phoneNumber, otp) {
    try {
      const SMS_API_KEY = process.env.SMS_API_KEY;
      const SENDER_ID = process.env.SMS_SENDER_ID || 'GDEXMS';

      if (!SMS_API_KEY) {
        if (process.env.NODE_ENV === 'production') {
          throw new Error('SMS API key not configured - cannot send OTP in production');
        }
        // Development mode: log to console only
        console.log(`[DEV MODE] OTP for ${phoneNumber}: ${otp}`);
        return { success: true, mock: true };
      }

      const message = `Your OTP for GARUDA EXAMS is: ${otp}. Valid for 10 minutes. Do not share this code with anyone.`;

      // MSG91 API call
      const response = await axios.get('https://api.msg91.com/api/v5/flow/', {
        params: {
          authkey: SMS_API_KEY,
          mobile: phoneNumber,
          otp: otp,
          sender: SENDER_ID
        },
        timeout: 10000 // 10 second timeout
      });

      if (response.data && response.data.type === 'success') {
        return { success: true, response: response.data };
      } else {
        throw new Error(response.data.message || 'SMS sending failed');
      }
    } catch (error) {
      console.error('SMS sending error:', error.message);
      
      // In production, fail gracefully but log the error
      if (process.env.NODE_ENV === 'production') {
        throw new Error('Failed to send OTP. Please try again.');
      }
      
      throw error;
    }
  }
}

module.exports = new SMSService();
