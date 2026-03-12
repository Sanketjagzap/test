const nodemailer = require('nodemailer');

class EmailService {
  static transporter = null;

  /**
   * Initialize email transporter (call once at app startup)
   */
  static initialize() {
    // Configuration for different email providers
    const emailConfig = process.env.EMAIL_PROVIDER || 'smtp';

    if (emailConfig === 'sendgrid') {
      // Using SendGrid
      this.transporter = nodemailer.createTransport({
        host: 'smtp.sendgrid.net',
        port: 587,
        auth: {
          user: 'apikey',
          pass: process.env.SENDGRID_API_KEY,
        },
      });
    } else if (emailConfig === 'gmail') {
      // Using Gmail
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.GMAIL_USER,
          pass: process.env.GMAIL_PASSWORD,
        },
      });
    } else if (emailConfig === 'smtp') {
      // Using custom SMTP
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'localhost',
        port: process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: process.env.SMTP_USER
          ? {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASSWORD,
            }
          : null,
      });
    } else {
      // Development/Testing mode - console log
      console.warn('Email service not configured. Using console output mode.');
      this.transporter = {
        sendMail: async (options) => {
          console.log('EMAIL OUTPUT:', JSON.stringify(options, null, 2));
          return { messageId: `mock-${Date.now()}` };
        },
      };
    }
  }

  /**
   * Send email with HTML template
   */
  static async send(emailData) {
    try {
      if (!this.transporter) {
        this.initialize();
      }

      const {
        to,
        subject,
        message,
        recipientName,
        actionUrl,
        metadata = {},
        htmlTemplate = null,
      } = emailData;

      // Generate HTML email if not provided
      let htmlContent = htmlTemplate;
      if (!htmlContent) {
        htmlContent = this.generateHTMLTemplate({
          subject,
          message,
          recipientName,
          actionUrl,
          ...metadata,
        });
      }

      const mailOptions = {
        from: process.env.EMAIL_FROM || 'noreply@vanavya-hrms.com',
        to: Array.isArray(to) ? to.join(',') : to,
        subject,
        text: message,
        html: htmlContent,
      };

      const info = await this.transporter.sendMail(mailOptions);

      return {
        success: true,
        messageId: info.messageId,
        response: info.response,
      };
    } catch (error) {
      console.error('Email sending error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Send bulk emails
   */
  static async sendBulk(emailList) {
    const results = [];
    for (const email of emailList) {
      const result = await this.send(email);
      results.push(result);
    }
    return results;
  }

  /**
   * Generate HTML email template
   */
  static generateHTMLTemplate(data) {
    const {
      subject,
      message,
      recipientName,
      actionUrl,
      company = 'Vanavya HRMS',
      year = new Date().getFullYear(),
    } = data;

    const backgroundColor = data.backgroundColor || '#f8f9fa';
    const accentColor = data.accentColor || '#007bff';
    const logo = data.logo || 'https://vanavya-hrms.com/logo.png';

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${subject}</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; background-color: ${backgroundColor}; padding: 20px; }
        .header { background-color: ${accentColor}; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .logo { height: 40px; margin-bottom: 10px; }
        .content { background-color: white; padding: 30px; }
        .message { margin: 20px 0; }
        .action-button { display: inline-block; background-color: ${accentColor}; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; margin: 20px 0; }
        .footer { background-color: #f0f0f0; padding: 15px; text-align: center; font-size: 12px; color: #666; border-radius: 0 0 8px 8px; }
        .divider { border-top: 1px solid #ddd; margin: 20px 0; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <img src="${logo}" alt="${company}" class="logo" />
            <h1>${subject}</h1>
        </div>
        
        <div class="content">
            ${recipientName ? `<p>Hi ${recipientName},</p>` : ''}
            
            <div class="message">
                ${message.replace(/\n/g, '<br />')}
            </div>
            
            ${
              actionUrl
                ? `
            <div style="text-align: center;">
                <a href="${actionUrl}" class="action-button">Take Action</a>
            </div>
            `
                : ''
            }
            
            <div class="divider"></div>
            
            <p style="font-size: 12px; color: #999;">
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        
        <div class="footer">
            <p>&copy; ${year} ${company}. All rights reserved.</p>
            <p>You received this email because you are a user of ${company}.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  /**
   * Send welcome email to new user
   */
  static async sendWelcomeEmail(user, tempPassword) {
    return await this.send({
      to: user.email,
      subject: 'Welcome to Vanavya HRMS',
      message: `Welcome to Vanavya HRMS! Your account has been created. Use your email and the temporary password provided to log in and change your password.`,
      recipientName: user.firstName,
      htmlTemplate: this.generateWelcomeTemplate(user, tempPassword),
    });
  }

  /**
   * Send password reset email
   */
  static async sendPasswordResetEmail(user, resetUrl) {
    return await this.send({
      to: user.email,
      subject: 'Reset Your Password - Vanavya HRMS',
      message: `Click the link below to reset your password. This link expires in 1 hour.`,
      recipientName: user.firstName,
      actionUrl: resetUrl,
    });
  }

  /**
   * Send leave approval email
   */
  static async sendLeaveApprovalEmail(employee, leave, approverName, actionUrl) {
    const message = `Your leave request from ${new Date(leave.fromDate).toLocaleDateString()} to ${new Date(leave.toDate).toLocaleDateString()} has been approved by ${approverName}.`;

    return await this.send({
      to: employee.email,
      subject: 'Your Leave Request Has Been Approved',
      message,
      recipientName: employee.firstName,
      actionUrl,
    });
  }

  /**
   * Send leave rejection email
   */
  static async sendLeaveRejectionEmail(employee, leave, approverName, rejectionReason) {
    const message = `Your leave request from ${new Date(leave.fromDate).toLocaleDateString()} to ${new Date(leave.toDate).toLocaleDateString()} has been rejected by ${approverName}. Reason: ${rejectionReason}`;

    return await this.send({
      to: employee.email,
      subject: 'Your Leave Request Has Been Rejected',
      message,
      recipientName: employee.firstName,
    });
  }

  /**
   * Send payroll notification
   */
  static async sendPayrollNotification(employee, payrollData) {
    const message = `Your salary for ${payrollData.month} has been successfully processed and will be credited to your account.`;

    return await this.send({
      to: employee.email,
      subject: 'Payroll Notification - Salary Processed',
      message,
      recipientName: employee.firstName,
    });
  }

  /**
   * Send expense approval email
   */
  static async sendExpenseApprovalEmail(employee, expense, approverName, actionUrl) {
    const message = `Your expense claim of ₹${expense.amount} has been approved by ${approverName}.`;

    return await this.send({
      to: employee.email,
      subject: 'Your Expense Claim Has Been Approved',
      message,
      recipientName: employee.firstName,
      actionUrl,
    });
  }

  /**
   * Send approval request to manager
   */
  static async sendApprovalRequestEmail(approver, requesterName, entityType, actionUrl) {
    const message = `${requesterName} has submitted a ${entityType} for your approval. Please review and take action at your earliest convenience.`;

    return await this.send({
      to: approver.email,
      subject: `Action Required: ${entityType} Approval Pending`,
      message,
      recipientName: approver.firstName,
      actionUrl,
    });
  }

  /**
   * Generate welcome email template
   */
  static generateWelcomeTemplate(user, tempPassword) {
    return `
<div>
    <p>Welcome to Vanavya HRMS, ${user.firstName}!</p>
    <p>Your account has been created and is ready to use. Here are your login details:</p>
    <p>
        <strong>Email:</strong> ${user.email}<br>
        <strong>Temporary Password:</strong> ${tempPassword}
    </p>
    <p>Please log in with these credentials and change your password immediately for security.</p>
    <p><a href="https://vanavya-hrms.com/login" class="action-button">Log In to Vanavya HRMS</a></p>
</div>
    `;
  }
}

// Initialize transporter on module load
EmailService.initialize();

module.exports = EmailService;
