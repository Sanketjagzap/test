const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');
const Department = require('../models/Department');

// @desc    Get employee report
// @route   GET /api/reports/employees
exports.getEmployeeReport = async (req, res) => {
  try {
    const { department, status, fromDate, toDate } = req.query;
    let query = {};
    if (department) query.department = department;
    if (status) query.status = status;
    if (fromDate && toDate) {
      query.joiningDate = { $gte: new Date(fromDate), $lte: new Date(toDate) };
    }
    const employees = await Employee.find(query)
      .populate('department', 'name')
      .select('employeeCode firstName lastName email phone department designation status joiningDate basicSalary')
      .sort({ joiningDate: -1 });
    
    const summary = {
      total: employees.length,
      active: employees.filter(e => e.status === 'active').length,
      probation: employees.filter(e => e.status === 'probation').length,
      onNotice: employees.filter(e => e.status === 'on-notice').length,
      exited: employees.filter(e => e.status === 'exited').length
    };
    res.json({ summary, data: employees });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get attendance report
// @route   GET /api/reports/attendance
exports.getAttendanceReport = async (req, res) => {
  try {
    const { month, year, department } = req.query;
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    
    let employeeQuery = { status: { $in: ['active', 'probation'] } };
    if (department) employeeQuery.department = department;
    
    const employees = await Employee.find(employeeQuery).populate('department', 'name');
    const reportData = [];
    
    for (const emp of employees) {
      const attendance = await Attendance.find({
        employee: emp._id,
        date: { $gte: startDate, $lte: endDate }
      });
      
      const summary = {
        employeeCode: emp.employeeCode,
        employeeName: `${emp.firstName} ${emp.lastName}`,
        department: emp.department?.name || '-',
        totalDays: endDate.getDate(),
        present: attendance.filter(a => ['present', 'late'].includes(a.status)).length,
        absent: attendance.filter(a => a.status === 'absent').length,
        late: attendance.filter(a => a.status === 'late').length,
        halfDay: attendance.filter(a => a.status === 'half-day').length,
        onLeave: attendance.filter(a => a.status === 'on-leave').length,
        wfh: attendance.filter(a => a.status === 'wfh').length,
        totalWorkHours: attendance.reduce((sum, a) => sum + (a.workHours || 0), 0).toFixed(1),
        totalOvertime: attendance.reduce((sum, a) => sum + (a.overtime || 0), 0).toFixed(1)
      };
      reportData.push(summary);
    }
    
    const overallSummary = {
      totalEmployees: reportData.length,
      avgPresent: (reportData.reduce((sum, r) => sum + r.present, 0) / reportData.length).toFixed(1),
      avgAbsent: (reportData.reduce((sum, r) => sum + r.absent, 0) / reportData.length).toFixed(1),
      totalLateCount: reportData.reduce((sum, r) => sum + r.late, 0)
    };
    
    res.json({ summary: overallSummary, data: reportData });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get leave report
// @route   GET /api/reports/leaves
exports.getLeaveReport = async (req, res) => {
  try {
    const { month, year, leaveType, status } = req.query;
    let query = {};
    
    if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      query.fromDate = { $lte: endDate };
      query.toDate = { $gte: startDate };
    }
    if (leaveType) query.leaveType = leaveType;
    if (status) query.status = status;
    
    const leaves = await Leave.find(query)
      .populate('employee', 'firstName lastName employeeCode department')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } })
      .sort({ createdAt: -1 });
    
    const summary = {
      total: leaves.length,
      pending: leaves.filter(l => l.status === 'pending').length,
      approved: leaves.filter(l => l.status === 'approved').length,
      rejected: leaves.filter(l => l.status === 'rejected').length,
      totalDays: leaves.filter(l => l.status === 'approved').reduce((sum, l) => sum + l.totalDays, 0),
      byType: {
        casual: leaves.filter(l => l.leaveType === 'casual').length,
        sick: leaves.filter(l => l.leaveType === 'sick').length,
        earned: leaves.filter(l => l.leaveType === 'earned').length,
        unpaid: leaves.filter(l => l.leaveType === 'unpaid').length
      }
    };
    
    const data = leaves.map(l => ({
      employeeCode: l.employee?.employeeCode,
      employeeName: `${l.employee?.firstName} ${l.employee?.lastName}`,
      department: l.employee?.department?.name || '-',
      leaveType: l.leaveType,
      fromDate: l.fromDate,
      toDate: l.toDate,
      totalDays: l.totalDays,
      reason: l.reason,
      status: l.status,
      appliedOn: l.createdAt
    }));
    
    res.json({ summary, data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get payroll report
// @route   GET /api/reports/payroll
exports.getPayrollReport = async (req, res) => {
  try {
    const { month, year, department } = req.query;
    let query = { month: parseInt(month), year: parseInt(year) };
    
    const payrolls = await Payroll.find(query)
      .populate('employee', 'firstName lastName employeeCode department designation bankDetails')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } });
    
    let filteredPayrolls = payrolls;
    if (department) {
      filteredPayrolls = payrolls.filter(p => p.employee?.department?._id?.toString() === department);
    }
    
    const summary = {
      totalEmployees: filteredPayrolls.length,
      totalGross: filteredPayrolls.reduce((sum, p) => sum + p.grossEarnings, 0),
      totalDeductions: filteredPayrolls.reduce((sum, p) => sum + p.totalDeductions, 0),
      totalNet: filteredPayrolls.reduce((sum, p) => sum + p.netSalary, 0),
      totalPF: filteredPayrolls.reduce((sum, p) => sum + p.pf, 0),
      totalESI: filteredPayrolls.reduce((sum, p) => sum + p.esi, 0),
      totalPT: filteredPayrolls.reduce((sum, p) => sum + p.professionalTax, 0),
      totalTDS: filteredPayrolls.reduce((sum, p) => sum + p.tds, 0),
      statusBreakdown: {
        draft: filteredPayrolls.filter(p => p.status === 'draft').length,
        processed: filteredPayrolls.filter(p => p.status === 'processed').length,
        paid: filteredPayrolls.filter(p => p.status === 'paid').length
      }
    };
    
    const data = filteredPayrolls.map(p => ({
      employeeCode: p.employee?.employeeCode,
      employeeName: `${p.employee?.firstName} ${p.employee?.lastName}`,
      department: p.employee?.department?.name || '-',
      designation: p.employee?.designation,
      basicSalary: p.basicSalary,
      hra: p.hra,
      allowances: p.conveyanceAllowance + p.medicalAllowance + p.specialAllowance,
      grossEarnings: p.grossEarnings,
      pf: p.pf,
      esi: p.esi,
      pt: p.professionalTax,
      tds: p.tds,
      totalDeductions: p.totalDeductions,
      netSalary: p.netSalary,
      bankAccount: p.employee?.bankDetails?.accountNumber,
      bankName: p.employee?.bankDetails?.bankName,
      status: p.status
    }));
    
    res.json({ summary, data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get department-wise report
// @route   GET /api/reports/department-wise
exports.getDepartmentReport = async (req, res) => {
  try {
    const departments = await Department.find({ isActive: true });
    const reportData = [];
    
    for (const dept of departments) {
      const employees = await Employee.find({ department: dept._id, status: { $in: ['active', 'probation'] } });
      const employeeIds = employees.map(e => e._id);
      
      // Current month payroll
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      const payrolls = await Payroll.find({
        employee: { $in: employeeIds },
        month: currentMonth,
        year: currentYear
      });
      
      reportData.push({
        department: dept.name,
        code: dept.code,
        totalEmployees: employees.length,
        totalSalaryCost: payrolls.reduce((sum, p) => sum + p.netSalary, 0),
        avgSalary: employees.length > 0 ? Math.round(payrolls.reduce((sum, p) => sum + p.netSalary, 0) / employees.length) : 0
      });
    }
    
    res.json({
      summary: {
        totalDepartments: reportData.length,
        totalEmployees: reportData.reduce((sum, r) => sum + r.totalEmployees, 0),
        totalSalaryCost: reportData.reduce((sum, r) => sum + r.totalSalaryCost, 0)
      },
      data: reportData
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get attrition report
// @route   GET /api/reports/attrition
exports.getAttritionReport = async (req, res) => {
  try {
    const { year } = req.query;
    const selectedYear = parseInt(year) || new Date().getFullYear();
    const monthlyData = [];
    
    for (let month = 1; month <= 12; month++) {
      const startDate = new Date(selectedYear, month - 1, 1);
      const endDate = new Date(selectedYear, month, 0);
      
      // Count exits in this month
      const exits = await Employee.countDocuments({
        status: 'exited',
        updatedAt: { $gte: startDate, $lte: endDate }
      });
      
      // Count new joins in this month
      const joins = await Employee.countDocuments({
        joiningDate: { $gte: startDate, $lte: endDate }
      });
      
      // Total employees at end of month
      const totalAtMonth = await Employee.countDocuments({
        joiningDate: { $lte: endDate },
        $or: [
          { status: { $ne: 'exited' } },
          { updatedAt: { $gt: endDate } }
        ]
      });
      
      monthlyData.push({
        month: startDate.toLocaleString('default', { month: 'short' }),
        monthNum: month,
        joins,
        exits,
        totalEmployees: totalAtMonth,
        attritionRate: totalAtMonth > 0 ? ((exits / totalAtMonth) * 100).toFixed(2) : 0
      });
    }
    
    const yearSummary = {
      totalJoins: monthlyData.reduce((sum, m) => sum + m.joins, 0),
      totalExits: monthlyData.reduce((sum, m) => sum + m.exits, 0),
      avgAttritionRate: (monthlyData.reduce((sum, m) => sum + parseFloat(m.attritionRate), 0) / 12).toFixed(2)
    };
    
    res.json({ year: selectedYear, summary: yearSummary, data: monthlyData });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get statutory compliance report
// @route   GET /api/reports/statutory
exports.getStatutoryReport = async (req, res) => {
  try {
    const { month, year } = req.query;
    const payrolls = await Payroll.find({ 
      month: parseInt(month), 
      year: parseInt(year),
      status: { $in: ['processed', 'paid'] }
    }).populate('employee', 'firstName lastName employeeCode pan');
    
    const pfReport = payrolls.filter(p => p.pf > 0).map(p => ({
      employeeCode: p.employee?.employeeCode,
      employeeName: `${p.employee?.firstName} ${p.employee?.lastName}`,
      basicSalary: p.basicSalary,
      employeePF: p.pf,
      employerPF: p.pf, // Assuming equal contribution
      totalPF: p.pf * 2
    }));
    
    const esiReport = payrolls.filter(p => p.esi > 0).map(p => ({
      employeeCode: p.employee?.employeeCode,
      employeeName: `${p.employee?.firstName} ${p.employee?.lastName}`,
      grossSalary: p.grossEarnings,
      employeeESI: p.esi,
      employerESI: Math.round(p.grossEarnings * 0.0325), // 3.25%
      totalESI: p.esi + Math.round(p.grossEarnings * 0.0325)
    }));
    
    const tdsReport = payrolls.filter(p => p.tds > 0).map(p => ({
      employeeCode: p.employee?.employeeCode,
      employeeName: `${p.employee?.firstName} ${p.employee?.lastName}`,
      pan: p.employee?.pan || 'N/A',
      grossSalary: p.grossEarnings,
      tdsDeducted: p.tds
    }));
    
    res.json({
      month: parseInt(month),
      year: parseInt(year),
      pf: {
        totalEmployees: pfReport.length,
        totalEmployeePF: pfReport.reduce((sum, p) => sum + p.employeePF, 0),
        totalEmployerPF: pfReport.reduce((sum, p) => sum + p.employerPF, 0),
        data: pfReport
      },
      esi: {
        totalEmployees: esiReport.length,
        totalEmployeeESI: esiReport.reduce((sum, e) => sum + e.employeeESI, 0),
        totalEmployerESI: esiReport.reduce((sum, e) => sum + e.employerESI, 0),
        data: esiReport
      },
      tds: {
        totalEmployees: tdsReport.length,
        totalTDS: tdsReport.reduce((sum, t) => sum + t.tdsDeducted, 0),
        data: tdsReport
      },
      pt: {
        totalEmployees: payrolls.filter(p => p.professionalTax > 0).length,
        totalPT: payrolls.reduce((sum, p) => sum + p.professionalTax, 0)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
