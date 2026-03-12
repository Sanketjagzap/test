const ProbationTracking = require('../models/ProbationTracking');
const Employee = require('../models/Employee');
const { manualAuditLog } = require('../middleware/auditLogging');

exports.createProbationTracking = async (req, res) => {
  try {
    const {
      employeeId,
      probationStartDate,
      probationDurationMonths = 3,
    } = req.body;

    // Validate employee exists
    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Calculate probation end date
    const startDate = new Date(probationStartDate);
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + probationDurationMonths);

    const probationTracking = new ProbationTracking({
      tenantId: req.user.tenantId,
      employee: employeeId,
      probationStartDate: startDate,
      probationEndDate: endDate,
      probationDurationMonths,
    });

    await probationTracking.save();

    // Audit log
    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'CREATE',
      'ProbationTracking',
      probationTracking._id,
      null,
      `Created probation tracking for employee ${employee.name}`
    );

    res.status(201).json({
      message: 'Probation tracking created successfully',
      data: probationTracking,
    });
  } catch (error) {
    console.error('Error creating probation tracking:', error);
    res.status(500).json({ message: 'Error creating probation tracking', error: error.message });
  }
};

exports.getProbationTrackings = async (req, res) => {
  try {
    const { status = 'PENDING', limit = 10, skip = 0 } = req.query;

    const query = { tenantId: req.user.tenantId };
    if (status) {
      query.confirmationStatus = status;
    }

    const probationTrackings = await ProbationTracking.find(query)
      .populate('employee', 'name employeeCode department')
      .populate('confirmedBy', 'name')
      .sort({ probationEndDate: 1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await ProbationTracking.countDocuments(query);

    res.json({
      data: probationTrackings,
      total,
      limit: parseInt(limit),
      skip: parseInt(skip),
    });
  } catch (error) {
    console.error('Error fetching probation trackings:', error);
    res.status(500).json({ message: 'Error fetching probation trackings' });
  }
};

exports.getProbationTrackingById = async (req, res) => {
  try {
    const probationTracking = await ProbationTracking.findById(req.params.id)
      .populate('employee')
      .populate('confirmedBy', 'name')
      .populate('evaluationMeetings.evaluator', 'name');

    if (!probationTracking) {
      return res.status(404).json({ message: 'Probation tracking not found' });
    }

    res.json({ data: probationTracking });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching probation tracking' });
  }
};

exports.addPerformanceRating = async (req, res) => {
  try {
    const { month, year, rating, feedback } = req.body;

    const probationTracking = await ProbationTracking.findById(req.params.id);
    if (!probationTracking) {
      return res.status(404).json({ message: 'Probation tracking not found' });
    }

    probationTracking.performanceRatings.push({
      month,
      year,
      rating,
      feedback,
      ratedBy: req.user._id,
      ratingDate: new Date(),
    });

    await probationTracking.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'ProbationTracking',
      probationTracking._id,
      { action: 'Performance rating added', rating },
      `Added performance rating for probation tracking`
    );

    res.json({
      message: 'Performance rating added',
      data: probationTracking,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error adding performance rating' });
  }
};

exports.addEvaluationMeeting = async (req, res) => {
  try {
    const { meetingDate, topics, feedback, recommendations, nextMeetingDate } = req.body;

    const probationTracking = await ProbationTracking.findById(req.params.id);
    if (!probationTracking) {
      return res.status(404).json({ message: 'Probation tracking not found' });
    }

    probationTracking.evaluationMeetings.push({
      meetingDate,
      evaluator: req.user._id,
      topics,
      feedback,
      recommendations,
      nextMeetingDate,
    });

    await probationTracking.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'ProbationTracking',
      probationTracking._id,
      { action: 'Evaluation meeting added' },
      `Added evaluation meeting for probation tracking`
    );

    res.json({
      message: 'Evaluation meeting added',
      data: probationTracking,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error adding evaluation meeting' });
  }
};

exports.confirmProbation = async (req, res) => {
  try {
    const { confirmationComments } = req.body;

    const probationTracking = await ProbationTracking.findById(req.params.id);
    if (!probationTracking) {
      return res.status(404).json({ message: 'Probation tracking not found' });
    }

    probationTracking.confirmationStatus = 'CONFIRMED';
    probationTracking.confirmationDate = new Date();
    probationTracking.confirmedBy = req.user._id;
    probationTracking.confirmationComments = confirmationComments;
    probationTracking.status = 'COMPLETED';

    // Update employee status
    await Employee.findByIdAndUpdate(probationTracking.employee, {
      employmentStatus: 'confirmed',
    });

    await probationTracking.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'APPROVE',
      'ProbationTracking',
      probationTracking._id,
      null,
      `Confirmed probation for employee`
    );

    res.json({
      message: 'Probation confirmed successfully',
      data: probationTracking,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error confirming probation' });
  }
};

exports.extendProbation = async (req, res) => {
  try {
    const { extensionReason, extensionDuration } = req.body;

    const probationTracking = await ProbationTracking.findById(req.params.id);
    if (!probationTracking) {
      return res.status(404).json({ message: 'Probation tracking not found' });
    }

    const newEndDate = new Date(probationTracking.probationEndDate);
    newEndDate.setMonth(newEndDate.getMonth() + extensionDuration);

    probationTracking.isExtended = true;
    probationTracking.extensionReason = extensionReason;
    probationTracking.extensionDuration = extensionDuration;
    probationTracking.newProbationEndDate = newEndDate;
    probationTracking.extensionApprovedBy = req.user._id;
    probationTracking.extensionApprovalDate = new Date();
    probationTracking.confirmationStatus = 'EXTENDED';

    await probationTracking.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'ProbationTracking',
      probationTracking._id,
      { extensionDuration, newEndDate },
      `Extended probation for employee`
    );

    res.json({
      message: 'Probation extended successfully',
      data: probationTracking,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error extending probation' });
  }
};

exports.terminateProbation = async (req, res) => {
  try {
    const { terminationReason } = req.body;

    const probationTracking = await ProbationTracking.findById(req.params.id);
    if (!probationTracking) {
      return res.status(404).json({ message: 'Probation tracking not found' });
    }

    probationTracking.confirmationStatus = 'TERMINATED';
    probationTracking.terminationReason = terminationReason;
    probationTracking.terminatedBy = req.user._id;
    probationTracking.terminationDate = new Date();
    probationTracking.status = 'TERMINATED';

    // Update employee status to inactive/terminated
    await Employee.findByIdAndUpdate(probationTracking.employee, {
      employmentStatus: 'terminated',
    });

    await probationTracking.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'ProbationTracking',
      probationTracking._id,
      { terminationReason },
      `Terminated probation for employee`
    );

    res.json({
      message: 'Probation terminated',
      data: probationTracking,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error terminating probation' });
  }
};

exports.getUpcomingConfirmations = async (req, res) => {
  try {
    const { daysAhead = 30 } = req.query;

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + parseInt(daysAhead));

    const upcoming = await ProbationTracking.find({
      tenantId: req.user.tenantId,
      confirmationStatus: 'PENDING',
      probationEndDate: {
        $lte: futureDate,
        $gte: new Date(),
      },
    })
      .populate('employee', 'name employeeCode department')
      .sort({ probationEndDate: 1 });

    res.json({
      data: upcoming,
      daysAhead: parseInt(daysAhead),
      count: upcoming.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching upcoming confirmations' });
  }
};
