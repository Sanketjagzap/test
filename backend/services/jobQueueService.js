const Queue = require('bull');
const redis = require('redis');
const EmailService = require('./emailService');
const SMSService = require('./smsService');
const Notification = require('../models/Notification');

class JobQueueService {
  static queues = {};
  static redisClient = null;

  /**
   * Initialize Redis connection and queues
   */
  static initialize() {
    try {
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

      // Create notification queue
      this.queues.notifications = new Queue('notifications', redisUrl);
      this.queues.emails = new Queue('emails', redisUrl);
      this.queues.sms = new Queue('sms', redisUrl);
      this.queues.payroll = new Queue('payroll', redisUrl);
      this.queues.reports = new Queue('reports', redisUrl);
      this.queues.reminders = new Queue('reminders', redisUrl);

      // Setup job processors
      this.setupNotificationProcessor();
      this.setupEmailProcessor();
      this.setupSMSProcessor();
      this.setupPayrollProcessor();
      this.setupReportProcessor();
      this.setupReminderProcessor();

      // Setup event handlers
      this.setupEventHandlers();

      console.log('Job Queue Service initialized successfully');
    } catch (error) {
      console.error('Error initializing Job Queue Service:', error);
      console.warn('Job queue will not be available. Notifications will be sent synchronously.');
    }
  }

  /**
   * Setup Email Queue Processor
   */
  static setupEmailProcessor() {
    this.queues.emails.process(3, async (job) => {
      const { to, subject, message, recipientName, actionUrl, metadata } = job.data;

      try {
        const result = await EmailService.send({
          to,
          subject,
          message,
          recipientName,
          actionUrl,
          metadata,
        });

        if (!result.success) {
          throw new Error(result.error);
        }

        job.progress(100);
        return { success: true, messageId: result.messageId };
      } catch (error) {
        console.error('Email job failed:', error);
        throw error; // Will retry
      }
    });

    this.queues.emails.on('failed', (job, err) => {
      console.error(`Email job ${job.id} failed:`, err.message);
      // Could schedule retry with exponential backoff
    });

    this.queues.emails.on('completed', (job) => {
      console.log(`Email job ${job.id} completed`);
    });
  }

  /**
   * Setup SMS Queue Processor
   */
  static setupSMSProcessor() {
    this.queues.sms.process(2, async (job) => {
      const { to, message, actionUrl } = job.data;

      try {
        const result = await SMSService.send({
          to,
          message,
          actionUrl,
        });

        if (!result.success) {
          throw new Error(result.error);
        }

        job.progress(100);
        return { success: true, messageId: result.messageId };
      } catch (error) {
        console.error('SMS job failed:', error);
        throw error;
      }
    });

    this.queues.sms.on('failed', (job, err) => {
      console.error(`SMS job ${job.id} failed:`, err.message);
    });
  }

  /**
   * Setup Notification Queue Processor
   */
  static setupNotificationProcessor() {
    this.queues.notifications.process(5, async (job) => {
      const { notificationData } = job.data;

      try {
        // Send notification (delegates to email/sms queues)
        const result = await this.sendNotification(notificationData);
        job.progress(100);
        return result;
      } catch (error) {
        console.error('Notification job failed:', error);
        throw error;
      }
    });
  }

  /**
   * Setup Payroll Queue Processor
   */
  static setupPayrollProcessor() {
    this.queues.payroll.process(1, async (job) => {
      const { tenantId, month, year } = job.data;

      try {
        job.progress(10);
        console.log(`Processing payroll for ${month}/${year}`);

        // Payroll processing logic would go here
        // This is a placeholder
        job.progress(100);

        return { success: true, month, year };
      } catch (error) {
        console.error('Payroll job failed:', error);
        throw error;
      }
    });
  }

  /**
   * Setup Report Queue Processor
   */
  static setupReportProcessor() {
    this.queues.reports.process(async (job) => {
      const { reportType, filters } = job.data;

      try {
        job.progress(20);
        console.log(`Generating ${reportType} report`);

        // Report generation logic would go here
        job.progress(100);

        return { success: true, reportType };
      } catch (error) {
        console.error('Report job failed:', error);
        throw error;
      }
    });
  }

  /**
   * Setup Reminder Queue Processor
   */
  static setupReminderProcessor() {
    this.queues.reminders.process(async (job) => {
      const { reminderType, data } = job.data;

      try {
        // Send reminders based on type
        // E.g., probation ending, birthday, training due, etc.
        return { success: true, reminderType };
      } catch (error) {
        console.error('Reminder job failed:', error);
        throw error;
      }
    });

    // Schedule reminders to run daily at 6 AM
    this.queues.reminders.add({}, { repeat: { cron: '0 6 * * *' } });
  }

