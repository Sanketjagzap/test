const SalaryRevision = require('../models/SalaryRevision');
const Employee = require('../models/Employee');
const Payroll = require('../models/Payroll');
const { manualAuditLog } = require('../middleware/auditLogging');

exports.createSalaryRevision = async (req, res) => {
  try {
    const {
      employeeId,
      effectiveDate,
      reason,
      newBasicSalary,
      newHRA,
      newDA,
      newAllowances,
      arrearsFromDate,
      arrearsApplicable,
    } = req.body;

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Calculate CTC and percentage increase
    const previousCTC = employee.ctc || 0;
    const newEarnings =
      (newBasicSalary || employee.basicSalary) +
      (newHRA || employee.hra) +
      (newDA || 0) +
      Object.values(newAllowances || {}).reduce((a, b) => a + b, 0);
    const newCTC = newEarnings * 12;
    const percentageIncrease = ((newCTC - previousCTC) / previousCTC) * 100;

    // Calculate arrears if applicable
    let arrearsAmount = 0;
    if (arrearsApplicable && arrearsFromDate) {
      const from = new Date(arrearsFromDate);
      const to = new Date(effectiveDate);
      const monthsDiff = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
      const oldMonthlyEarnings = (previousCTC / 12);
      const newMonthlyEarnings = newEarnings;
      arrearsAmount = (newMonthlyEarnings - oldMonthlyEarnings) * monthsDiff;
    }

    const salaryRevision = new SalaryRevision({
      tenantId: req.user.tenantId,
      employee: employeeId,
      effectiveDate,
      revisionNumber: `REV-${Date.now()}`,
      reason,
      previousSalaryStructure: {
        basicSalary: employee.basicSalary,
        hra: employee.hra,
        totalEarnings: previousCTC / 12,
      },
      newSalaryStructure: {
        basicSalary: newBasicSalary || employee.basicSalary,
        hra: newHRA || employee.hra,
        totalEarnings: newEarnings,
      },
      previousCTC,
      newCTC,
      percentageIncrease,
      absoluteIncrease: newCTC - previousCTC,
      arrearsApplicable,
      arrearsFromDate: arrearsApplicable ? arrearsFromDate : null,
      arrearsAmount,
      createdBy: req.user._id,
    });

    await salaryRevision.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'CREATE',
      'SalaryRevision',
      salaryRevision._id,
      { reason, percentageIncrease },
      `Created salary revision for employee ${employee.name}`
    );

    res.status(201).json({
      message: 'Salary revision created',
      data: salaryRevision,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error creating salary revision', error: error.message });
  }
};

exports.getSalaryRevisions = async (req, res) => {
  try {
    const { status = 'PENDING', limit = 10, skip = 0 } = req.query;

    const query = { tenantId: req.user.tenantId };
    if (status) query.approvalStatus = status;

    const revisions = await SalaryRevision.find(query)
      .populate('employee', 'name employeeCode')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await SalaryRevision.countDocuments(query);

    res.json({ data: revisions, total, limit: parseInt(limit), skip: parseInt(skip) });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching salary revisions' });
  }
};

exports.approveSalaryRevision = async (req, res) => {
  try {
    const { approvalComments } = req.body;
    const revision = await SalaryRevision.findById(req.params.id);

    if (!revision) {
      return res.status(404).json({ message: 'Salary revision not found' });
    }

    revision.approvalStatus = 'APPROVED';
    revision.approvedBy = req.user._id;
    revision.approvalDate = new Date();
    revision.approvalComments = approvalComments;

    await revision.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'APPROVE',
      'SalaryRevision',
      revision._id,
      null,
      `Approved salary revision for employee`
    );

    res.json({ message: 'Salary revision approved', data: revision });
  } catch (error) {
    res.status(500).json({ message: 'Error approving salary revision' });
  }
};

exports.implementSalaryRevision = async (req, res) => {
  try {
    const revision = await SalaryRevision.findById(req.params.id);

    if (!revision || revision.approvalStatus !== 'APPROVED') {
      return res.status(400).json({ message: 'Revision must be approved first' });
    }

    // Update employee salary structure
    await Employee.findByIdAndUpdate(revision.employee, {
      basicSalary: revision.newSalaryStructure.basicSalary,
      hra: revision.newSalaryStructure.hra,
      ctc: revision.newCTC,
    });

    // Create payroll for arrears if applicable
    if (revision.arrearsApplicable && revision.arrearsAmount > 0) {
      await Payroll.create({
        tenantId: revision.tenantId,
        employee: revision.employee,
        month: new Date(revision.arrearsFromDate).getMonth(),
        year: new Date(revision.arrearsFromDate).getFullYear(),
        otherEarnings: revision.arrearsAmount,
        description: `Arrears from salary revision ${revision.revisionNumber}`,
      });
    }

    revision.implemented = true;
    revision.implementationDate = new Date();
    revision.implementedBy = req.user._id;

    await revision.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'SalaryRevision',
      revision._id,
      { implemented: true, arrearsAmount: revision.arrearsAmount },
      `Implemented salary revision for employee`
    );

    res.json({ message: 'Salary revision implemented', data: revision });
  } catch (error) {
    res.status(500).json({ message: 'Error implementing salary revision' });
  }
};

exports.rejectSalaryRevision = async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    const revision = await SalaryRevision.findById(req.params.id);

    if (!revision) {
      return res.status(404).json({ message: 'Salary revision not found' });
    }

    revision.approvalStatus = 'REJECTED';
    revision.rejectionReason = rejectionReason;

    await revision.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'REJECT',
      'SalaryRevision',
      revision._id,
      { rejectionReason },
      `Rejected salary revision`
    );

    res.json({ message: 'Salary revision rejected', data: revision });
  } catch (error) {
    res.status(500).json({ message: 'Error rejecting salary revision' });
  }
};
