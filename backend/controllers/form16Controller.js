const Form16 = require('../models/Form16');
const ComplianceCalculation = require('../models/ComplianceCalculation');
const Employee = require('../models/Employee');
const TaxSlabConfig = require('../models/TaxSlabConfig');
const { manualAuditLog } = require('../middleware/auditLogging');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

/**
 * Generate Form 16 (Annual Tax Certificate) for employee
 */
exports.generateForm16 = async (req, res) => {
  try {
    const { employeeId, financialYear } = req.body;

    // Get employee details
    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Check if Form 16 already exists
    const existingForm16 = await Form16.findOne({
      employee: employeeId,
      financialYear,
      tenantId: req.user.tenantId,
    });

    if (existingForm16) {
      return res.status(400).json({
        message: 'Form 16 already generated for this employee and FY',
      });
    }

    // Get compliance calculations for the FY
    const complianceRecords = await ComplianceCalculation.find({
      employee: employeeId,
      financialYear,
      tenantId: req.user.tenantId,
    }).sort({ month: 1, year: 1 });

    if (complianceRecords.length === 0) {
      return res.status(400).json({
        message: 'No compliance records found for this FY. Please calculate compliance first.',
      });
    }

    // Calculate annual totals
    const totalSalary = complianceRecords.reduce((sum, c) => sum + c.monthlyEarnings, 0);
    const totalPFContribution = complianceRecords.reduce((sum, c) => sum + c.pfContribution, 0);
    const totalTDS = complianceRecords.reduce((sum, c) => sum + c.tdsMonthlyDeduction, 0);
    const totalESI = complianceRecords.reduce((sum, c) => sum + c.esiContribution, 0);
    const totalPT = complianceRecords.reduce((sum, c) => sum + c.ptAmount, 0);

    // Parse FY (e.g., "2023-2024" to get assessment year 2024-25)
    const [startYear, endYear] = financialYear.split('-').map(Number);
    const assessmentYear = `${endYear}-${endYear + 1}`;

    // Get tax config for calculations
    const taxConfig = await TaxSlabConfig.findOne({
      tenantId: req.user.tenantId,
      financialYear,
      isActive: true,
    });

    // Create Form 16 record
    const form16 = new Form16({
      tenantId: req.user.tenantId,
      employee: employeeId,
      financialYear,
      assessmentYear,

      // Part A - Deductor Details
      deductorName: 'Vanavya ERP System', // Get from settings
      deductorPAN: employee.companyPAN || 'XXXXXXXXXXXX', // Get from company settings
      deductorAddress: 'Address', // Get from company settings

      // Part B - Assessee Details
      assesseeName: employee.name,
      assesseePAN: employee.pan,
      assesseeAadhar: employee.aadharNumber,
      assesseeAddress: `${employee.address?.street}, ${employee.address?.city}, ${employee.address?.state}`,
      assesseeDesignation: employee.designation,

      // Salary Details
      basicSalary: complianceRecords.reduce(
        (sum, c) => sum + (c.monthlyEarnings * 0.5),
        0
      ), // Rough estimate
      dearness: 0,
      allowances: complianceRecords.reduce((sum, c) => sum + (c.monthlyEarnings * 0.3), 0),
      perquisites: 0,
      profitsInLieuOfSalary: 0,
      totalSalaryIncome: totalSalary,

      // Deductions
      section80CDeduction: employee.lifeInsurancePremium || 0,
      section80DDeduction: 0,
      section80EDeduction: 0,
      section80GDeduction: 0,
      section80TTADeduction: 0,
      standardDeduction: taxConfig ? taxConfig.tds.standardDeduction : 250000,
      totalDeductions: (employee.lifeInsurancePremium || 0) + (taxConfig ? taxConfig.tds.standardDeduction : 250000),

      // Tax Calculation
      grossTotalIncome: totalSalary,
      totalIncome: Math.max(0, totalSalary - (taxConfig ? taxConfig.tds.standardDeduction : 250000)),
      taxOnIncome: complianceRecords[complianceRecords.length - 1]?.tdsTotalTax || totalTDS,
      surcharge: 0,
      cessAmount: 0,
      totalTaxBefore: totalTDS,

      // Relief
      reliefUnderSection89: 0,
      totalTax: totalTDS,

      // TDS Details
      tdsMonth1to3: complianceRecords
        .filter((c) => [1, 2, 3].includes(c.month))
        .reduce((sum, c) => sum + c.tdsMonthlyDeduction, 0),
      tdsMonth4to6: complianceRecords
        .filter((c) => [4, 5, 6].includes(c.month))
        .reduce((sum, c) => sum + c.tdsMonthlyDeduction, 0),
      tdsMonth7to9: complianceRecords
        .filter((c) => [7, 8, 9].includes(c.month))
        .reduce((sum, c) => sum + c.tdsMonthlyDeduction, 0),
      tdsMonth10to12: complianceRecords
        .filter((c) => [10, 11, 12].includes(c.month))
        .reduce((sum, c) => sum + c.tdsMonthlyDeduction, 0),
      totalTDSDeducted: totalTDS,

      // Statutory Deductions
      pfDeduction: totalPFContribution,
      esiDeduction: totalESI,
      ptDeduction: totalPT,

      // Status
      status: 'GENERATED',
      generatedDate: new Date(),
      generatedBy: req.user._id,

      // Compliance records reference
      complianceRecords: complianceRecords.map((c) => c._id),
    });

    await form16.save();

    // Generate PDF
    const pdfBuffer = await generateForm16PDF(form16, employee);

    // Save PDF
    const fileName = `Form16_${employee.employeeCode}_${financialYear.replace('-', '_')}_${Date.now()}.pdf`;
    const filePath = path.join(__dirname, '../uploads/documents', fileName);

    const dirPath = path.dirname(filePath);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }

    fs.writeFileSync(filePath, pdfBuffer);

    form16.pdfUrl = `/uploads/documents/${fileName}`;
    await form16.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'CREATE',
      'Form16',
      form16._id,
      { financialYear, employeeId },
      `Generated Form 16 for employee ${employee.name}`
    );

    res.status(201).json({
      message: 'Form 16 generated successfully',
      data: form16,
      downloadUrl: form16.pdfUrl,
    });
  } catch (error) {
    console.error('Error generating Form 16:', error);
    res.status(500).json({ message: 'Error generating Form 16', error: error.message });
  }
};

