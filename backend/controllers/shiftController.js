const ShiftTemplate = require('../models/ShiftTemplate');
const Employee = require('../models/Employee');
const { manualAuditLog } = require('../middleware/auditLogging');

exports.createShiftTemplate = async (req, res) => {
  try {
    const {
      shiftName,
      shiftCode,
      shiftType,
      checkInTime,
      checkOutTime,
      workingHours,
      lateGracePeriodMinutes,
      applicableDays,
    } = req.body;

    const existingShift = await ShiftTemplate.findOne({
      tenantId: req.user.tenantId,
      shiftCode,
    });

    if (existingShift) {
      return res.status(400).json({ message: 'Shift code already exists' });
    }

    const shift = new ShiftTemplate({
      tenantId: req.user.tenantId,
      shiftName,
      shiftCode,
      shiftType,
      checkInTime,
      checkOutTime,
      workingHours,
      lateGracePeriodMinutes,
      applicableDays,
      createdBy: req.user._id,
    });

    await shift.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'CREATE',
      'ShiftTemplate',
      shift._id,
      null,
      `Created shift template ${shiftName}`
    );

    res.status(201).json({ message: 'Shift template created', data: shift });
  } catch (error) {
    res.status(500).json({ message: 'Error creating shift template', error: error.message });
  }
};

exports.getShiftTemplates = async (req, res) => {
  try {
    const { limit = 10, skip = 0, status = 'ACTIVE' } = req.query;

    const query = { tenantId: req.user.tenantId };
    if (status) query.status = status;

    const shifts = await ShiftTemplate.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await ShiftTemplate.countDocuments(query);

    res.json({ data: shifts, total, limit: parseInt(limit), skip: parseInt(skip) });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching shift templates' });
  }
};

exports.updateShiftTemplate = async (req, res) => {
  try {
    const updates = req.body;
    const shift = await ShiftTemplate.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    });

    if (!shift) {
      return res.status(404).json({ message: 'Shift template not found' });
    }

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'ShiftTemplate',
      shift._id,
      { updates },
      `Updated shift template`
    );

    res.json({ message: 'Shift template updated', data: shift });
  } catch (error) {
    res.status(500).json({ message: 'Error updating shift template' });
  }
};

exports.deleteShiftTemplate = async (req, res) => {
  try {
    // Check if shift is assigned to employees
    const assignmentCount = await Employee.countDocuments({
      tenantId: req.user.tenantId,
      shift: req.params.id,
    });

    if (assignmentCount > 0) {
      return res.status(400).json({ message: 'Cannot delete shift - assigned to employees' });
    }

    const shift = await ShiftTemplate.findByIdAndDelete(req.params.id);

    if (!shift) {
      return res.status(404).json({ message: 'Shift template not found' });
    }

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'DELETE',
      'ShiftTemplate',
      req.params.id,
      null,
      `Deleted shift template`
    );

    res.json({ message: 'Shift template deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting shift template' });
  }
};

exports.assignShiftToEmployee = async (req, res) => {
  try {
    const { employeeId, shiftId } = req.body;

    const employee = await Employee.findByIdAndUpdate(
      employeeId,
      { shift: shiftId },
      { new: true }
    );

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Update shift assignment count
    await ShiftTemplate.findByIdAndUpdate(shiftId, {
      $inc: { assignedEmployeeCount: 1 },
    });

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'ShiftTemplate',
      shiftId,
      { employeeId },
      `Assigned shift to employee ${employee.name}`
    );

    res.json({ message: 'Shift assigned to employee', data: employee });
  } catch (error) {
    res.status(500).json({ message: 'Error assigning shift' });
  }
};

exports.getShiftDetails = async (req, res) => {
  try {
    const shift = await ShiftTemplate.findById(req.params.id);

    if (!shift) {
      return res.status(404).json({ message: 'Shift not found' });
    }

    // Get assigned employees
    const employees = await Employee.find({
      tenantId: req.user.tenantId,
      shift: req.params.id,
    }).select('name employeeCode department');

    res.json({
      data: {
        shift,
        assignedEmployees: employees,
        employeeCount: employees.length,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching shift details' });
  }
};
