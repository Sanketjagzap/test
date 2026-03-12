const EmployeeBenefit = require('../models/EmployeeBenefit');
const Benefit = require('../models/Benefit');
const Employee = require('../models/Employee');
const Tenant = require('../models/Tenant');
const User = require('../models/User');

// Enroll employee in a benefit
exports.enrollBenefit = async (req, res) => {
  try {
    const { employeeId, benefitId, coverageType, dependents, deductFromPayroll } = req.body;
    const { tenantId } = req;
    const userId = req.user.id;

    // Validate benefit exists
    const benefit = await Benefit.findOne({ _id: benefitId, tenantId });
    if (!benefit) {
      return res.status(404).json({ message: 'Benefit not found' });
    }

    // Check if enrollment period is open
    const now = new Date();
    if (
      benefit.enrollmentPeriod?.startDate &&
      benefit.enrollmentPeriod?.endDate &&
      (now < benefit.enrollmentPeriod.startDate || now > benefit.enrollmentPeriod.endDate)
    ) {
      return res.status(400).json({ message: 'Enrollment period is closed for this benefit' });
    }

    // Validate employee eligibility
    const employee = await Employee.findOne({ _id: employeeId, tenantId });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Check tenure requirement
    const employmentDate = new Date(employee.dateOfJoining);
    const months = Math.floor((now - employmentDate) / (1000 * 60 * 60 * 24 * 30));
    if (months < benefit.minTenureMonths) {
      return res.status(400).json({
        message: `Employee must have minimum ${benefit.minTenureMonths} months tenure to enroll in this benefit`,
      });
    }

    // Check if excluded designation
    if (
      benefit.excludedDesignations &&
      benefit.excludedDesignations.includes(employee.designation)
    ) {
      return res.status(400).json({
        message: `${employee.designation} is not eligible for this benefit`,
      });
    }

    // Check category eligibility
    if (
      benefit.eligibleEmployeeCategories &&
      benefit.eligibleEmployeeCategories.length > 0 &&
      !benefit.eligibleEmployeeCategories.includes(employee.category)
    ) {
      return res.status(400).json({
        message: `Employee category not eligible for this benefit`,
      });
    }

    // Check existing enrollment (prevent duplicate)
    const existingEnrollment = await EmployeeBenefit.findOne({
      tenantId,
      employee: employeeId,
      benefit: benefitId,
      enrollmentStatus: { $in: ['ACTIVE', 'SUSPENDED'] },
    });

    if (existingEnrollment) {
      return res.status(400).json({
        message: 'Employee is already enrolled in this benefit',
      });
    }

    // Check maximum enrollable employees limit
    if (benefit.maximumEnrollableEmployees) {
      const enrolledCount = await EmployeeBenefit.countDocuments({
        tenantId,
        benefit: benefitId,
        enrollmentStatus: { $in: ['ACTIVE', 'SUSPENDED'] },
      });

      if (enrolledCount >= benefit.maximumEnrollableEmployees) {
        return res.status(400).json({
          message: 'Benefit enrollment limit reached',
        });
      }
    }

    // Calculate contributions
    const monthlyPremium = benefit.monthlyPremiumPerEmployee || 0;
    const employeeContribution = Math.round(
      monthlyPremium * ((benefit.employeeContributionPercentage || 0) / 100)
    );
    const employerContribution = Math.round(
      monthlyPremium * ((benefit.employerContributionPercentage || 0) / 100)
    );

    // Determine coverage dates
    const coverageStartDate = new Date();
    let coverageEndDate = new Date();
    if (benefit.renewalFrequency === 'ANNUAL') {
      coverageEndDate.setFullYear(coverageEndDate.getFullYear() + 1);
    } else if (benefit.renewalFrequency === 'BIENNIAL') {
      coverageEndDate.setFullYear(coverageEndDate.getFullYear() + 2);
    } else if (benefit.renewalFrequency === 'TRIENNIAL') {
      coverageEndDate.setFullYear(coverageEndDate.getFullYear() + 3);
    }

    // Create enrollment record
    const employeeBenefit = new EmployeeBenefit({
      tenantId,
      employee: employeeId,
      benefit: benefitId,
      benefitName: benefit.name,
      benefitType: benefit.type,
      enrollmentDate: new Date(),
      enrollmentStatus: 'ACTIVE',
      coverageType: coverageType || benefit.coverage.type,
      dependents: dependents || [],
      monthlyPremium,
      employeeContribution,
      employerContribution,
      totalCost: employerContribution,
      coverageStartDate,
      coverageEndDate,
      renewalDate: new Date(coverageEndDate.getTime() - 30 * 24 * 60 * 60 * 1000), // 30 days before expiry
      remainingBalance: benefit.maximumClaimPerYear || benefit.coverageAmount || 0,
      deductFromPayroll: deductFromPayroll !== false,
      status: benefit.category === 'MANDATORY' ? 'ACTIVE' : 'PENDING', // Mandatory auto-approve
      createdBy: userId,
    });

    await employeeBenefit.save();

    // Update benefit enrollment count
    await Benefit.updateOne(
      { _id: benefitId },
      { $inc: { totalEnrolledEmployees: 1 } }
    );

    // If mandatory benefit, auto-approve
    if (benefit.category === 'MANDATORY') {
      employeeBenefit.status = 'ACTIVE';
      employeeBenefit.enrollmentStatus = 'ACTIVE';
      employeeBenefit.approvedBy = userId;
      employeeBenefit.approvalDate = new Date();
      await employeeBenefit.save();
    }

    // Log audit
    const auditLog = require('./auditLoggingHelper');
    await auditLog.manualAuditLog({
      tenantId,
      entityType: 'EmployeeBenefit',
      entityId: employeeBenefit._id,
      action: 'CREATE',
      oldData: {},
      newData: employeeBenefit.toObject(),
      userId,
      description: `Enrolled employee ${employee.firstName} ${employee.lastName} in benefit ${benefit.name}`,
    });

    res.status(201).json({
      message: 'Benefit enrollment successful',
      data: employeeBenefit,
    });
  } catch (error) {
    console.error('Error enrolling benefit:', error);
    res.status(500).json({ message: 'Error enrolling benefit', error: error.message });
  }
};

