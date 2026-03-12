const BankTransferFile = require('../models/BankTransferFile');
const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const Branch = require('../models/Branch');
const { manualAuditLog } = require('../middleware/auditLogging');
const fs = require('fs');
const path = require('path');

/**
 * Generate NEFT/RTGS/IMPS batch payment file for salary disbursement
 */
exports.generateBankTransferFile = async (req, res) => {
  try {
    const { month, year, paymentMode = 'NEFT', branchId } = req.body;

    // Fetch payroll records for the month
    let payrollQuery = {
      tenantId: req.user.tenantId,
      month,
      year,
      status: { $in: ['processed', 'approved'] },
    };

    if (branchId) {
      payrollQuery.branch = branchId;
    }

    const payrolls = await Payroll.find(payrollQuery)
      .populate('employee', 'name accountNumber accountHolder ifscCode bankName')
      .populate('branch', 'bankAccount bankIFSC bankName');

    if (payrolls.length === 0) {
      return res.status(400).json({ message: 'No payroll records found for the month' });
    }

    // Prepare payment details
    const paymentDetails = [];
    let totalAmount = 0;

    for (const payroll of payrolls) {
      if (!payroll.employee.accountNumber || !payroll.employee.ifscCode) {
        console.warn(`Skipping employee ${payroll.employee.name} - missing bank details`);
        continue;
      }

      const netAmount = payroll.netSalary || 0;
      totalAmount += netAmount;

      paymentDetails.push({
        employee: payroll.employee._id,
        employeeName: payroll.employee.name,
        accountNumber: payroll.employee.accountNumber,
        accountHolder: payroll.employee.accountHolder,
        ifscCode: payroll.employee.ifscCode,
        bankName: payroll.employee.bankName,
        amount: netAmount,
        description: `Salary for ${month}/${year}`,
        payrollRecord: payroll._id,
        transactionStatus: 'PENDING',
      });
    }

    if (paymentDetails.length === 0) {
      return res.status(400).json({
        message: 'No employees with valid bank details found',
      });
    }

    // Get branch bank details
    const branch = await Branch.findById(branchId || payrolls[0].branch);
    if (!branch) {
      return res.status(400).json({ message: 'Branch bank details not configured' });
    }

    // Create bank transfer file record
    const bankTransferFile = new BankTransferFile({
      tenantId: req.user.tenantId,
      month,
      year,
      paymentMode,
      branch: branchId || payrolls[0].branch,
      paymentDetails,
      totalAmount,
      totalCount: paymentDetails.length,
      fileFormat: getFileFormat(paymentMode),
      status: 'GENERATED',
      generatedBy: req.user._id,
      generatedAt: new Date(),
    });

    await bankTransferFile.save();

    // Generate file content based on payment mode
    const fileContent = generateNEFTFile(bankTransferFile, branch);

    // Save file to disk
    const fileName = `${branch.branchCode}_SALARY_${month}_${year}_${Date.now()}.txt`;
    const filePath = path.join(__dirname, '../uploads/bank-transfers', fileName);

    // Ensure directory exists
    const dirPath = path.dirname(filePath);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }

    fs.writeFileSync(filePath, fileContent);

    bankTransferFile.filePath = `/uploads/bank-transfers/${fileName}`;
    bankTransferFile.fileSize = Buffer.byteLength(fileContent);
    await bankTransferFile.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'CREATE',
      'BankTransferFile',
      bankTransferFile._id,
      { paymentMode, totalAmount, count: paymentDetails.length },
      `Generated bank transfer file for ${paymentDetails.length} employees`
    );

    res.status(201).json({
      message: 'Bank transfer file generated',
      data: bankTransferFile,
      downloadUrl: bankTransferFile.filePath,
    });
  } catch (error) {
    console.error('Error generating bank transfer file:', error);
    res.status(500).json({ message: 'Error generating bank transfer file', error: error.message });
  }
};

/**
 * Generate NEFT format file (Indian standard)
 */