  /**
   * Setup event handlers for all queues
   */
  static setupEventHandlers() {
    for (const [queueName, queue] of Object.entries(this.queues)) {
      queue.on('error', (error) => {
        console.error(`Queue ${queueName} error:`, error);
      });

      queue.on('waiting', (jobId) => {
        console.log(`Job ${jobId} is waiting in queue ${queueName}`);
      });

      queue.on('active', (job) => {
        console.log(`Job ${job.id} is being processed in queue ${queueName}`);
      });

      queue.on('stalled', (job) => {
        console.warn(`Job ${job.id} stalled in queue ${queueName}`);
      });
    }
  }

  /**
   * Queue an email job
   */
  static async queueEmail(emailData) {
    try {
      if (!this.queues.emails) {
        // Fallback to synchronous sending if queue not available
        return await EmailService.send(emailData);
      }

      const job = await this.queues.emails.add(emailData, {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
      });

      return { success: true, jobId: job.id };
    } catch (error) {
      console.error('Error queuing email:', error);
      // Fallback to synchronous sending
      return await EmailService.send(emailData);
    }
  }

  /**
   * Queue an SMS job
   */
  static async queueSMS(smsData) {
    try {
      if (!this.queues.sms) {
        return await SMSService.send(smsData);
      }

      const job = await this.queues.sms.add(smsData, {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
      });

      return { success: true, jobId: job.id };
    } catch (error) {
      console.error('Error queuing SMS:', error);
      return await SMSService.send(smsData);
    }
  }

  /**
   * Queue a notification
   */
  static async queueNotification(notificationData) {
    try {
      if (!this.queues.notifications) {
        // Synchronous fallback
        return await this.sendNotification(notificationData);
      }

      const job = await this.queues.notifications.add(
        { notificationData },
        {
          priority: notificationData.priority === 'URGENT' ? 1 : 5,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        }
      );

      return { success: true, jobId: job.id };
    } catch (error) {
      console.error('Error queuing notification:', error);
      return await this.sendNotification(notificationData);
    }
  }

  /**
   * Queue a payroll processing job
   */
  static async queuePayrollProcessing(tenantId, month, year) {
    try {
      if (!this.queues.payroll) {
        throw new Error('Payroll queue not available');
      }

      const job = await this.queues.payroll.add(
        { tenantId, month, year },
        {
          attempts: 1,
          priority: 1,
        }
      );

      return { success: true, jobId: job.id };
    } catch (error) {
      console.error('Error queuing payroll:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Queue a report generation job
   */
  static async queueReportGeneration(reportType, filters, recipientEmail) {
    try {
      if (!this.queues.reports) {
        throw new Error('Report queue not available');
      }

      const job = await this.queues.reports.add(
        { reportType, filters, recipientEmail },
        {
          attempts: 2,
        }
      );

      return { success: true, jobId: job.id };
    } catch (error) {
      console.error('Error queuing report:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send notification (delegates to email/SMS queues)
   */
  static async sendNotification(notificationData) {
    const { channels, emailData, smsData } = notificationData;

    const results = {};

    if (channels.includes('EMAIL') && emailData) {
      results.email = await this.queueEmail(emailData);
    }

    if (channels.includes('SMS') && smsData) {
      results.sms = await this.queueSMS(smsData);
    }

    if (channels.includes('IN_APP')) {
      results.inApp = { success: true, message: 'Stored in database' };
    }

    return { success: true, results };
  }

  /**
   * Get job status
   */
  static async getJobStatus(queueName, jobId) {
    try {
      const queue = this.queues[queueName];
      if (!queue) {
        return { success: false, error: `Queue ${queueName} not found` };
      }

      const job = await queue.getJob(jobId);
      if (!job) {
        return { success: false, error: 'Job not found' };
      }

      const progress = job._progress;
      const state = await job.getState();
      const attempts = job.attemptsMade;

      return {
        success: true,
        jobId,
        state,
        progress,
        attempts,
        isCompleted: job.isCompleted(),
        isFailed: job.isFailed(),
      };
    } catch (error) {
      console.error('Error getting job status:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Clear completed jobs
   */
  static async clearCompletedJobs(queueName) {
    try {
      const queue = this.queues[queueName];
      if (!queue) {
        return { success: false, error: `Queue ${queueName} not found` };
      }

      const clearedCount = await queue.clean(3600, 'completed'); // Keep for 1 hour
      return { success: true, clearedCount };
    } catch (error) {
      console.error('Error clearing jobs:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get queue stats
   */
  static async getQueueStats(queueName) {
    try {
      const queue = this.queues[queueName];
      if (!queue) {
        return { success: false, error: `Queue ${queueName} not found` };
      }

      const counts = await queue.getJobCounts();
      return {
        success: true,
        queueName,
        ...counts,
      };
    } catch (error) {
      console.error('Error getting queue stats:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Close all queues (call on app shutdown)
   */
  static async closeQueues() {
    try {
      for (const queue of Object.values(this.queues)) {
        await queue.close();
      }
      console.log('All queues closed');
    } catch (error) {
      console.error('Error closing queues:', error);
    }
  }
}

module.exports = JobQueueService;
