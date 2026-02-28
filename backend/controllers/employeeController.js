const Employee = require('../models/Employee');
const User = require('../models/User');
const { createNotification } = require('./notificationController');

// @desc    Get all employees
// @route   GET /api/employees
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
      .limit(limit * 1).skip((page - 1) * limit).sort({ createdAt: -1 });
    const count = await Employee.countDocuments(query);

    // Attach linked user role to each employee
    const employeeIds = employees.map(e => e._id);
    const linkedUsers = await User.find({ employeeId: { $in: employeeIds } }).select('employeeId role');
    const roleMap = {};
    linkedUsers.forEach(u => { roleMap[u.employeeId.toString()] = u.role; });

    const employeesWithRole = employees.map(emp => {
      const empObj = emp.toObject();
      empObj.userRole = roleMap[emp._id.toString()] || 'employee';
      return empObj;
    });

    res.json({ employees: employeesWithRole, totalPages: Math.ceil(count / limit), currentPage: page, total: count });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single employee
// @route   GET /api/employees/:id
exports.getEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id)
      .populate('department', 'name')
      .populate('reportingManager', 'firstName lastName employeeCode');
    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    res.json(employee);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create employee
// @route   POST /api/employees
exports.createEmployee = async (req, res) => {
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
    
    const { password, ...employeeFields } = req.body;
    const employeeData = { ...employeeFields, employeeCode: nextCode };
    const employee = await Employee.create(employeeData);
    
    // Create user account for login
    if (password) {
      const userRole = req.body.role || 'employee';
      await User.create({
        name: `${employee.firstName} ${employee.lastName}`,
        email: employee.email,
        password: password,
        role: userRole,
        employeeId: employee._id
      });
    }
    
    // Create notification for new employee
    const dept = await Employee.findById(employee._id).populate('department', 'name');
    createNotification({
      title: 'New employee joined',
      message: `${employee.firstName} ${employee.lastName} joined ${dept?.department?.name || 'the company'}`,
      type: 'employee',
      forRole: 'all'
    });
    
    res.status(201).json(employee);
  } catch (error) {
    console.error('Create employee error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update employee
// @route   PUT /api/employees/:id
exports.updateEmployee = async (req, res) => {
  try {
    const { password, ...updateFields } = req.body;
    
    const employee = await Employee.findByIdAndUpdate(req.params.id, updateFields, { new: true, runValidators: true });
    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    
    // Update user password if provided
    if (password) {
      const user = await User.findOne({ employeeId: employee._id });
      if (user) {
        user.password = password;
        await user.save(); // This will trigger the pre-save hook to hash password
      }
    }
    
    // Update user email/name/role if changed
    const userUpdate = { name: `${employee.firstName} ${employee.lastName}`, email: employee.email };
    if (req.body.role) {
      userUpdate.role = req.body.role;
    }
    await User.findOneAndUpdate(
      { employeeId: employee._id },
      userUpdate
    );
    
    res.json(employee);
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete employee
// @route   DELETE /api/employees/:id
exports.deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get employee stats
// @route   GET /api/employees/stats
exports.getEmployeeStats = async (req, res) => {
  try {
    const totalEmployees = await Employee.countDocuments();
    const activeEmployees = await Employee.countDocuments({ status: 'active' });
    const onNotice = await Employee.countDocuments({ status: 'on-notice' });
    const probation = await Employee.countDocuments({ status: 'probation' });
    
    // New joins this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const newJoins = await Employee.countDocuments({ joiningDate: { $gte: startOfMonth } });
    
    const departmentWise = await Employee.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dept' } },
      { $unwind: '$dept' },
      { $project: { department: '$dept.name', count: 1, _id: 0 } }
    ]);
    res.json({ totalEmployees, activeEmployees, onNotice, probation, newJoins, departmentWise });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
