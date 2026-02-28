const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const { createNotification } = require('./notificationController');

// @desc    Generate payroll for all employees
// @route   POST /api/payroll/generate
exports.generatePayroll = async (req, res) => {
  try {
    const { month, year } = req.body;
    const employees = await Employee.find({ status: { $in: ['active', 'probation'] } });
    const payrollRecords = [];
    for (const emp of employees) {
      // Check if payroll already exists
      const existing = await Payroll.findOne({ employee: emp._id, month, year });
      if (existing) continue;
      // Get attendance summary
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      const workingDays = endDate.getDate();
      const attendance = await Attendance.find({
        employee: emp._id, date: { $gte: startDate, $lte: endDate }
      });
      const presentDays = attendance.filter(a => ['present', 'late', 'wfh'].includes(a.status)).length;
      const leavesTaken = attendance.filter(a => a.status === 'on-leave').length;
      const absentDays = workingDays - presentDays - leavesTaken - 8; // Subtract weekends approx
      const lopDays = Math.max(0, absentDays);
      const overtimeHours = attendance.reduce((sum, a) => sum + (a.overtime || 0), 0);
      // Calculate salary components
      const dailyRate = emp.basicSalary / workingDays;
      const lop = dailyRate * lopDays;
      const overtimePay = (emp.basicSalary / 30 / 8) * 1.5 * overtimeHours;
      // Statutory calculations (India)
      const pf = Math.min(emp.basicSalary * 0.12, 1800); // 12% of basic, max 1800
      const esi = (emp.basicSalary + emp.hra) <= 21000 ? (emp.basicSalary + emp.hra) * 0.0075 : 0;
      const professionalTax = emp.basicSalary >= 15000 ? 200 : (emp.basicSalary >= 10000 ? 150 : 0);
      const payroll = await Payroll.create({
        employee: emp._id, month, year,
        basicSalary: emp.basicSalary,
        hra: emp.hra,
        conveyanceAllowance: emp.allowances * 0.3,
        medicalAllowance: emp.allowances * 0.2,
        specialAllowance: emp.allowances * 0.5,
        overtimePay, pf, esi, professionalTax, lop,
        workingDays, presentDays, absentDays, leavesTaken, lopDays, overtimeHours
      });
      payrollRecords.push(payroll);
    }
    
    // Create notification for payroll generation
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (payrollRecords.length > 0) {
      createNotification({
        title: 'Payroll processed',
        message: `${months[month - 1]} ${year} payroll generated for ${payrollRecords.length} employees`,
        type: 'payroll',
        forRole: 'all'
      });
    }
    
    res.status(201).json({ message: `Generated ${payrollRecords.length} payroll records`, payrollRecords });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get payroll records
// @route   GET /api/payroll
exports.getPayroll = async (req, res) => {
  try {
    const { month, year, employee, status } = req.query;
    let query = {};
    if (month) query.month = month;
    if (year) query.year = year;
    if (employee) query.employee = employee;
    if (status) query.status = status;
    const payroll = await Payroll.find(query)
      .populate('employee', 'firstName lastName employeeCode department designation bankDetails')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } })
      .sort({ createdAt: -1 });
    res.json(payroll);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single payroll (payslip)
// @route   GET /api/payroll/:id
exports.getPayslip = async (req, res) => {
  try {
    const payroll = await Payroll.findById(req.params.id)
      .populate('employee', 'firstName lastName employeeCode department designation bankDetails pan joiningDate')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } });
    if (!payroll) return res.status(404).json({ message: 'Payroll not found' });
    res.json(payroll);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Process payroll (approve)
// @route   PUT /api/payroll/:id/process
exports.processPayroll = async (req, res) => {
  try {
    const payroll = await Payroll.findById(req.params.id);
    if (!payroll) return res.status(404).json({ message: 'Payroll not found' });
    payroll.status = 'processed';
    payroll.processedBy = req.user._id;
    payroll.processedAt = new Date();
    await payroll.save();
    res.json(payroll);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark payroll as paid
// @route   PUT /api/payroll/:id/pay
exports.markPaid = async (req, res) => {
  try {
    const { transactionId, paymentMode } = req.body;
    const payroll = await Payroll.findById(req.params.id);
    if (!payroll) return res.status(404).json({ message: 'Payroll not found' });
    payroll.status = 'paid';
    payroll.paidAt = new Date();
    payroll.transactionId = transactionId;
    payroll.paymentMode = paymentMode;
    await payroll.save();
    res.json(payroll);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get payroll summary/stats
// @route   GET /api/payroll/summary
exports.getPayrollSummary = async (req, res) => {
  try {
    const { month, year } = req.query;
    const payrolls = await Payroll.find({ month: parseInt(month), year: parseInt(year) });
    const summary = {
      totalEmployees: payrolls.length,
      totalGross: payrolls.reduce((sum, p) => sum + p.grossEarnings, 0),
      totalDeductions: payrolls.reduce((sum, p) => sum + p.totalDeductions, 0),
      totalNet: payrolls.reduce((sum, p) => sum + p.netSalary, 0),
      totalPF: payrolls.reduce((sum, p) => sum + p.pf, 0),
      totalESI: payrolls.reduce((sum, p) => sum + p.esi, 0),
      totalPT: payrolls.reduce((sum, p) => sum + p.professionalTax, 0),
      totalTDS: payrolls.reduce((sum, p) => sum + p.tds, 0),
      draft: payrolls.filter(p => p.status === 'draft').length,
      processed: payrolls.filter(p => p.status === 'processed').length,
      paid: payrolls.filter(p => p.status === 'paid').length
    };
    res.json(summary);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Bulk process payroll
// @route   PUT /api/payroll/bulk-process
exports.bulkProcess = async (req, res) => {
  try {
    const { month, year, action } = req.body;
    await Payroll.updateMany(
      { month, year, status: action === 'pay' ? 'processed' : 'draft' },
      { 
        $set: { 
          status: action === 'pay' ? 'paid' : 'processed',
          processedAt: new Date(),
          paidAt: action === 'pay' ? new Date() : null
        }
      }
    );
    res.json({ message: `Payroll ${action === 'pay' ? 'paid' : 'processed'} successfully` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
