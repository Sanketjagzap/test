const crypto = require('crypto');

class EncryptionService {
  static encryptionKey = null;
  static algorithm = 'aes-256-gcm';
  static saltLength = 16;
  static tagLength = 16;

  /**
   * Initialize encryption key from environment
   */
  static initialize() {
    const keyString = process.env.ENCRYPTION_KEY;
    if (!keyString) {
      console.warn(
        'ENCRYPTION_KEY not set. Using default key for development. DO NOT USE IN PRODUCTION!'
      );
      this.encryptionKey = crypto.scryptSync('default-dev-key', 'salt', 32);
    } else {
      // Key should be 32 bytes (256 bits) for aes-256
      this.encryptionKey = Buffer.from(keyString, 'hex');
      if (this.encryptionKey.length !== 32) {
        throw new Error('ENCRYPTION_KEY must be 32 bytes (64 hex characters)');
      }
    }
  }

  /**
   * Encrypt sensitive data
   * Returns format: salt:iv:encrypted:authTag (in hex)
   */
  static encrypt(plaintext) {
    try {
      if (!this.encryptionKey) {
        this.initialize();
      }

      if (!plaintext || plaintext === '') {
        return null;
      }

      const plainBuffer = Buffer.from(plaintext, 'utf-8');
      const salt = crypto.randomBytes(this.saltLength);
      const iv = crypto.randomBytes(16);

      const cipher = crypto.createCipheriv(this.algorithm, this.encryptionKey, iv);
      const encrypted = Buffer.concat([cipher.update(plainBuffer, 'utf8'), cipher.final()]);
      const authTag = cipher.getAuthTag();

      // Combine all parts: salt:iv:encrypted:authTag
      return `${salt.toString('hex')}:${iv.toString('hex')}:${encrypted.toString('hex')}:${authTag.toString('hex')}`;
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Failed to encrypt data: ' + error.message);
    }
  }

  /**
   * Decrypt sensitive data
   * Expects format: salt:iv:encrypted:authTag (in hex)
   */
  static decrypt(encryptedData) {
    try {
      if (!this.encryptionKey) {
        this.initialize();
      }

      if (!encryptedData || encryptedData === '') {
        return null;
      }

      const parts = encryptedData.split(':');
      if (parts.length !== 4) {
        throw new Error('Invalid encrypted data format');
      }

      const salt = Buffer.from(parts[0], 'hex');
      const iv = Buffer.from(parts[1], 'hex');
      const encrypted = Buffer.from(parts[2], 'hex');
      const authTag = Buffer.from(parts[3], 'hex');

      const decipher = crypto.createDecipheriv(this.algorithm, this.encryptionKey, iv);
      decipher.setAuthTag(authTag);

      const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final(),
      ]);

      return decrypted.toString('utf-8');
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Failed to decrypt data: ' + error.message);
    }
  }

  /**
   * Encrypt SSN (Aadhar number in India context)
   */
  static encryptSSN(ssn) {
    if (!ssn) return null;
    // Remove dashes/spaces
    const cleanSSN = ssn.replace(/[\s-]/g, '');
    return this.encrypt(cleanSSN);
  }

  /**
   * Decrypt SSN
   */
  static decryptSSN(encryptedSSN) {
    if (!encryptedSSN) return null;
    return this.decrypt(encryptedSSN);
  }

  /**
   * Encrypt bank account number
   */
  static encryptBankAccount(accountNumber) {
    if (!accountNumber) return null;
    return this.encrypt(accountNumber);
  }

  /**
   * Decrypt bank account number
   */
  static decryptBankAccount(encryptedAccount) {
    if (!encryptedAccount) return null;
    return this.decrypt(encryptedAccount);
  }

  /**
   * Hash password (one-way, for verification)
   */
  static hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto
      .pbkdf2Sync(password, salt, 100000, 64, 'sha512')
      .toString('hex');
    return `${salt}:${hash}`;
  }

  /**
   * Verify password
   */
  static verifyPassword(password, hashedPassword) {
    const [salt, hash] = hashedPassword.split(':');
    const computed = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return computed === hash;
  }

  /**
   * Generate secure random token (for password reset, 2FA, etc.)
   */
  static generateToken(length = 32) {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * Mask sensitive data for display
   * E.g., "1234567890" -> "****67890"
   */
  static maskSensitiveData(data, showLastChars = 4) {
    if (!data || data.length < showLastChars) {
      return '****';
    }
    const masked = '*'.repeat(data.length - showLastChars);
    return masked + data.slice(-showLastChars);
  }

  /**
   * Mask Aadhar (show only last 4 digits)
   */
  static maskAadhar(aadhar) {
    return this.maskSensitiveData(aadhar.replace(/[\s-]/g, ''), 4);
  }

  /**
   * Mask PAN (show only last 4 characters)
   */
  static maskPAN(pan) {
    return this.maskSensitiveData(pan, 4);
  }

  /**
   * Mask bank account
   */
  static maskBankAccount(account) {
    return this.maskSensitiveData(account, 4);
  }

  /**
   * Mask email for display
   */
  static maskEmail(email) {
    const [local, domain] = email.split('@');
    if (local.length <= 3) {
      return '*****@' + domain;
    }
    const masked = local[0] + '*'.repeat(local.length - 2) + local[local.length - 1];
    return masked + '@' + domain;
  }

  /**
   * Verify encryption key is properly set and correct format
   */
  static verifyKeySetup() {
    try {
      const testData = 'test';
      const encrypted = this.encrypt(testData);
      const decrypted = this.decrypt(encrypted);
      return decrypted === testData;
    } catch (error) {
      console.error('Encryption key verification failed:', error);
      return false;
    }
  }
}

// Initialize encryption on module load
EncryptionService.initialize();

module.exports = EncryptionService;
