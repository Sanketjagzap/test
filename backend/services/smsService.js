const twilio = require('twilio');

class SMSService {
  static client = null;
  static phoneNumber = null;

  /**
   * Initialize Twilio client (call once at app startup)
   */
  static initialize() {
    const provider = process.env.SMS_PROVIDER || 'twilio';

    if (provider === 'twilio') {
      const accountSid = process.env.TWILIO_ACCOUNT_SID;
      const authToken = process.env.TWILIO_AUTH_TOKEN;

      if (!accountSid || !authToken) {
        console.warn('Twilio credentials not configured. SMS will not be sent.');
        return;
      }

      this.client = twilio(accountSid, authToken);
      this.phoneNumber = process.env.TWILIO_PHONE_NUMBER;
    } else if (provider === 'aws_sns') {
      // AWS SNS configuration can be added here
      console.log('SMS provider set to AWS SNS (not yet implemented)');
    }
  }

  /**
   * Send SMS
   */
  static async send(smsData) {
    try {
      if (!this.client) {
        this.initialize();
      }

      if (!this.client) {
        console.log('SMS_OUTPUT:', smsData);
        return {
          success: true,
          messageId: `mock-${Date.now()}`,
        };
      }

      const { to, message, actionUrl } = smsData;

      // Construct message
      let smsMessage = message;
      if (actionUrl) {
        smsMessage += ` ${actionUrl}`;
      }

      // Ensure message is within SMS length limit
      smsMessage = this.truncateSMS(smsMessage);

      const result = await this.client.messages.create({
        body: smsMessage,
        from: this.phoneNumber,
        to: to.startsWith('+') ? to : `+91${to}`, // Assuming India if no country code
      });

      return {
        success: true,
        messageId: result.sid,
        status: result.status,
      };
    } catch (error) {
      console.error('SMS sending error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Send bulk SMS
   */
  static async sendBulk(smsList) {
    const results = [];
    for (const sms of smsList) {
      const result = await this.send(sms);
      results.push(result);
    }
    return results;
  }

  /**
   * Send leave approval SMS
   */
  static async sendLeaveApprovalSMS(employee, leave) {
    const message = `Your leave from ${new Date(leave.fromDate).toLocaleDateString()} to ${new Date(leave.toDate).toLocaleDateString()} has been approved. -Vanavya`;

    return await this.send({
      to: employee.phone,
      message,
    });
  }

  /**
   * Send leave rejection SMS
   */
  static async sendLeaveRejectionSMS(employee, leave, reason) {
    const message = `Your leave request has been rejected. Reason: ${reason} -Vanavya`;

    return await this.send({
      to: employee.phone,
      message,
    });
  }

  /**
   * Send attendance alert SMS
   */
  static async sendAttendanceAlertSMS(employee, alertMessage) {
    const message = `Attendance Alert: ${alertMessage} -Vanavya`;

    return await this.send({
      to: employee.phone,
      message,
    });
  }

  /**
   * Send approval pending SMS to manager
   */
  static async sendApprovalPendingSMS(manager, entityType, requesterName) {
    const message = `${requesterName} has submitted a ${entityType} for your approval. Please review. -Vanavya`;

    return await this.send({
      to: manager.phone,
      message,
    });
  }

  /**
   * Send payroll notification SMS
   */
  static async sendPayrollNotificationSMS(employee, month) {
    const message = `Your salary for ${month} has been processed and will be credited soon. -Vanavya`;

    return await this.send({
      to: employee.phone,
      message,
    });
  }

  /**
   * Truncate message to 160 characters per SMS
   */
  static truncateSMS(message) {
    const maxLength = 160;
    if (message.length > maxLength) {
      return message.substring(0, maxLength - 3) + '...';
    }
    return message;
  }

  /**
   * Get SMS delivery status
   */
  static async getDeliveryStatus(messageId) {
    try {
      if (!this.client) {
        throw new Error('Twilio client not initialized');
      }

      const message = await this.client.messages(messageId).fetch();
      return {
        messageId,
        status: message.status,
        dateSent: message.dateSent,
        dateUpdated: message.dateUpdated,
      };
    } catch (error) {
      console.error('Error fetching SMS status:', error);
      return {
        messageId,
        status: 'UNKNOWN',
        error: error.message,
      };
    }
  }
}

// Initialize on module load
SMSService.initialize();

module.exports = SMSService;