function generateNEFTFile(bankTransferFile, branch) {
  const lines = [];

  // Header record
  const header = [
    '00', // Record type
    '1', // File format (1 = NEFT)
    '00000', // Batch number
    new Date().toISOString().split('T')[0].replace(/-/g, ''), // File date (YYYYMMDD)
    new Date().toISOString().slice(0, 5).replace(':', ''), // File time (HHMM)
    branch.bankAccount.padStart(16), // Sender account
    branch.bankIFSC.padEnd(11), // Sender IFSC
    bankTransferFile.totalCount.toString().padStart(10, '0'), // Total transactions
    bankTransferFile.totalAmount.toString().padStart(18, '0'), // Total amount
  ].join('|');

  lines.push(header);

  // Detail records (one per employee)
  bankTransferFile.paymentDetails.forEach((payment, index) => {
    const detail = [
      '10', // Record type
      (index + 1).toString().padStart(6, '0'), // Sequence number
      payment.accountNumber.padStart(16), // Beneficiary account
      payment.ifscCode.padEnd(11), // Beneficiary IFSC
      payment.employeeName.padEnd(40), // Beneficiary name
      payment.amount.toString().padStart(18, '0'), // Amount
      '01', // Instruction code (01 = Credit)
      payment.description.padEnd(30), // Remittance info
      'd'.padEnd(10), // Reference 1
      ''.padEnd(20), // Reference 2
      'C'.padEnd(1), // Credit type (C = Credit)
    ].join('|');

    lines.push(detail);
  });

  // Trailer record
  const trailer = [
    '90', // Record type
    bankTransferFile.totalCount.toString().padStart(10, '0'), // Total count
    bankTransferFile.totalAmount.toString().padStart(18, '0'), // Total amount
    ''.padStart(10, '0'), // Filler
  ].join('|');

  lines.push(trailer);

  return lines.join('\n');
}

/**
 * Get file format based on payment mode
 */
function getFileFormat(paymentMode) {
  const formats = {
    NEFT: 'ASCII|PIPE-SEPARATED',
    RTGS: 'ASCII|PIPE-SEPARATED',
    IMPS: 'JSON',
  };
  return formats[paymentMode] || 'ASCII|PIPE-SEPARATED';
}

/**
 * Submit bank transfer file for processing
 */
