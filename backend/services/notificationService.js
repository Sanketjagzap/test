const Notification = require('../models/Notification');
const User = require('../models/User');
const EmailService = require('./emailService');
const SMSService = require('./smsService');

class NotificationService {
  /**
   * Send notification through one or multiple channels
   */
  static async send(notificationData) {
    try {
      const {
        tenantId,
        recipientId,
        type,
        subject,
        message,
        channels = ['EMAIL'], // Default to email
        actionUrl,
        relatedEntity,
        priority = 'NORMAL',
        metadata = {},
      } = notificationData;

      // Get recipient details
      const recipient = await User.findById(recipientId);
      if (!recipient) {
        throw new Error(`Recipient user ${recipientId} not found`);
      }

      // Create notification record
      const notification = new Notification({
        tenantId,
        recipient: recipientId,
        recipientEmail: recipient.email,
        recipientPhone: recipient.phone,
        type,
        subject,
        message,
        channels: channels.map((ch) => ({
          type: ch,
          status: 'PENDING',
        })),
        relatedEntity,
        priority,
        actionUrl,
        metadata,
        sendAt: new Date(),
      });

      // Send through each channel
      const results = {};
      for (const channel of channels) {
        try {
          if (channel === 'EMAIL') {
            const emailResult = await EmailService.send({
              to: recipient.email,
              subject: subject || `Notification: ${type}`,
              message,
              actionUrl,
              recipientName: `${recipient.firstName} ${recipient.lastName}`,
              metadata,
            });
            results.EMAIL = emailResult;
            // Update notification channel status
            const emailChannel = notification.channels.find((c) => c.type === 'EMAIL');
            if (emailChannel && emailResult.success) {
              emailChannel.status = 'SENT';
              emailChannel.sentAt = new Date();
              emailChannel.externalId = emailResult.messageId;
            } else {
              emailChannel.status = 'FAILED';
              emailChannel.failureReason = emailResult.error;
            }
          } else if (channel === 'SMS') {
            if (!recipient.phone) {
              results.SMS = { success: false, error: 'Recipient phone number not available' };
              const smsChannel = notification.channels.find((c) => c.type === 'SMS');
              if (smsChannel) {
                smsChannel.status = 'FAILED';
                smsChannel.failureReason = 'Phone number missing';
              }
              continue;
            }

            const smsResult = await SMSService.send({
              to: recipient.phone,
              message: this.truncateSMS(message),
              actionUrl,
            });
            results.SMS = smsResult;
            const smsChannel = notification.channels.find((c) => c.type === 'SMS');
            if (smsChannel && smsResult.success) {
              smsChannel.status = 'SENT';
              smsChannel.sentAt = new Date();
              smsChannel.externalId = smsResult.messageId;
            } else {
              smsChannel.status = 'FAILED';
              smsChannel.failureReason = smsResult.error;
            }
          } else if (channel === 'IN_APP') {
            // In-app notifications are just stored in DB
            const inAppChannel = notification.channels.find((c) => c.type === 'IN_APP');
            if (inAppChannel) {
              inAppChannel.status = 'SENT';
              inAppChannel.sentAt = new Date();
            }
            results.IN_APP = { success: true };
          }
        } catch (error) {
          console.error(`Error sending ${channel} notification:`, error);
          const channel_obj = notification.channels.find((c) => c.type === channel);
          if (channel_obj) {
            channel_obj.status = 'FAILED';
            channel_obj.failureReason = error.message;
          }
          results[channel] = { success: false, error: error.message };
        }
      }

      // Save notification record
      await notification.save();

      return {
        success: true,
        notificationId: notification._id,
        results,
      };
    } catch (error) {
      console.error('NotificationService.send() error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Send bulk notifications
   */
  static async sendBulk(notificationDataArray) {
    const results = [];
    for (const data of notificationDataArray) {
      const result = await this.send(data);
      results.push(result);
    }
    return results;
  }

  /**
   * Send notification based on action
   */
  static async sendByAction(action, data) {
    const { tenantId, recipientId, actor, relatedEntity, metadata } = data;

    const notificationTemplates = {
      LEAVE_APPROVED: {
        subject: 'Leave Request Approved',
        message: (d) => `Your leave request from ${d.fromDate} to ${d.toDate} has been approved.`,
        channels: ['EMAIL', 'IN_APP'],
      },
      LEAVE_REJECTED: {
        subject: 'Leave Request Rejected',
        message: (d) =>
          `Your leave request from ${d.fromDate} to ${d.toDate} has been rejected. Reason: ${d.reason}`,
        channels: ['EMAIL', 'IN_APP'],
      },
      EXPENSE_APPROVED: {
        subject: 'Expense Claim Approved',
        message: (d) => `Your expense claim of ₹${d.amount} has been approved.`,
        channels: ['EMAIL', 'IN_APP'],
      },
      EXPENSE_REJECTED: {
        subject: 'Expense Claim Rejected',
        message: (d) =>
          `Your expense claim of ₹${d.amount} has been rejected. Reason: ${d.reason}`,
        channels: ['EMAIL', 'IN_APP'],
      },
      APPROVAL_PENDING: {
        subject: 'Action Required: Approval Pending',
        message: (d) => `A ${d.entityType} request is pending your approval.`,
        channels: ['EMAIL', 'IN_APP', 'SMS'],
      },
      PAYROLL_READY: {
        subject: 'Payroll Ready for Processing',
        message: () => 'Payroll for the month is ready for processing.',
        channels: ['EMAIL', 'IN_APP'],
      },
      PROBATION_DUE: {
        subject: 'Probation Period Ending',
        message: (d) => `Probation period for ${d.employeeName} is ending on ${d.endDate}.`,
        channels: ['EMAIL', 'IN_APP'],
      },
      ATTENDANCE_ALERT: {
        subject: 'Attendance Alert',
        message: (d) => d.message,
        channels: ['EMAIL', 'SMS', 'IN_APP'],
      },
      SYSTEM_ALERT: {
        subject: 'System Alert',
        message: (d) => d.message,
        channels: ['EMAIL'],
      },
    };

    if (!notificationTemplates[action]) {
      throw new Error(`Unknown notification action: ${action}`);
    }

    const template = notificationTemplates[action];
    const message = typeof template.message === 'function' ? template.message(metadata) : template.message;

    return await this.send({
      tenantId,
      recipientId,
      type: action,
      subject: template.subject,
      message,
      channels: template.channels,
      relatedEntity,
      metadata: { ...metadata, actor },
    });
  }

  /**
   * Send approval notification to approver
   */
  static async notifyApprover(approverData) {
    const {
      tenantId,
      approverId,
      entityType,
      entityId,
      entityTitle,
      requesterName,
      actionUrl,
    } = approverData;

    return await this.send({
      tenantId,
      recipientId: approverId,
      type: 'APPROVAL_PENDING',
      subject: `Approval Required: ${entityType}`,
      message: `${requesterName} has submitted a ${entityType} for your approval: "${entityTitle}"`,
      actionUrl,
      relatedEntity: { entityType, entityId },
      priority: 'HIGH',
      channels: ['EMAIL', 'IN_APP', 'SMS'],
    });
  }

  /**
   * Get unread notifications for user
   */
  static async getUnreadNotifications(tenantId, userId, limit = 20) {
    return await Notification.find({
      tenantId,
      recipient: userId,
      isRead: false,
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId, userId) {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, recipient: userId },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
    return notification;
  }

  /**
   * Archive notification
   */
  static async archiveNotification(notificationId, userId) {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, recipient: userId },
      { isArchived: true },
      { new: true }
    );
    return notification;
  }

  /**
   * Get notification preferences for user
   */
  static async getPreferences(userId) {
    const user = await User.findById(userId).select(
      'notificationPreferences email phone'
    );
    return {
      email: user.email,
      phone: user.phone,
      preferences: user.notificationPreferences || {
        leaveApprovals: { email: true, sms: false },
        expenseApprovals: { email: true, sms: false },
        attendanceAlerts: { email: true, sms: true },
        payrollNotifications: { email: true, sms: false },
        systemAlerts: { email: true, sms: true },
      },
    };
  }

  /**
   * Update notification preferences
   */
  static async updatePreferences(userId, preferences) {
    const user = await User.findByIdAndUpdate(
      userId,
      { notificationPreferences: preferences },
      { new: true }
    );
    return user.notificationPreferences;
  }

  /**
   * Truncate message for SMS (160 chars)
   */
  static truncateSMS(message) {
    const maxLength = 160;
    if (message.length > maxLength) {
      return message.substring(0, maxLength - 3) + '...';
    }
    return message;
  }

  /**
   * Retry failed notifications
   */
  static async retryFailedNotifications(tenantId, hours = 24) {
    const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000);

    const failedNotifications = await Notification.find({
      tenantId,
      updatedAt: { $gte: cutoffTime },
      channels: {
        $elemMatch: {
          status: 'FAILED',
        },
      },
    });

    const retryResults = [];
    for (const notification of failedNotifications) {
      // Retry failed channels
      for (const channel of notification.channels) {
        if (channel.status === 'FAILED') {
          try {
            if (channel.type === 'EMAIL') {
              const emailResult = await EmailService.send({
                to: notification.recipientEmail,
                subject: notification.subject,
                message: notification.message,
              });

              if (emailResult.success) {
                channel.status = 'SENT';
                channel.externalId = emailResult.messageId;
              } else {
                channel.failureReason = emailResult.error;
              }
            } else if (channel.type === 'SMS' && notification.recipientPhone) {
              const smsResult = await SMSService.send({
                to: notification.recipientPhone,
                message: notification.message,
              });

              if (smsResult.success) {
                channel.status = 'SENT';
                channel.externalId = smsResult.messageId;
              } else {
                channel.failureReason = smsResult.error;
              }
            }
          } catch (error) {
            channel.failureReason = error.message;
          }
        }
      }
      await notification.save();
      retryResults.push({ notificationId: notification._id, updated: true });
    }

    return retryResults;
  }
}

module.exports = NotificationService;