/**
 * Generate Form 16 PDF
 */
async function generateForm16PDF(form16, employee) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Title
      doc.fontSize(14).font('Helvetica-Bold').text('FORM 16', { align: 'center' });
      doc.fontSize(10).text('Certificate under section 203 of the Income-tax Act, 1961', {
        align: 'center',
      });

      // Financial Year
      doc.fontSize(10).font('Helvetica').text(`Financial Year: ${form16.financialYear}`, {
        align: 'center',
      });
      doc.fontSize(10).text(`Assessment Year: ${form16.assessmentYear}`, { align: 'center' });

      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown();

      // Part A - Deductor Information
      doc.fontSize(12).font('Helvetica-Bold').text('PART A - DEDUCTOR INFORMATION');
      doc.fontSize(10).font('Helvetica');
      doc.text(`Name: ${form16.deductorName}`);
      doc.text(`PAN: ${form16.deductorPAN}`);
      doc.text(`Address: ${form16.deductorAddress}`);
      doc.moveDown();

      // Part B - Assessee Information
      doc.fontSize(12).font('Helvetica-Bold').text('PART B - ASSESSEE INFORMATION');
      doc.fontSize(10).font('Helvetica');
      doc.text(`Name: ${form16.assesseeName}`);
      doc.text(`PAN: ${form16.assesseePAN}`);
      doc.text(`Aadhar: ${form16.assesseeAadhar?.slice(-4).padStart(12, 'X')}`);
      doc.text(`Address: ${form16.assesseeAddress}`);
      doc.text(`Designation: ${form16.assesseeDesignation}`);
      doc.moveDown();

      // Income Details
      doc.fontSize(12).font('Helvetica-Bold').text('INCOME DETAILS');
      doc.fontSize(10).font('Helvetica');
      const incomeData = [
        [`Basic Salary`, `₹ ${form16.basicSalary.toFixed(2)}`],
        [`Allowances`, `₹ ${form16.allowances.toFixed(2)}`],
        [`Total Salary Income`, `₹ ${form16.totalSalaryIncome.toFixed(2)}`],
      ];

      let yPos = doc.y;
      incomeData.forEach(([label, value]) => {
        doc.text(label, 60, yPos);
        doc.text(value, 350, yPos);
        yPos += 20;
      });
      doc.moveDown();

      // Deductions
      doc.fontSize(12).font('Helvetica-Bold').text('DEDUCTIONS');
      doc.fontSize(10).font('Helvetica');
      const deductionData = [
        [`Standard Deduction (80)`, `₹ ${form16.standardDeduction.toFixed(2)}`],
        [`Section 80C Deduction`, `₹ ${form16.section80CDeduction.toFixed(2)}`],
        [`Total Deductions`, `₹ ${form16.totalDeductions.toFixed(2)}`],
      ];

      yPos = doc.y;
      deductionData.forEach(([label, value]) => {
        doc.text(label, 60, yPos);
        doc.text(value, 350, yPos);
        yPos += 20;
      });
      doc.moveDown();

      // Tax Deduction Summary
      doc.fontSize(12).font('Helvetica-Bold').text('TAX DEDUCTION SUMMARY (TDS)');
      doc.fontSize(10).font('Helvetica');

      const taxData = [
        [`Jan-Mar (Month 1-3)`, `₹ ${form16.tdsMonth1to3.toFixed(2)}`],
        [`Apr-Jun (Month 4-6)`, `₹ ${form16.tdsMonth4to6.toFixed(2)}`],
        [`Jul-Sep (Month 7-9)`, `₹ ${form16.tdsMonth7to9.toFixed(2)}`],
        [`Oct-Dec (Month 10-12)`, `₹ ${form16.tdsMonth10to12.toFixed(2)}`],
        [`Total TDS Deducted`, `₹ ${form16.totalTDSDeducted.toFixed(2)}`],
      ];

      yPos = doc.y;
      taxData.forEach(([label, value]) => {
        doc.text(label, 60, yPos);
        doc.text(value, 350, yPos, { align: 'right' });
        yPos += 20;
      });
      doc.moveDown();

      // Statutory Deductions
      doc.fontSize(12).font('Helvetica-Bold').text('STATUTORY DEDUCTIONS');
      doc.fontSize(10).font('Helvetica');

      const statutoryData = [
        [`PF (Provident Fund)`, `₹ ${form16.pfDeduction.toFixed(2)}`],
        [`ESI (State Insurance)`, `₹ ${form16.esiDeduction.toFixed(2)}`],
        [`PT (Professional Tax)`, `₹ ${form16.ptDeduction.toFixed(2)}`],
      ];

      yPos = doc.y;
      statutoryData.forEach(([label, value]) => {
        doc.text(label, 60, yPos);
        doc.text(value, 350, yPos, { align: 'right' });
        yPos += 20;
      });
      doc.moveDown();

      // Declaration
      doc.fontSize(10).font('Helvetica-Oblique').text(
        'This is a computer generated document and does not require signature.',
        { align: 'center' }
      );

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Get Form 16 records
 */
