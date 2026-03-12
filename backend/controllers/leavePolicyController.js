const LeavePolicy = require('../models/LeavePolicy');

// @desc    Create leave policy
// @route   POST /api/leave-policies
exports.createLeavePolicy = async (req, res) => {
  try {
    const policy = await LeavePolicy.create(req.body);
    res.status(201).json(policy);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all leave policies
// @route   GET /api/leave-policies
exports.getLeavePolicies = async (req, res) => {
  try {
    const { leaveType, active, page = 1, limit = 10 } = req.query;
    let query = {};
    if (leaveType) query.leaveType = leaveType;
    if (active !== undefined) query.active = active === 'true';

    const policies = await LeavePolicy.find(query)
      .populate('applicableEmployees.byDepartment', 'name')
      .limit(limit * 1).skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await LeavePolicy.countDocuments(query);
    res.json({ 
      policies, 
      totalPages: Math.ceil(count / limit), 
      currentPage: page, 
      total: count 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single leave policy
// @route   GET /api/leave-policies/:id
exports.getLeavePolicy = async (req, res) => {
  try {
    const policy = await LeavePolicy.findById(req.params.id)
      .populate('applicableEmployees.byDepartment', 'name');
    
    if (!policy) return res.status(404).json({ message: 'Leave policy not found' });
    res.json(policy);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update leave policy
// @route   PUT /api/leave-policies/:id
exports.updateLeavePolicy = async (req, res) => {
  try {
    const policy = await LeavePolicy.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('applicableEmployees.byDepartment', 'name');

    if (!policy) return res.status(404).json({ message: 'Leave policy not found' });
    res.json(policy);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete leave policy
// @route   DELETE /api/leave-policies/:id
exports.deleteLeavePolicy = async (req, res) => {
  try {
    await LeavePolicy.findByIdAndDelete(req.params.id);
    res.json({ message: 'Leave policy deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add blackout dates
// @route   POST /api/leave-policies/:id/blackout-dates
exports.addBlackoutDates = async (req, res) => {
  try {
    const { blackoutDates } = req.body;
    const policy = await LeavePolicy.findByIdAndUpdate(
      req.params.id,
      { $push: { blackoutDates: { $each: blackoutDates } } },
      { new: true }
    );

    if (!policy) return res.status(404).json({ message: 'Leave policy not found' });
    res.json(policy);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Remove blackout dates
// @route   PUT /api/leave-policies/:id/remove-blackout-dates
exports.removeBlackoutDates = async (req, res) => {
  try {
    const { blackoutDate } = req.body;
    const policy = await LeavePolicy.findByIdAndUpdate(
      req.params.id,
      { $pull: { blackoutDates: blackoutDate } },
      { new: true }
    );

    if (!policy) return res.status(404).json({ message: 'Leave policy not found' });
    res.json(policy);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
