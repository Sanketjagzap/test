const speakeasy = require('speakeasy');
const QRCode = require('qrcode');

class TwoFactorAuthService {
  /**
   * Generate 2FA secret for a user
   * Returns QR code and secret for manual entry
   */
  static async generate2FASecret(userId, email) {
    try {
      const secret = speakeasy.generateSecret({
        name: `Vanavya HRMS (${email})`,
        issuer: 'Vanavya',
        length: 32,
      });

      // Generate QR code
      const qrCode = await QRCode.toDataURL(secret.otpauth_url);

      return {
        secret: secret.base32,
        qrCode,
        otpauth_url: secret.otpauth_url,
        manualEntryKey: secret.base32,
      };
    } catch (error) {
      console.error('Error generating 2FA secret:', error);
      throw new Error('Failed to generate 2FA secret: ' + error.message);
    }
  }

  /**
   * Verify 2FA TOTP token
   */
  static verify2FAToken(secret, token, window = 2) {
    try {
      const isValid = speakeasy.totp.verify({
        secret,
        encoding: 'base32',
        token: token.toString(),
        window,
      });

      return isValid;
    } catch (error) {
      console.error('Error verifying 2FA token:', error);
      return false;
    }
  }

  /**
   * Generate backup codes for account recovery
   */
  static generateBackupCodes(count = 10) {
    const codes = [];
    for (let i = 0; i < count; i++) {
      // Generate 8-character codes
      const code = Math.random().toString(36).substring(2, 10).toUpperCase();
      codes.push(code);
    }
    return codes;
  }

  /**
   * Hash backup code for storage
   */
  static hashBackupCode(code) {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(code).digest('hex');
  }

  /**
   * Verify backup code
   */
  static verifyBackupCode(code, hashedCode) {
    const crypto = require('crypto');
    const hash = crypto.createHash('sha256').update(code).digest('hex');
    return hash === hashedCode;
  }

  /**
   * Generate OTP for SMS/Email (6 digits, valid for 10 minutes)
   */
  static generateOTP() {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10); // Valid for 10 minutes

    return {
      code: otp,
      expiresAt,
    };
  }

  /**
   * Verify OTP against stored values
   */
  static verifyOTP(providedOTP, storedOTP, expiresAt) {
    const now = new Date();
    if (now > new Date(expiresAt)) {
      return { isValid: false, reason: 'OTP expired' };
    }

    if (providedOTP !== storedOTP) {
      return { isValid: false, reason: 'Invalid OTP' };
    }

    return { isValid: true };
  }

  /**
   * Generate One-Time Password for user login
   * Use when enforcing 2FA on login
   */
  static async setupLoginVerification(user) {
    try {
      const otp = this.generateOTP();

      // Store OTP in cache/database with TTL
      // This would be stored in user session or temporary storage
      return {
        expiresAt: otp.expiresAt,
        otpLength: 6,
        message: `OTP sent to ${user.phone || user.email}`,
      };
    } catch (error) {
      console.error('Error setting up login verification:', error);
      throw error;
    }
  }

  /**
   * Get user 2FA status
   */
  static async get2FAStatus(user) {
    return {
      is2FAEnabled: !!user.twoFactorSecret,
      backupCodesRemaining: (user.backupCodes || []).filter((code) => !code.used).length,
      lastCodeGeneratedAt: user.twoFactorSetupAt,
    };
  }

  /**
   * Disable 2FA for user
   */
  static async disable2FA(user) {
    user.twoFactorSecret = null;
    user.twoFactorEnabled = false;
    user.backupCodes = [];
    await user.save();
    return { message: '2FA disabled successfully' };
  }

  /**
   * Enable 2FA for user
   */
  static async enable2FA(user, secret, token) {
    // Verify token first
    const isValid = this.verify2FAToken(secret, token);
    if (!isValid) {
      throw new Error('Invalid verification token');
    }

    // Generate backup codes
    const backupCodes = this.generateBackupCodes(10);
    const hashedCodes = backupCodes.map((code) => ({
      code: this.hashBackupCode(code),
      used: false,
    }));

    user.twoFactorSecret = secret;
    user.twoFactorEnabled = true;
    user.backupCodes = hashedCodes;
    user.twoFactorSetupAt = new Date();
    await user.save();

    return {
      message: '2FA enabled successfully',
      backupCodes, // Show to user only once
    };
  }

  /**
   * Use backup code for login when 2FA device unavailable
   */
  static async useBackupCode(user, providedCode) {
    const backupCodeRecord = user.backupCodes.find(
      (bc) => !bc.used && this.verifyBackupCode(providedCode, bc.code)
    );

    if (!backupCodeRecord) {
      throw new Error('Invalid or already used backup code');
    }

    // Mark as used
    backupCodeRecord.used = true;
    await user.save();

    return {
      message: 'Backup code used successfully',
      remainingCodes: user.backupCodes.filter((bc) => !bc.used).length,
    };
  }

  /**
   * Regenerate backup codes
   */
  static async regenerateBackupCodes(user) {
    const backupCodes = this.generateBackupCodes(10);
    user.backupCodes = backupCodes.map((code) => ({
      code: this.hashBackupCode(code),
      used: false,
    }));
    await user.save();

    return {
      message: 'Backup codes regenerated',
      backupCodes, // Show to user only once
    };
  }
}

module.exports = TwoFactorAuthService;