exports.getForm16Records = async (req, res) => {
  try {
    const { financialYear, employeeId, limit = 10, skip = 0 } = req.query;

    const query = { tenantId: req.user.tenantId };
    if (financialYear) query.financialYear = financialYear;
    if (employeeId) query.employee = employeeId;

    const records = await Form16.find(query)
      .populate('employee', 'name employeeCode')
      .populate('generatedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await Form16.countDocuments(query);

    res.json({ data: records, total, limit: parseInt(limit), skip: parseInt(skip) });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching Form 16 records' });
  }
};

/**
 * Download Form 16 PDF
 */
exports.downloadForm16 = async (req, res) => {
  try {
    const form16 = await Form16.findById(req.params.id);

    if (!form16 || !form16.pdfUrl) {
      return res.status(404).json({ message: 'Form 16 not found' });
    }

    const filePath = path.join(__dirname, '..', form16.pdfUrl);

    // Audit log for download
    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'DOWNLOAD_FORM16',
      'Form16',
      form16._id,
      null,
      `Downloaded Form 16`
    );

    res.download(filePath);
  } catch (error) {
    res.status(500).json({ message: 'Error downloading Form 16' });
  }
};

/**
 * Get Form 16 by employee and FY
 */
exports.getForm16ByEmployeeAndFY = async (req, res) => {
  try {
    const { employeeId, financialYear } = req.params;

    const form16 = await Form16.findOne({
      employee: employeeId,
      financialYear,
      tenantId: req.user.tenantId,
    })
      .populate('employee', 'name employeeCode pan')
      .populate('complianceRecords');

    if (!form16) {
      return res.status(404).json({ message: 'Form 16 not found' });
    }

    res.json({ data: form16 });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching Form 16' });
  }
};

/**
 * Regenerate Form 16 if needed
 */
exports.regenerateForm16 = async (req, res) => {
  try {
    const form16 = await Form16.findByIdAndDelete(req.params.id);

    if (!form16) {
      return res.status(404).json({ message: 'Form 16 not found' });
    }

    // Delete PDF file
    if (form16.pdfUrl) {
      const filePath = path.join(__dirname, '..', form16.pdfUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'DELETE',
      'Form16',
      req.params.id,
      null,
      `Deleted Form 16 for regeneration`
    );

    res.json({ message: 'Form 16 deleted. Please regenerate.' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting Form 16' });
  }
};
