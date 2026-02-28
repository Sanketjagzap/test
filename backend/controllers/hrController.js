const Employee = require('../models/Employee');
const User = require('../models/User');
const Leave = require('../models/Leave');
const Attendance = require('../models/Attendance');
const Payroll = require('../models/Payroll');
const Department = require('../models/Department');
const { createNotification } = require('./notificationController');

// ──────────────────────────── HR DASHBOARD ────────────────────────────

// @desc    Get HR dashboard stats
// @route   GET /api/hr/dashboard
exports.getHRDashboard = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    // Employee stats
    const totalEmployees = await Employee.countDocuments();
    const activeEmployees = await Employee.countDocuments({ status: 'active' });
    const probation = await Employee.countDocuments({ status: 'probation' });
    const onNotice = await Employee.countDocuments({ status: 'on-notice' });

    // New joins this month
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const newJoins = await Employee.countDocuments({ joiningDate: { $gte: startOfMonth } });

    // Attendance today
    const todayAttendance = await Attendance.countDocuments({
      date: { $gte: today, $lte: endOfDay }
    });
    const lateToday = await Attendance.countDocuments({
      date: { $gte: today, $lte: endOfDay },
      status: 'late'
    });

    // Pending leaves
    const pendingLeaves = await Leave.countDocuments({ status: 'pending' });
    const approvedToday = await Leave.countDocuments({
      status: 'approved',
      updatedAt: { $gte: today, $lte: endOfDay }
    });

    // Department count
    const departmentCount = await Department.countDocuments();

    // Department-wise employee count
    const departmentStats = await Employee.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dept' } },
      { $unwind: '$dept' },
      { $project: { name: '$dept.name', count: 1 } },
      { $sort: { count: -1 } }
    ]);

    // Recent employees joined
    const recentJoins = await Employee.find()
      .sort({ joiningDate: -1 })
      .limit(5)
      .populate('department', 'name')
      .select('firstName lastName designation department joiningDate status employeeCode');

    // Upcoming birthdays
    const currentMonth = today.getMonth() + 1;
    const upcomingBirthdays = await Employee.find({
      status: 'active',
      $expr: { $eq: [{ $month: '$dateOfBirth' }, currentMonth] }
    }).select('firstName lastName dateOfBirth department designation').populate('department', 'name').limit(5);

    res.json({
      stats: {
        totalEmployees,
        activeEmployees,
        probation,
        onNotice,
        newJoins,
        todayAttendance,
        lateToday,
        pendingLeaves,
        approvedToday,
        departmentCount
      },
      departmentStats,
      recentJoins,
      upcomingBirthdays
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ──────────────────────────── EMPLOYEE MANAGEMENT ────────────────────────────

// @desc    Get all employees with filters
// @route   GET /api/hr/employees
exports.getEmployees = async (req, res) => {
  try {
    const { status, department, search, page = 1, limit = 10 } = req.query;
    let query = {};
    if (status) query.status = status;
    if (department) query.department = department;
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { employeeCode: { $regex: search, $options: 'i' } }
      ];
    }

    const employees = await Employee.find(query)
      .populate('department', 'name')
      .populate('reportingManager', 'firstName lastName')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await Employee.countDocuments(query);

    // Attach linked user role
    const employeeIds = employees.map(e => e._id);
    const linkedUsers = await User.find({ employeeId: { $in: employeeIds } }).select('employeeId role');
    const roleMap = {};
    linkedUsers.forEach(u => { roleMap[u.employeeId.toString()] = u.role; });

    const employeesWithRole = employees.map(emp => {
      const empObj = emp.toObject();
      empObj.userRole = roleMap[emp._id.toString()] || 'employee';
      return empObj;
    });

    res.json({
      employees: employeesWithRole,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add new employee
// @route   POST /api/hr/employees
exports.addEmployee = async (req, res) => {
  try {
    // Auto-generate employee code: VAN-YYYY-XXXX
    const currentYear = new Date().getFullYear();
    const yearPrefix = `VAN-${currentYear}-`;
    const lastEmployee = await Employee.findOne({
      employeeCode: { $regex: `^${yearPrefix}` }
    }).sort({ employeeCode: -1 });

    let nextNum = 1;
    if (lastEmployee && lastEmployee.employeeCode) {
      const parts = lastEmployee.employeeCode.split('-');
      nextNum = (parseInt(parts[2]) || 0) + 1;
    }
    const nextCode = `${yearPrefix}${String(nextNum).padStart(4, '0')}`;

    // Parse nested JSON fields sent as strings (when using FormData / multipart)
    const body = { ...req.body };
    ['address', 'permanentAddress', 'emergencyContact', 'bankDetails'].forEach(field => {
      if (typeof body[field] === 'string') {
        try { body[field] = JSON.parse(body[field]); } catch (e) {}
      }
    });
    if (typeof body.sameAsPresent === 'string') {
      body.sameAsPresent = body.sameAsPresent === 'true';
    }

    const { password, role, ...employeeFields } = body;

    // Handle document uploads
    let documents = [];
    if (req.files && req.files.length > 0) {
      documents = req.files.map(file => ({
        name: file.originalname,
        type: body[`docType_${file.fieldname}`] || 'other',
        url: `/uploads/documents/${file.filename}`,
        uploadedAt: new Date()
      }));
    }

    const employeeData = {
      ...employeeFields,
      employeeCode: nextCode,
      documents: documents.length > 0 ? documents : undefined
    };

    // Auto-calculate confirmation date from joining date + probation period
    if (employeeData.joiningDate && employeeData.probationPeriod) {
      const joinDate = new Date(employeeData.joiningDate);
      joinDate.setMonth(joinDate.getMonth() + parseInt(employeeData.probationPeriod));
      if (!employeeData.confirmationDate) {
        employeeData.confirmationDate = joinDate;
      }
    }

    const employee = await Employee.create(employeeData);

    // Create user account for login
    if (password) {
      const userRole = role || 'employee';
      let permissions = {};
      switch (userRole) {
        case 'hr':
          permissions = {
            canViewEmployees: true, canEditEmployees: true,
            canViewPayroll: true, canProcessPayroll: true,
            canApproveLeave: true, canViewReports: true
          };
          break;
        case 'manager':
          permissions = {
            canViewEmployees: true, canEditEmployees: false,
            canViewPayroll: false, canProcessPayroll: false,
            canApproveLeave: true, canViewReports: true
          };
          break;
        default:
          permissions = {
            canViewEmployees: false, canEditEmployees: false,
            canViewPayroll: false, canProcessPayroll: false,
            canApproveLeave: false, canViewReports: false
          };
      }
      await User.create({
        name: `${employee.firstName} ${employee.lastName}`,
        email: employee.email,
        password,
        role: userRole,
        employeeId: employee._id,
        permissions
      });
    }

    // Create notification
    try {
      await createNotification({
        title: 'New Employee Added',
        message: `${employee.firstName} ${employee.lastName} has been added as ${employee.designation}`,
        type: 'employee'
      });
    } catch (e) {}

    const populated = await Employee.findById(employee._id)
      .populate('department', 'name')
      .populate('reportingManager', 'firstName lastName');
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Upload documents to existing employee
// @route   POST /api/hr/employees/:id/documents
exports.uploadDocuments = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    const newDocs = req.files.map((file, i) => ({
      name: file.originalname,
      type: req.body[`docType_${i}`] || req.body.docType || 'other',
      url: `/uploads/documents/${file.filename}`,
      uploadedAt: new Date()
    }));

    employee.documents.push(...newDocs);
    await employee.save();

    res.json({ message: 'Documents uploaded', documents: employee.documents });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a document from employee
// @route   DELETE /api/hr/employees/:id/documents/:docId
exports.deleteDocument = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    employee.documents = employee.documents.filter(
      d => d._id.toString() !== req.params.docId
    );
    await employee.save();

    res.json({ message: 'Document deleted', documents: employee.documents });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update employee
// @route   PUT /api/hr/employees/:id
exports.updateEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    // Parse nested JSON fields sent as strings (FormData)
    const body = { ...req.body };
    ['address', 'permanentAddress', 'emergencyContact', 'bankDetails'].forEach(field => {
      if (typeof body[field] === 'string') {
        try { body[field] = JSON.parse(body[field]); } catch (e) {}
      }
    });
    if (typeof body.sameAsPresent === 'string') {
      body.sameAsPresent = body.sameAsPresent === 'true';
    }

    const { password, role, ...updateData } = body;

    // Handle new document uploads during edit
    if (req.files && req.files.length > 0) {
      const newDocs = req.files.map(file => ({
        name: file.originalname,
        type: body[`docType_${file.fieldname}`] || 'other',
        url: `/uploads/documents/${file.filename}`,
        uploadedAt: new Date()
      }));
      updateData.documents = [...(employee.documents || []), ...newDocs];
    }

    // Auto-calculate confirmation date
    if (updateData.joiningDate && updateData.probationPeriod && !updateData.confirmationDate) {
      const joinDate = new Date(updateData.joiningDate);
      joinDate.setMonth(joinDate.getMonth() + parseInt(updateData.probationPeriod));
      updateData.confirmationDate = joinDate;
    }

    const updated = await Employee.findByIdAndUpdate(req.params.id, updateData, { new: true })
      .populate('department', 'name')
      .populate('reportingManager', 'firstName lastName');

    // Update user account if password or role changed
    const user = await User.findOne({ employeeId: req.params.id });
    if (user) {
      if (password) user.password = password;
      if (role && role !== user.role) {
        user.role = role;
        let permissions = {};
        switch (role) {
          case 'hr':
            permissions = {
              canViewEmployees: true, canEditEmployees: true,
              canViewPayroll: true, canProcessPayroll: true,
              canApproveLeave: true, canViewReports: true
            };
            break;
          case 'manager':
            permissions = {
              canViewEmployees: true, canEditEmployees: false,
              canViewPayroll: false, canProcessPayroll: false,
              canApproveLeave: true, canViewReports: true
            };
            break;
          default:
            permissions = {
              canViewEmployees: false, canEditEmployees: false,
              canViewPayroll: false, canProcessPayroll: false,
              canApproveLeave: false, canViewReports: false
            };
        }
        user.permissions = permissions;
      }
      user.name = `${updateData.firstName || employee.firstName} ${updateData.lastName || employee.lastName}`;
      if (updateData.email) user.email = updateData.email;
      await user.save();
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ──────────────────────────── LEAVE MANAGEMENT ────────────────────────────

// @desc    Get all leaves (HR view)
// @route   GET /api/hr/leaves
exports.getLeaves = async (req, res) => {
  try {
    const { status, employee, leaveType, page = 1, limit = 20 } = req.query;
    let query = {};
    if (status) query.status = status;
    if (employee) query.employee = employee;
    if (leaveType) query.leaveType = leaveType;

    const leaves = await Leave.find(query)
      .populate('employee', 'firstName lastName employeeCode department designation')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Leave.countDocuments(query);
    const pendingCount = await Leave.countDocuments({ status: 'pending' });

    res.json({
      leaves,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count,
      pendingCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve/Reject leave
// @route   PUT /api/hr/leaves/:id/action
exports.leaveAction = async (req, res) => {
  try {
    const { action, remarks } = req.body; // action: 'approved' | 'rejected'
    const leave = await Leave.findById(req.params.id).populate('employee', 'firstName lastName leaveBalance');
    if (!leave) return res.status(404).json({ message: 'Leave not found' });
    if (leave.status !== 'pending') return res.status(400).json({ message: 'Leave already processed' });

    leave.status = action;
    leave.remarks = remarks || '';
    leave.approvedBy = req.user._id;
    await leave.save();

    // If approved, deduct leave balance
    if (action === 'approved') {
      const employee = await Employee.findById(leave.employee._id);
      if (employee && employee.leaveBalance[leave.leaveType] !== undefined) {
        employee.leaveBalance[leave.leaveType] = Math.max(0, employee.leaveBalance[leave.leaveType] - leave.totalDays);
        await employee.save();
      }
    }

    try {
      await createNotification({
        title: `Leave ${action === 'approved' ? 'Approved' : 'Rejected'}`,
        message: `Leave request for ${leave.employee.firstName} ${leave.employee.lastName} has been ${action}`,
        type: 'leave',
        userId: leave.employee._id
      });
    } catch (e) {}

    res.json({ message: `Leave ${action} successfully`, leave });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ──────────────────────────── ATTENDANCE MANAGEMENT ────────────────────────────

// @desc    Get attendance records (HR view)
// @route   GET /api/hr/attendance
exports.getAttendance = async (req, res) => {
  try {
    const { date, employee, status, department } = req.query;
    let query = {};

    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setHours(23, 59, 59, 999);
      query.date = { $gte: d, $lte: end };
    }
    if (employee) query.employee = employee;
    if (status) query.status = status;

    let attendanceQuery = Attendance.find(query)
      .populate('employee', 'firstName lastName employeeCode department designation')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } })
      .sort({ date: -1 })
      .limit(100);

    const records = await attendanceQuery;

    // Filter by department if needed
    let filtered = records;
    if (department) {
      filtered = records.filter(r => r.employee?.department?._id?.toString() === department);
    }

    // Today stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);
    const totalEmployees = await Employee.countDocuments({ status: { $in: ['active', 'probation'] } });
    const present = await Attendance.countDocuments({ date: { $gte: today, $lte: endOfDay }, status: { $in: ['present', 'late'] } });
    const late = await Attendance.countDocuments({ date: { $gte: today, $lte: endOfDay }, status: 'late' });
    const onLeave = await Leave.countDocuments({ status: 'approved', fromDate: { $lte: endOfDay }, toDate: { $gte: today } });

    res.json({
      records: filtered,
      stats: {
        totalEmployees,
        present,
        late,
        absent: totalEmployees - present - onLeave,
        onLeave
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark bulk attendance (HR)
// @route   POST /api/hr/attendance/bulk
exports.bulkAttendance = async (req, res) => {
  try {
    const { date, records } = req.body;
    const results = [];

    for (const record of records) {
      const existing = await Attendance.findOne({
        employee: record.employee,
        date: new Date(date)
      });
      if (existing) {
        existing.status = record.status;
        if (record.clockIn) existing.clockIn = record.clockIn;
        if (record.clockOut) existing.clockOut = record.clockOut;
        await existing.save();
        results.push(existing);
      } else {
        const att = await Attendance.create({
          employee: record.employee,
          date: new Date(date),
          status: record.status,
          clockIn: record.clockIn || null,
          clockOut: record.clockOut || null
        });
        results.push(att);
      }
    }

    res.json({ message: `${results.length} attendance records updated`, results });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ──────────────────────────── PAYROLL ────────────────────────────

// @desc    Get payroll records (HR view)
// @route   GET /api/hr/payroll
exports.getPayroll = async (req, res) => {
  try {
    const { month, year, status } = req.query;
    let query = {};
    if (month) query.month = parseInt(month);
    if (year) query.year = parseInt(year);
    if (status) query.status = status;

    const payrolls = await Payroll.find(query)
      .populate('employee', 'firstName lastName employeeCode department designation basicSalary hra allowances')
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } })
      .sort({ createdAt: -1 });

    // Summary
    const totalGross = payrolls.reduce((sum, p) => sum + (p.grossSalary || 0), 0);
    const totalDeductions = payrolls.reduce((sum, p) => sum + (p.totalDeductions || 0), 0);
    const totalNet = payrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0);
    const processed = payrolls.filter(p => p.status === 'processed').length;
    const paid = payrolls.filter(p => p.status === 'paid').length;
    const pending = payrolls.filter(p => p.status === 'draft' || p.status === 'generated').length;

    res.json({
      payrolls,
      summary: { totalGross, totalDeductions, totalNet, processed, paid, pending, total: payrolls.length }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Generate payroll for month (HR)
// @route   POST /api/hr/payroll/generate
exports.generatePayroll = async (req, res) => {
  try {
    const { month, year } = req.body;
    const employees = await Employee.find({ status: { $in: ['active', 'probation'] } });

    const results = [];
    for (const emp of employees) {
      const existing = await Payroll.findOne({ employee: emp._id, month, year });
      if (existing) continue;

      const basicSalary = emp.basicSalary || 0;
      const hra = emp.hra || 0;
      const allowances = emp.allowances || 0;
      const grossSalary = basicSalary + hra + allowances;

      // PF: 12% of basic (employee contribution)
      const pf = Math.round(basicSalary * 0.12);
      // ESI: 0.75% of gross if gross <= 21000
      const esi = grossSalary <= 21000 ? Math.round(grossSalary * 0.0075) : 0;
      // Professional Tax (simplified)
      const professionalTax = grossSalary > 15000 ? 200 : 0;
      // TDS (simplified - 10% if gross > 50000)
      const tds = grossSalary > 50000 ? Math.round(grossSalary * 0.1) : 0;

      const totalDeductions = pf + esi + professionalTax + tds;
      const netSalary = grossSalary - totalDeductions;

      // Calculate working days and attendance
      const daysInMonth = new Date(year, month, 0).getDate();
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0, 23, 59, 59);

      const attendanceCount = await Attendance.countDocuments({
        employee: emp._id,
        date: { $gte: startDate, $lte: endDate },
        status: { $in: ['present', 'late', 'half-day'] }
      });

      const leaveDays = await Leave.countDocuments({
        employee: emp._id,
        status: 'approved',
        fromDate: { $lte: endDate },
        toDate: { $gte: startDate }
      });

      const payroll = await Payroll.create({
        employee: emp._id,
        month,
        year,
        basicSalary,
        hra,
        allowances,
        grossSalary,
        deductions: { pf, esi, professionalTax, tds },
        totalDeductions,
        netSalary,
        workingDays: daysInMonth,
        presentDays: attendanceCount,
        leaveDays,
        status: 'generated'
      });
      results.push(payroll);
    }

    res.json({ message: `Payroll generated for ${results.length} employees`, count: results.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Process payroll
// @route   PUT /api/hr/payroll/:id/process
exports.processPayroll = async (req, res) => {
  try {
    const payroll = await Payroll.findByIdAndUpdate(
      req.params.id,
      { status: 'processed', processedBy: req.user._id, processedAt: new Date() },
      { new: true }
    ).populate('employee', 'firstName lastName');
    if (!payroll) return res.status(404).json({ message: 'Payroll not found' });
    res.json(payroll);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ──────────────────────────── DEPARTMENT MANAGEMENT ────────────────────────────

// @desc    Get departments with employee counts
// @route   GET /api/hr/departments
exports.getDepartments = async (req, res) => {
  try {
    const departments = await Department.find().sort({ name: 1 });
    const deptWithCount = await Promise.all(departments.map(async (dept) => {
      const employeeCount = await Employee.countDocuments({ department: dept._id });
      return { ...dept.toObject(), employeeCount };
    }));
    res.json(deptWithCount);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add department
// @route   POST /api/hr/departments
exports.addDepartment = async (req, res) => {
  try {
    const dept = await Department.create(req.body);
    res.status(201).json(dept);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update department
// @route   PUT /api/hr/departments/:id
exports.updateDepartment = async (req, res) => {
  try {
    const dept = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!dept) return res.status(404).json({ message: 'Department not found' });
    res.json(dept);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete department
// @route   DELETE /api/hr/departments/:id
exports.deleteDepartment = async (req, res) => {
  try {
    const empCount = await Employee.countDocuments({ department: req.params.id });
    if (empCount > 0) return res.status(400).json({ message: `Cannot delete - ${empCount} employees belong to this department` });
    await Department.findByIdAndDelete(req.params.id);
    res.json({ message: 'Department deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ──────────────────────────── REPORTS ────────────────────────────

// @desc    Get HR reports
// @route   GET /api/hr/reports/:type
exports.getReport = async (req, res) => {
  try {
    const { type } = req.params;
    const { month, year, department, status } = req.query;

    let reportData = { summary: {}, data: [] };

    switch (type) {
      case 'headcount': {
        const total = await Employee.countDocuments();
        const active = await Employee.countDocuments({ status: 'active' });
        const probation = await Employee.countDocuments({ status: 'probation' });
        const onNotice = await Employee.countDocuments({ status: 'on-notice' });
        const exited = await Employee.countDocuments({ status: 'exited' });

        const deptWise = await Employee.aggregate([
          { $group: { _id: '$department', count: { $sum: 1 } } },
          { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dept' } },
          { $unwind: '$dept' },
          { $project: { name: '$dept.name', count: 1 } },
          { $sort: { count: -1 } }
        ]);

        reportData = {
          summary: { total, active, probation, onNotice, exited },
          data: deptWise
        };
        break;
      }

      case 'attendance': {
        const m = parseInt(month) || new Date().getMonth() + 1;
        const y = parseInt(year) || new Date().getFullYear();
        const startDate = new Date(y, m - 1, 1);
        const endDate = new Date(y, m, 0, 23, 59, 59);

        const presentDays = await Attendance.countDocuments({ date: { $gte: startDate, $lte: endDate }, status: 'present' });
        const lateDays = await Attendance.countDocuments({ date: { $gte: startDate, $lte: endDate }, status: 'late' });
        const absentDays = await Attendance.countDocuments({ date: { $gte: startDate, $lte: endDate }, status: 'absent' });

        // Daily breakdown
        const dailyData = await Attendance.aggregate([
          { $match: { date: { $gte: startDate, $lte: endDate } } },
          { $group: { _id: { $dayOfMonth: '$date' }, present: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } }, late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } }, absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } } } },
          { $sort: { '_id': 1 } },
          { $project: { day: '$_id', present: 1, late: 1, absent: 1 } }
        ]);

        reportData = {
          summary: { presentDays, lateDays, absentDays, total: presentDays + lateDays + absentDays },
          data: dailyData
        };
        break;
      }

      case 'leave': {
        const totalLeaves = await Leave.countDocuments();
        const approved = await Leave.countDocuments({ status: 'approved' });
        const rejected = await Leave.countDocuments({ status: 'rejected' });
        const pending = await Leave.countDocuments({ status: 'pending' });

        const leaveTypeData = await Leave.aggregate([
          { $group: { _id: '$leaveType', count: { $sum: 1 }, totalDays: { $sum: '$totalDays' } } },
          { $sort: { count: -1 } }
        ]);

        reportData = {
          summary: { totalLeaves, approved, rejected, pending },
          data: leaveTypeData
        };
        break;
      }

      case 'payroll': {
        const m = parseInt(month) || new Date().getMonth() + 1;
        const y = parseInt(year) || new Date().getFullYear();
        let payQuery = { month: m, year: y };

        const payrolls = await Payroll.find(payQuery)
          .populate('employee', 'firstName lastName department')
          .populate({ path: 'employee', populate: { path: 'department', select: 'name' } });

        const totalGross = payrolls.reduce((sum, p) => sum + (p.grossSalary || 0), 0);
        const totalNet = payrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0);
        const totalDeductions = payrolls.reduce((sum, p) => sum + (p.totalDeductions || 0), 0);

        // Department-wise salary
        const deptSalary = {};
        payrolls.forEach(p => {
          const deptName = p.employee?.department?.name || 'Unknown';
          if (!deptSalary[deptName]) deptSalary[deptName] = { gross: 0, net: 0, count: 0 };
          deptSalary[deptName].gross += p.grossSalary || 0;
          deptSalary[deptName].net += p.netSalary || 0;
          deptSalary[deptName].count += 1;
        });

        reportData = {
          summary: { totalGross, totalNet, totalDeductions, employeeCount: payrolls.length },
          data: Object.entries(deptSalary).map(([name, d]) => ({ name, ...d }))
        };
        break;
      }

      default:
        return res.status(400).json({ message: 'Invalid report type' });
    }

    res.json(reportData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
