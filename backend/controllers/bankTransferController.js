const BankTransferFile = require('../models/BankTransferFile');
const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');

// @desc    Generate bank transfer file (NEFT/RTGS/IMPS)
// @route   POST /api/bank-transfer/generate
exports.generateBankTransferFile = async (req, res) => {
  try {
    const { month, year, fileFormat = 'NEFT', payrollIds = [] } = req.body;

    // Get payroll records
    let query = { month, year, status: 'approved' };
    if (payrollIds.length > 0) {
      query._id = { $in: payrollIds };
    }

    const payrolls = await Payroll.find(query).populate('employee');
    if (payrolls.length === 0) {
      return res.status(400).json({ message: 'No approved payroll records found' });
    }

    // Prepare payment details
    const paymentDetails = payrolls.map(p => ({
      employee: p.employee._id,
      employeeName: `${p.employee.firstName} ${p.employee.lastName}`,
      bankAccountNumber: p.employee.bankDetails?.accountNumber || '',
      ifscCode: p.employee.bankDetails?.ifscCode || '',
      bankName: p.employee.bankDetails?.bankName || '',
      amount: p.netSalary,
      status: 'pending'
    }));

    const totalAmount = paymentDetails.reduce((sum, p) => sum + p.amount, 0);

    const fileName = `PayrollTransfer_${month}_${year}_${fileFormat}_${new Date().getTime()}.txt`;
    
    // Create file content (NEFT format)
    const fileContent = generateNEFTFile(paymentDetails, month, year);

    const transferFile = await BankTransferFile.create({
      month,
      year,
      fileFormat,
      fileName,
      filePath: `/bank-transfers/${fileName}`,
      totalRecords: paymentDetails.length,
      totalAmount,
      paymentDetails,
      status: 'generated',
      generatedBy: req.user._id,
      generatedAt: new Date()
    });

    // TODO: Save actual file to disk
    // fs.writeFileSync(path.join(__dirname, `../uploads/bank-transfers/${fileName}`), fileContent);

    await transferFile.populate('paymentDetails.employee');
    res.status(201).json(transferFile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get bank transfer files
// @route   GET /api/bank-transfer
exports.getBankTransferFiles = async (req, res) => {
  try {
    const { month, year, status, page = 1, limit = 10 } = req.query;
    let query = {};
    if (month) query.month = month;
    if (year) query.year = year;
    if (status) query.status = status;

    const files = await BankTransferFile.find(query)
      .populate('paymentDetails.employee', 'firstName lastName employeeCode')
      .populate('generatedBy', 'firstName lastName')
      .limit(limit * 1).skip((page - 1) * limit)
      .sort({ generatedAt: -1 });

    const count = await BankTransferFile.countDocuments(query);
    res.json({ 
      files, 
      totalPages: Math.ceil(count / limit), 
      currentPage: page, 
      total: count 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single bank transfer file
// @route   GET /api/bank-transfer/:id
exports.getBankTransferFile = async (req, res) => {
  try {
    const file = await BankTransferFile.findById(req.params.id)
      .populate('paymentDetails.employee')
      .populate('generatedBy', 'firstName lastName');
    
    if (!file) return res.status(404).json({ message: 'Bank transfer file not found' });
    res.json(file);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Submit bank transfer file
// @route   PUT /api/bank-transfer/:id/submit
exports.submitBankTransferFile = async (req, res) => {
  try {
    const file = await BankTransferFile.findByIdAndUpdate(
      req.params.id,
      { 
        status: 'submitted',
        submittedAt: new Date()
      },
      { new: true }
    ).populate('paymentDetails.employee').populate('generatedBy', 'firstName lastName');

    res.json(file);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark bank transfer as processed
// @route   PUT /api/bank-transfer/:id/process
exports.processBankTransferFile = async (req, res) => {
  try {
    const { paymentDetails } = req.body; // Array of {transactionId, status} objects

    const file = await BankTransferFile.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'Bank transfer file not found' });

    // Update payment details with transaction info
    paymentDetails.forEach(update => {
      const payment = file.paymentDetails.find(p => p._id.toString() === update.paymentId);
      if (payment) {
        payment.transactionId = update.transactionId;
        payment.status = update.status; // 'processed', 'failed', etc.
      }
    });

    file.status = 'processed';
    file.processedAt = new Date();
    await file.save();

    // Update payroll records to 'paid'
    const successfulPayments = file.paymentDetails.filter(p => p.status === 'processed');
    for (const payment of successfulPayments) {
      await Payroll.findOneAndUpdate(
        { employee: payment.employee, month: file.month, year: file.year },
        { 
          status: 'paid',
          paidAt: new Date(),
          transactionId: payment.transactionId
        }
      );
    }

    await file.populate('paymentDetails.employee').populate('generatedBy', 'firstName lastName');
    res.json(file);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete bank transfer file
// @route   DELETE /api/bank-transfer/:id
exports.deleteBankTransferFile = async (req, res) => {
  try {
    await BankTransferFile.findByIdAndDelete(req.params.id);
    res.json({ message: 'Bank transfer file deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Helper function to generate NEFT file format
function generateNEFTFile(paymentDetails, month, year) {
  let content = 'NEFT FILE HEADER\n';
  content += `DateTime,Bank,Amount\n`;
  
  paymentDetails.forEach((payment, index) => {
    content += `${new Date().toISOString()},${payment.ifscCode},${payment.amount}\n`;
  });

  return content;
}
