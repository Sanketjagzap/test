const SuccessionPlan = require('../models/SuccessionPlan');

// @desc    Create succession plan
// @route   POST /api/succession-plans
exports.createPlan = async (req, res) => {
  try {
    const plan = await SuccessionPlan.create({
      ...req.body,
      tenantId: req.user.tenantId,
      createdBy: req.user._id
    });
    const populated = await SuccessionPlan.findById(plan._id)
      .populate('department', 'name')
      .populate('currentHolder', 'firstName lastName employeeId designation')
      .populate('successors.employee', 'firstName lastName employeeId designation')
      .populate('createdBy', 'name');

    res.status(201).json({ success: true, plan: populated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all succession plans
// @route   GET /api/succession-plans
exports.getPlans = async (req, res) => {
  try {
    const { departmentId, status, riskLevel, page = 1, limit = 20 } = req.query;
    const filter = { tenantId: req.user.tenantId };

    if (departmentId) filter.department = departmentId;
    if (status) filter.status = status;
    if (riskLevel) filter.riskLevel = riskLevel;

    const total = await SuccessionPlan.countDocuments(filter);
    const plans = await SuccessionPlan.find(filter)
      .populate('department', 'name')
      .populate('currentHolder', 'firstName lastName employeeId designation')
      .populate('successors.employee', 'firstName lastName employeeId designation')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, plans, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single plan
// @route   GET /api/succession-plans/:id
exports.getPlan = async (req, res) => {
  try {
    const plan = await SuccessionPlan.findById(req.params.id)
      .populate('department', 'name')
      .populate('currentHolder', 'firstName lastName employeeId designation department')
      .populate('successors.employee', 'firstName lastName employeeId designation department')
      .populate('createdBy', 'name')
      .populate('reviewedBy', 'name');
    if (!plan) return res.status(404).json({ message: 'Succession plan not found' });
    res.json({ success: true, plan });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update succession plan
// @route   PUT /api/succession-plans/:id
exports.updatePlan = async (req, res) => {
  try {
    const plan = await SuccessionPlan.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('department', 'name')
      .populate('currentHolder', 'firstName lastName employeeId designation')
      .populate('successors.employee', 'firstName lastName employeeId designation');
    if (!plan) return res.status(404).json({ message: 'Succession plan not found' });
    res.json({ success: true, plan });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add successor to plan
// @route   POST /api/succession-plans/:id/successors
exports.addSuccessor = async (req, res) => {
  try {
    const plan = await SuccessionPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ message: 'Succession plan not found' });

    // Check if employee already in succession plan
    const exists = plan.successors.find(s => s.employee.toString() === req.body.employee);
    if (exists) return res.status(400).json({ message: 'Employee is already a successor in this plan' });

    plan.successors.push(req.body);
    await plan.save();

    const populated = await SuccessionPlan.findById(plan._id)
      .populate('department', 'name')
      .populate('currentHolder', 'firstName lastName employeeId designation')
      .populate('successors.employee', 'firstName lastName employeeId designation');

    res.json({ success: true, plan: populated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update successor assessment
// @route   PUT /api/succession-plans/:id/successors/:successorId
exports.updateSuccessor = async (req, res) => {
  try {
    const plan = await SuccessionPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ message: 'Succession plan not found' });

    const successor = plan.successors.id(req.params.successorId);
    if (!successor) return res.status(404).json({ message: 'Successor not found' });

    Object.assign(successor, req.body);
    await plan.save();

    const populated = await SuccessionPlan.findById(plan._id)
      .populate('department', 'name')
      .populate('successors.employee', 'firstName lastName employeeId designation');

    res.json({ success: true, plan: populated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Remove successor from plan
// @route   DELETE /api/succession-plans/:id/successors/:successorId
exports.removeSuccessor = async (req, res) => {
  try {
    const plan = await SuccessionPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ message: 'Succession plan not found' });

    plan.successors = plan.successors.filter(s => s._id.toString() !== req.params.successorId);
    await plan.save();

    res.json({ success: true, plan, message: 'Successor removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete succession plan
// @route   DELETE /api/succession-plans/:id
exports.deletePlan = async (req, res) => {
  try {
    const plan = await SuccessionPlan.findByIdAndDelete(req.params.id);
    if (!plan) return res.status(404).json({ message: 'Succession plan not found' });
    res.json({ success: true, message: 'Succession plan deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get succession analytics
// @route   GET /api/succession-plans/analytics/summary
exports.getAnalytics = async (req, res) => {
  try {
    const filter = { tenantId: req.user.tenantId };

    const totalPlans = await SuccessionPlan.countDocuments(filter);
    const activePlans = await SuccessionPlan.countDocuments({ ...filter, status: 'active' });

    const byRisk = await SuccessionPlan.aggregate([
      { $match: filter },
      { $group: { _id: '$riskLevel', count: { $sum: 1 } } }
    ]);

    const byReadiness = await SuccessionPlan.aggregate([
      { $match: filter },
      { $unwind: '$successors' },
      { $group: { _id: '$successors.readiness', count: { $sum: 1 } } }
    ]);

    const avgSuccessorsPerPlan = await SuccessionPlan.aggregate([
      { $match: filter },
      { $project: { successorCount: { $size: '$successors' } } },
      { $group: { _id: null, avg: { $avg: '$successorCount' } } }
    ]);

    res.json({
      success: true,
      analytics: {
        totalPlans,
        activePlans,
        byRisk,
        byReadiness,
        avgSuccessorsPerPlan: avgSuccessorsPerPlan[0]?.avg || 0
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