// Get employee's active benefits
exports.getEmployeeBenefits = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { tenantId } = req;

    const benefits = await EmployeeBenefit.find({
      tenantId,
      employee: employeeId,
    })
      .populate('benefit', 'name type description coverage')
      .populate('employee', 'firstName lastName email')
      .sort({ enrollmentDate: -1 });

    // Categorize by status
    const categorized = {
      active: benefits.filter((b) => b.enrollmentStatus === 'ACTIVE'),
      pending: benefits.filter((b) => b.status === 'PENDING'),
      inactive: benefits.filter((b) => b.enrollmentStatus === 'INACTIVE'),
      suspended: benefits.filter((b) => b.enrollmentStatus === 'SUSPENDED'),
      cancelled: benefits.filter((b) => b.enrollmentStatus === 'CANCELLED'),
    };

    res.json({
      data: benefits,
      summary: {
        totalEnrolled: benefits.length,
        active: categorized.active.length,
        pending: categorized.pending.length,
        inactive: categorized.inactive.length,
        totalCostPerMonth: benefits.reduce((sum, b) => sum + b.monthlyPremium, 0),
      },
      categorized,
    });
  } catch (error) {
    console.error('Error fetching employee benefits:', error);
    res.status(500).json({ message: 'Error fetching benefits', error: error.message });
  }
};

// Get all benefit enrollments for a benefit
exports.getEnrollmentsByBenefit = async (req, res) => {
  try {
    const { benefitId } = req.params;
    const { tenantId } = req;
    const { status, enrollmentStatus } = req.query;

    const query = { tenantId, benefit: benefitId };
    if (status) query.status = status;
    if (enrollmentStatus) query.enrollmentStatus = enrollmentStatus;

    const enrollments = await EmployeeBenefit.find(query)
      .populate('employee', 'firstName lastName email designation department')
      .populate('benefit', 'name type coverage')
      .sort({ enrollmentDate: -1 });

    const summary = {
      total: enrollments.length,
      active: enrollments.filter((e) => e.enrollmentStatus === 'ACTIVE').length,
      pending: enrollments.filter((e) => e.status === 'PENDING').length,
      totalMonthlyContribution: enrollments.reduce((sum, e) => sum + e.employeeContribution, 0),
      totalEmployerContribution: enrollments.reduce((sum, e) => sum + e.employerContribution, 0),
    };

    res.json({ data: enrollments, summary });
  } catch (error) {
    console.error('Error fetching enrollments:', error);
    res.status(500).json({ message: 'Error fetching enrollments', error: error.message });
  }
};

