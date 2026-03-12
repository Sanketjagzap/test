const { AppraisalCycle, AppraisalRecord } = require('../models/AppraisalCycle');
const Employee = require('../models/Employee');
const PerformanceFeedback = require('../models/PerformanceFeedback');

// ==================== APPRAISAL CYCLES ====================

// @desc    Create appraisal cycle
// @route   POST /api/appraisals/cycles
exports.createCycle = async (req, res) => {
  try {
    const cycle = await AppraisalCycle.create({
      ...req.body,
      tenantId: req.user.tenantId,
      createdBy: req.user._id
    });
    res.status(201).json({ success: true, cycle });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all appraisal cycles
// @route   GET /api/appraisals/cycles
exports.getCycles = async (req, res) => {
  try {
    const { status, type } = req.query;
    const filter = { tenantId: req.user.tenantId };
    if (status) filter.status = status;
    if (type) filter.type = type;

    const cycles = await AppraisalCycle.find(filter)
      .populate('applicableDepartments', 'name')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, cycles });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single cycle
// @route   GET /api/appraisals/cycles/:id
exports.getCycle = async (req, res) => {
  try {
    const cycle = await AppraisalCycle.findById(req.params.id)
      .populate('applicableDepartments', 'name')
      .populate('createdBy', 'name');
    if (!cycle) return res.status(404).json({ message: 'Appraisal cycle not found' });

    // Get stats
    const totalRecords = await AppraisalRecord.countDocuments({ cycle: cycle._id });
    const completedRecords = await AppraisalRecord.countDocuments({ cycle: cycle._id, status: 'completed' });
    const selfReviewDone = await AppraisalRecord.countDocuments({ cycle: cycle._id, 'selfReview.submittedAt': { $ne: null } });
    const managerReviewDone = await AppraisalRecord.countDocuments({ cycle: cycle._id, 'managerReview.submittedAt': { $ne: null } });

    res.json({
      success: true, cycle,
      stats: { totalRecords, completedRecords, selfReviewDone, managerReviewDone }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update cycle
// @route   PUT /api/appraisals/cycles/:id
exports.updateCycle = async (req, res) => {
  try {
    const cycle = await AppraisalCycle.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!cycle) return res.status(404).json({ message: 'Appraisal cycle not found' });
    res.json({ success: true, cycle });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Activate cycle and create records for all applicable employees
// @route   PUT /api/appraisals/cycles/:id/activate
exports.activateCycle = async (req, res) => {
  try {
    const cycle = await AppraisalCycle.findById(req.params.id);
    if (!cycle) return res.status(404).json({ message: 'Appraisal cycle not found' });

    // Find applicable employees
    const employeeFilter = { tenantId: req.user.tenantId, status: 'active' };
    if (cycle.applicableDepartments && cycle.applicableDepartments.length > 0) {
      employeeFilter.department = { $in: cycle.applicableDepartments };
    }
    if (cycle.excludeEmployees && cycle.excludeEmployees.length > 0) {
      employeeFilter._id = { $nin: cycle.excludeEmployees };
    }

    const employees = await Employee.find(employeeFilter).select('_id department reportingManager');

    // Create appraisal records
    const records = employees.map(emp => ({
      tenantId: req.user.tenantId,
      cycle: cycle._id,
      employee: emp._id,
      manager: emp.reportingManager,
      department: emp.department,
      status: 'self-review'
    }));

    await AppraisalRecord.insertMany(records, { ordered: false }).catch(() => {});

    cycle.status = 'active';
    await cycle.save();

    res.json({ success: true, cycle, recordsCreated: records.length, message: `Cycle activated, ${records.length} appraisal records created` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete cycle
// @route   DELETE /api/appraisals/cycles/:id
exports.deleteCycle = async (req, res) => {
  try {
    const cycle = await AppraisalCycle.findById(req.params.id);
    if (!cycle) return res.status(404).json({ message: 'Cycle not found' });
    if (cycle.status !== 'draft' && cycle.status !== 'cancelled') {
      return res.status(400).json({ message: 'Only draft or cancelled cycles can be deleted' });
    }
    await AppraisalRecord.deleteMany({ cycle: cycle._id });
    await AppraisalCycle.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Cycle and records deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== APPRAISAL RECORDS ====================

// @desc    Get records for a cycle
// @route   GET /api/appraisals/cycles/:cycleId/records
exports.getCycleRecords = async (req, res) => {
  try {
    const { status, departmentId, page = 1, limit = 50 } = req.query;
    const filter = { cycle: req.params.cycleId };
    if (status) filter.status = status;
    if (departmentId) filter.department = departmentId;

    const total = await AppraisalRecord.countDocuments(filter);
    const records = await AppraisalRecord.find(filter)
      .populate('employee', 'firstName lastName employeeId designation')
      .populate('manager', 'firstName lastName employeeId')
      .populate('department', 'name')
      .sort({ 'employee.firstName': 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, records, total });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single record
// @route   GET /api/appraisals/records/:id
exports.getRecord = async (req, res) => {
  try {
    const record = await AppraisalRecord.findById(req.params.id)
      .populate('employee', 'firstName lastName employeeId designation department joiningDate')
      .populate('manager', 'firstName lastName employeeId')
      .populate('department', 'name')
      .populate('cycle');
    if (!record) return res.status(404).json({ message: 'Appraisal record not found' });
    res.json({ success: true, record });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Submit self-review
// @route   PUT /api/appraisals/records/:id/self-review
exports.submitSelfReview = async (req, res) => {
  try {
    const record = await AppraisalRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Appraisal record not found' });

    record.selfReview = { ...req.body, submittedAt: new Date() };
    record.status = 'manager-review';
    await record.save();

    res.json({ success: true, record, message: 'Self-review submitted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Submit manager review
// @route   PUT /api/appraisals/records/:id/manager-review
exports.submitManagerReview = async (req, res) => {
  try {
    const record = await AppraisalRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Appraisal record not found' });

    record.managerReview = { ...req.body, submittedAt: new Date() };
    record.status = 'hr-review';
    await record.save();

    res.json({ success: true, record, message: 'Manager review submitted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Submit HR review / calibration
// @route   PUT /api/appraisals/records/:id/hr-review
exports.submitHRReview = async (req, res) => {
  try {
    const record = await AppraisalRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Appraisal record not found' });

    record.hrReview = { ...req.body, submittedAt: new Date() };
    record.overallRating = req.body.calibratedRating || req.body.finalRating;

    // Set performance band
    const rating = record.overallRating;
    if (rating >= 4.5) record.performanceBand = 'outstanding';
    else if (rating >= 3.5) record.performanceBand = 'exceeds-expectations';
    else if (rating >= 2.5) record.performanceBand = 'meets-expectations';
    else if (rating >= 1.5) record.performanceBand = 'needs-improvement';
    else record.performanceBand = 'unsatisfactory';

    record.status = 'completed';
    await record.save();

    res.json({ success: true, record, message: 'HR review completed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Acknowledge appraisal (employee)
// @route   PUT /api/appraisals/records/:id/acknowledge
exports.acknowledgeAppraisal = async (req, res) => {
  try {
    const record = await AppraisalRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Appraisal record not found' });

    record.status = 'acknowledged';
    record.acknowledgedAt = new Date();
    record.acknowledgedBy = record.employee;
    await record.save();

    res.json({ success: true, record, message: 'Appraisal acknowledged' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get my appraisals (employee self-service)
// @route   GET /api/appraisals/my-appraisals
exports.getMyAppraisals = async (req, res) => {
  try {
    const employee = await Employee.findById(req.user.employeeId);
    if (!employee) return res.status(404).json({ message: 'Employee record not found' });

    const records = await AppraisalRecord.find({ employee: employee._id })
      .populate('cycle', 'name type period status')
      .populate('manager', 'firstName lastName')
      .populate('department', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, records });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get team appraisals (manager)
// @route   GET /api/appraisals/team
exports.getTeamAppraisals = async (req, res) => {
  try {
    const employee = await Employee.findById(req.user.employeeId);
    if (!employee) return res.status(404).json({ message: 'Employee record not found' });

    const { cycleId, status } = req.query;
    const filter = { manager: employee._id };
    if (cycleId) filter.cycle = cycleId;
    if (status) filter.status = status;

    const records = await AppraisalRecord.find(filter)
      .populate('employee', 'firstName lastName employeeId designation')
      .populate('cycle', 'name type period status')
      .populate('department', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, records });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==================== 360° FEEDBACK ====================

// @desc    Request 360 feedback for employee
// @route   POST /api/appraisals/360-feedback
exports.create360Feedback = async (req, res) => {
  try {
    const feedback = await PerformanceFeedback.create({
      ...req.body,
      reviewerUser: req.user._id
    });
    const populated = await PerformanceFeedback.findById(feedback._id)
      .populate('employee', 'firstName lastName employeeId designation')
      .populate('reviewer', 'firstName lastName employeeId');
    res.status(201).json({ success: true, feedback: populated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get 360 feedbacks
// @route   GET /api/appraisals/360-feedback
exports.get360Feedbacks = async (req, res) => {
  try {
    const { employeeId, reviewerId, period, status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (employeeId) filter.employee = employeeId;
    if (reviewerId) filter.reviewer = reviewerId;
    if (period) filter.period = period;
    if (status) filter.status = status;

    const total = await PerformanceFeedback.countDocuments(filter);
    const feedbacks = await PerformanceFeedback.find(filter)
      .populate('employee', 'firstName lastName employeeId designation')
      .populate('reviewer', 'firstName lastName employeeId')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, feedbacks, total });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get 360 feedback summary for an employee
// @route   GET /api/appraisals/360-feedback/summary/:employeeId
exports.get360Summary = async (req, res) => {
  try {
    const feedbacks = await PerformanceFeedback.find({
      employee: req.params.employeeId,
      status: 'submitted'
    });

    if (feedbacks.length === 0) {
      return res.json({ success: true, summary: null, message: 'No submitted feedback found' });
    }

    // Average all ratings
    const ratingKeys = ['productivity', 'quality', 'communication', 'teamwork', 'initiative', 'punctuality', 'leadership', 'technicalSkills'];
    const avgRatings = {};
    ratingKeys.forEach(key => {
      const values = feedbacks.map(f => f.ratings?.[key]).filter(v => v != null);
      avgRatings[key] = values.length > 0 ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2) : null;
    });

    const overallScores = feedbacks.map(f => f.overallRating).filter(v => v != null);
    const overallAvg = overallScores.length > 0 ? (overallScores.reduce((a, b) => a + b, 0) / overallScores.length).toFixed(2) : null;

    res.json({
      success: true,
      summary: {
        totalReviewers: feedbacks.length,
        averageRatings: avgRatings,
        overallAverage: overallAvg,
        strengths: feedbacks.map(f => f.strengths).filter(Boolean),
        improvements: feedbacks.map(f => f.areasOfImprovement).filter(Boolean)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