exports.submitBankTransferFile = async (req, res) => {
  try {
    const { uploadConfirmationId } = req.body;

    const bankTransferFile = await BankTransferFile.findById(req.params.id);
    if (!bankTransferFile) {
      return res.status(404).json({ message: 'Bank transfer file not found' });
    }

    if (bankTransferFile.status !== 'GENERATED') {
      return res.status(400).json({
        message: 'Only generated files can be submitted',
      });
    }

    bankTransferFile.status = 'SUBMITTED';
    bankTransferFile.submittedAt = new Date();
    bankTransferFile.submittedBy = req.user._id;
    bankTransferFile.uploadConfirmationId = uploadConfirmationId;

    await bankTransferFile.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'BankTransferFile',
      bankTransferFile._id,
      { status: 'SUBMITTED' },
      `Submitted bank transfer file for processing`
    );

    res.json({
      message: 'Bank transfer file submitted',
      data: bankTransferFile,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting bank transfer file' });
  }
};

/**
 * Process bank transfer file (mark as processed)
 * This would normally be called after bank confirms transfer
 */
exports.processBankTransferFile = async (req, res) => {
  try {
    const { bankReferenceNumber, processedDate, transactionStatuses } = req.body;

    const bankTransferFile = await BankTransferFile.findById(req.params.id);
    if (!bankTransferFile) {
      return res.status(404).json({ message: 'Bank transfer file not found' });
    }

    if (bankTransferFile.status !== 'SUBMITTED') {
      return res.status(400).json({
        message: 'Only submitted files can be processed',
      });
    }

    bankTransferFile.status = 'PROCESSED';
    bankTransferFile.bankReferenceNumber = bankReferenceNumber;
    bankTransferFile.processedDate = processedDate || new Date();
    bankTransferFile.processedBy = req.user._id;

    // Update individual transaction statuses
    if (transactionStatuses) {
      bankTransferFile.paymentDetails = bankTransferFile.paymentDetails.map((detail) => {
        const status = transactionStatuses.find((ts) => ts.paymentDetailId === detail._id.toString());
        if (status) {
          detail.transactionStatus = status.status; // SUCCESS, FAILED, PENDING
          detail.transactionId = status.transactionId;
          detail.transactionDate = new Date();
          detail.remarks = status.remarks;
        }
        return detail;
      });
    }

    await bankTransferFile.save();

    // Update payroll status to 'paid' if all transfers successful
    const allSuccessful = bankTransferFile.paymentDetails.every(
      (d) => d.transactionStatus === 'SUCCESS'
    );

    if (allSuccessful) {
      await Payroll.updateMany(
        {
          _id: {
            $in: bankTransferFile.paymentDetails.map((d) => d.payrollRecord),
          },
        },
        {
          status: 'paid',
          paidAt: new Date(),
          bankTransferFile: bankTransferFile._id,
        }
      );
    }

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'BankTransferFile',
      bankTransferFile._id,
      { status: 'PROCESSED', bankReferenceNumber },
      `Processed bank transfer file`
    );

    res.json({
      message: 'Bank transfer file processed',
      data: bankTransferFile,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error processing bank transfer file' });
  }
};

/**
 * Get bank transfer files
 */
exports.getBankTransferFiles = async (req, res) => {
  try {
    const { status, month, year, limit = 10, skip = 0 } = req.query;

    const query = { tenantId: req.user.tenantId };
    if (status) query.status = status;
    if (month) query.month = parseInt(month);
    if (year) query.year = parseInt(year);

    const files = await BankTransferFile.find(query)
      .populate('branch', 'branchName branchCode')
      .populate('generatedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await BankTransferFile.countDocuments(query);

    res.json({ data: files, total, limit: parseInt(limit), skip: parseInt(skip) });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching bank transfer files' });
  }
};

/**
 * Get bank transfer file details
 */
exports.getBankTransferFileById = async (req, res) => {
  try {
    const file = await BankTransferFile.findById(req.params.id)
      .populate('branch', 'branchName branchCode bankName bankAccount')
      .populate('generatedBy', 'name email')
      .populate('submittedBy', 'name email')
      .populate('processedBy', 'name email')
      .populate('paymentDetails.employee', 'name employeeCode');

    if (!file) {
      return res.status(404).json({ message: 'Bank transfer file not found' });
    }

    res.json({ data: file });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching bank transfer file' });
  }
};

/**
 * Download bank transfer file
 */
exports.downloadBankTransferFile = async (req, res) => {
  try {
    const file = await BankTransferFile.findById(req.params.id);
    if (!file || !file.filePath) {
      return res.status(404).json({ message: 'File not found' });
    }

    const filePath = path.join(__dirname, '..', file.filePath);
    res.download(filePath);
  } catch (error) {
    res.status(500).json({ message: 'Error downloading file' });
  }
};

/**
 * Get bank transfer summary for a period
 */
exports.getBankTransferSummary = async (req, res) => {
  try {
    const { month, year } = req.params;

    const files = await BankTransferFile.find({
      tenantId: req.user.tenantId,
      month: parseInt(month),
      year: parseInt(year),
    });

    const summary = {
      month: parseInt(month),
      year: parseInt(year),
      totalFiles: files.length,
      totalEmployees: files.reduce((sum, f) => sum + (f.totalCount || 0), 0),
      totalAmount: files.reduce((sum, f) => sum + (f.totalAmount || 0), 0),
      byStatus: {
        GENERATED: files.filter((f) => f.status === 'GENERATED').length,
        SUBMITTED: files.filter((f) => f.status === 'SUBMITTED').length,
        PROCESSED: files.filter((f) => f.status === 'PROCESSED').length,
      },
      files,
    };

    res.json({ data: summary });
  } catch (error) {
    res.status(500).json({ message: 'Error generating summary' });
  }
};