// Approve benefit enrollment (for optional benefits)
exports.approveBenefitEnrollment = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const { tenantId } = req;
    const userId = req.user.id;
    const { approvalNotes } = req.body;

    const enrollment = await EmployeeBenefit.findOne({
      _id: enrollmentId,
      tenantId,
    });

    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }

    enrollment.status = 'ACTIVE';
    enrollment.enrollmentStatus = 'ACTIVE';
    enrollment.approvedBy = userId;
    enrollment.approvalDate = new Date();

    await enrollment.save();

    // Log audit
    const auditLog = require('./auditLoggingHelper');
    await auditLog.manualAuditLog({
      tenantId,
      entityType: 'EmployeeBenefit',
      entityId: enrollmentId,
      action: 'APPROVE',
      oldData: { status: 'PENDING' },
      newData: { status: 'ACTIVE' },
      userId,
      description: `Approved benefit enrollment. ${approvalNotes || ''}`,
    });

    res.json({
      message: 'Enrollment approved successfully',
      data: enrollment,
    });
  } catch (error) {
    console.error('Error approving enrollment:', error);
    res.status(500).json({ message: 'Error approving enrollment', error: error.message });
  }
};

// Terminate benefit enrollment
exports.terminateBenefit = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const { tenantId } = req;
    const userId = req.user.id;
    const { terminationReason } = req.body;

    const enrollment = await EmployeeBenefit.findOne({
      _id: enrollmentId,
      tenantId,
    });

    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }

    const oldStatus = enrollment.enrollmentStatus;
    enrollment.enrollmentStatus = 'CANCELLED';
    enrollment.status = 'TERMINATED';
    enrollment.coverageEndDate = new Date();

    await enrollment.save();

    // Decrease enrollment count in benefit
    await Benefit.updateOne(
      { _id: enrollment.benefit },
      { $inc: { totalEnrolledEmployees: -1 } }
    );

    // Log audit
    const auditLog = require('./auditLoggingHelper');
    await auditLog.manualAuditLog({
      tenantId,
      entityType: 'EmployeeBenefit',
      entityId: enrollmentId,
      action: 'DELETE',
      oldData: { status: oldStatus },
      newData: { status: 'TERMINATED' },
      userId,
      description: `Terminated benefit enrollment. Reason: ${terminationReason || 'Not provided'}`,
    });

    res.json({
      message: 'Benefit enrollment terminated',
      data: enrollment,
    });
  } catch (error) {
    console.error('Error terminating benefit:', error);
    res.status(500).json({ message: 'Error terminating benefit', error: error.message });
  }
};

// Record benefit claim
exports.recordBenefitClaim = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const { tenantId } = req;
    const { claimAmount, claimDescription } = req.body;

    const enrollment = await EmployeeBenefit.findOne({
      _id: enrollmentId,
      tenantId,
    });

    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }

    if (enrollment.enrollmentStatus !== 'ACTIVE') {
      return res.status(400).json({ message: 'Benefit enrollment is not active' });
    }

    // Check remaining balance
    if (claimAmount > enrollment.remainingBalance) {
      return res.status(400).json({
        message: `Claim amount exceeds remaining balance of ${enrollment.remainingBalance}`,
      });
    }

    // Create claim record
    const claim = {
      claimNumber: `CLM-${Date.now()}`,
      claimDate: new Date(),
      claimAmount,
      status: 'SUBMITTED',
      description: claimDescription,
    };

    enrollment.claimsAvailed.push(claim);
    enrollment.totalClaimsAvailed += claimAmount;
    enrollment.remainingBalance -= claimAmount;

    await enrollment.save();

    res.json({
      message: 'Claim recorded successfully',
      claim,
      remainingBalance: enrollment.remainingBalance,
    });
  } catch (error) {
    console.error('Error recording claim:', error);
    res.status(500).json({ message: 'Error recording claim', error: error.message });
  }
};

// Get enrollment summary report
exports.getEnrollmentSummary = async (req, res) => {
  try {
    const { tenantId } = req;
    const { startDate, endDate } = req.query;

    const query = { tenantId };
    if (startDate && endDate) {
      query.enrollmentDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    const enrollments = await EmployeeBenefit.find(query).populate('benefit employee');

    // Group by benefit type
    const byType = {};
    enrollments.forEach((e) => {
      const type = e.benefitType;
      if (!byType[type]) {
        byType[type] = {
          count: 0,
          totalMonthlyPremium: 0,
          totalEmployeeContribution: 0,
          totalEmployerContribution: 0,
        };
      }
      byType[type].count++;
      byType[type].totalMonthlyPremium += e.monthlyPremium;
      byType[type].totalEmployeeContribution += e.employeeContribution;
      byType[type].totalEmployerContribution += e.employerContribution;
    });

    const summary = {
      totalEnrollments: enrollments.length,
      activeEnrollments: enrollments.filter((e) => e.enrollmentStatus === 'ACTIVE').length,
      pendingEnrollments: enrollments.filter((e) => e.status === 'PENDING').length,
      terminatedEnrollments: enrollments.filter((e) => e.status === 'TERMINATED').length,
      totalMonthlyExpense: enrollments.reduce((sum, e) => sum + e.monthlyPremium, 0),
      totalEmployeeContribution: enrollments.reduce((sum, e) => sum + e.employeeContribution, 0),
      totalEmployerContribution: enrollments.reduce((sum, e) => sum + e.employerContribution, 0),
      byBenefitType: byType,
    };

    res.json(summary);
  } catch (error) {
    console.error('Error generating summary:', error);
    res.status(500).json({ message: 'Error generating summary', error: error.message });
  }
};

// Get available benefits for employee
exports.getAvailableBenefitsForEmployee = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { tenantId } = req;

    const employee = await Employee.findOne({ _id: employeeId, tenantId });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Find benefits employee is eligible for
    const benefits = await Benefit.find({
      tenantId,
      status: 'ACTIVE',
      $or: [
        { eligibleEmployeeCategories: { $size: 0 } },
        { eligibleEmployeeCategories: employee.category },
      ],
      excludedDesignations: { $ne: employee.designation },
    });

    // Check tenure for each benefit
    const now = new Date();
    const employmentDate = new Date(employee.dateOfJoining);
    const months = Math.floor((now - employmentDate) / (1000 * 60 * 60 * 24 * 30));

    const eligibleBenefits = benefits.filter((b) => months >= b.minTenureMonths);

    // Check already enrolled
    const enrolledBenefits = await EmployeeBenefit.find({
      tenantId,
      employee: employeeId,
      enrollmentStatus: { $in: ['ACTIVE', 'SUSPENDED'] },
    });

    const enrolledIds = new Set(enrolledBenefits.map((e) => e.benefit.toString()));

    const availableBenefits = eligibleBenefits.filter((b) => !enrolledIds.has(b._id.toString()));

    res.json({
      availableBenefits,
      totalAvailable: availableBenefits.length,
      alreadyEnrolled: enrolledBenefits.length,
    });
  } catch (error) {
    console.error('Error fetching available benefits:', error);
    res.status(500).json({ message: 'Error fetching available benefits', error: error.message });
  }
};

// Update dependent information
exports.updateDependents = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const { tenantId } = req;
    const { dependents } = req.body;

    const enrollment = await EmployeeBenefit.findOne({
      _id: enrollmentId,
      tenantId,
    });

    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }

    enrollment.dependents = dependents;
    await enrollment.save();

    res.json({
      message: 'Dependents updated successfully',
      data: enrollment,
    });
  } catch (error) {
    console.error('Error updating dependents:', error);
    res.status(500).json({ message: 'Error updating dependents', error: error.message });
  }
};
