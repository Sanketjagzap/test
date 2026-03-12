const PromotionRequest = require('../models/PromotionRequest');
const Employee = require('../models/Employee');
const SalaryRevision = require('../models/SalaryRevision');

// @desc    Create promotion request
// @route   POST /api/promotions
exports.createPromotion = async (req, res) => {
  try {
    const employee = await Employee.findById(req.body.employee);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const promotion = await PromotionRequest.create({
      ...req.body,
      tenantId: req.user.tenantId,
      requestedBy: req.user._id,
      currentDesignation: req.body.currentDesignation || employee.designation,
      currentDepartment: req.body.currentDepartment || employee.department
    });

    const populated = await PromotionRequest.findById(promotion._id)
      .populate('employee', 'firstName lastName employeeId designation department')
      .populate('currentDepartment', 'name')
      .populate('proposedDepartment', 'name')
      .populate('requestedBy', 'name');

    res.status(201).json({ success: true, promotion: populated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all promotions
// @route   GET /api/promotions
exports.getPromotions = async (req, res) => {
  try {
    const { employeeId, status, type, page = 1, limit = 20 } = req.query;
    const filter = { tenantId: req.user.tenantId };

    if (employeeId) filter.employee = employeeId;
    if (status) filter.approvalStatus = status;
    if (type) filter.type = type;

    const total = await PromotionRequest.countDocuments(filter);
    const promotions = await PromotionRequest.find(filter)
      .populate('employee', 'firstName lastName employeeId designation department')
      .populate('currentDepartment', 'name')
      .populate('proposedDepartment', 'name')
      .populate('requestedBy', 'name')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, promotions, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single promotion
// @route   GET /api/promotions/:id
exports.getPromotion = async (req, res) => {
  try {
    const promotion = await PromotionRequest.findById(req.params.id)
      .populate('employee', 'firstName lastName employeeId designation department joiningDate')
      .populate('currentDepartment', 'name')
      .populate('proposedDepartment', 'name')
      .populate('requestedBy', 'name')
      .populate('approvedBy', 'name')
      .populate('approvalChain.approver', 'name');
    if (!promotion) return res.status(404).json({ message: 'Promotion request not found' });
    res.json({ success: true, promotion });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update promotion request
// @route   PUT /api/promotions/:id
exports.updatePromotion = async (req, res) => {
  try {
    const promotion = await PromotionRequest.findById(req.params.id);
    if (!promotion) return res.status(404).json({ message: 'Promotion request not found' });
    if (promotion.approvalStatus !== 'draft' && promotion.approvalStatus !== 'pending') {
      return res.status(400).json({ message: 'Cannot update a processed promotion request' });
    }

    Object.assign(promotion, req.body);
    if (req.body.currentCTC && req.body.proposedCTC) {
      promotion.incrementPercentage = ((req.body.proposedCTC - req.body.currentCTC) / req.body.currentCTC * 100).toFixed(2);
    }
    await promotion.save();

    const populated = await PromotionRequest.findById(promotion._id)
      .populate('employee', 'firstName lastName employeeId designation department')
      .populate('currentDepartment', 'name')
      .populate('proposedDepartment', 'name');

    res.json({ success: true, promotion: populated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve promotion
// @route   PUT /api/promotions/:id/approve
exports.approvePromotion = async (req, res) => {
  try {
    const promotion = await PromotionRequest.findById(req.params.id);
    if (!promotion) return res.status(404).json({ message: 'Promotion request not found' });

    promotion.approvalStatus = 'approved';
    promotion.approvedBy = req.user._id;
    promotion.approvalDate = new Date();
    promotion.approvalChain.push({
      approver: req.user._id,
      status: 'approved',
      comments: req.body.comments || '',
      actionDate: new Date()
    });
    await promotion.save();

    res.json({ success: true, promotion, message: 'Promotion approved' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reject promotion
// @route   PUT /api/promotions/:id/reject
exports.rejectPromotion = async (req, res) => {
  try {
    const promotion = await PromotionRequest.findById(req.params.id);
    if (!promotion) return res.status(404).json({ message: 'Promotion request not found' });

    promotion.approvalStatus = 'rejected';
    promotion.rejectionReason = req.body.reason || '';
    promotion.approvalChain.push({
      approver: req.user._id,
      status: 'rejected',
      comments: req.body.reason || '',
      actionDate: new Date()
    });
    await promotion.save();

    res.json({ success: true, promotion, message: 'Promotion rejected' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Implement approved promotion
// @route   PUT /api/promotions/:id/implement
exports.implementPromotion = async (req, res) => {
  try {
    const promotion = await PromotionRequest.findById(req.params.id);
    if (!promotion) return res.status(404).json({ message: 'Promotion request not found' });
    if (promotion.approvalStatus !== 'approved') {
      return res.status(400).json({ message: 'Only approved promotions can be implemented' });
    }

    // Update employee record
    const employee = await Employee.findById(promotion.employee);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    employee.designation = promotion.proposedDesignation;
    if (promotion.proposedDepartment) employee.department = promotion.proposedDepartment;
    if (promotion.proposedGrade) employee.grade = promotion.proposedGrade;
    await employee.save();

    // Create salary revision if CTC changed
    if (promotion.proposedCTC && promotion.currentCTC && promotion.proposedCTC !== promotion.currentCTC) {
      const revision = await SalaryRevision.create({
        tenantId: promotion.tenantId,
        employee: promotion.employee,
        reason: promotion.type === 'promotion' ? 'PROMOTION' : 'MARKET_ADJUSTMENT',
        previousCTC: promotion.currentCTC,
        newCTC: promotion.proposedCTC,
        percentageIncrease: promotion.incrementPercentage,
        absoluteIncrease: promotion.proposedCTC - promotion.currentCTC,
        effectiveDate: promotion.effectiveDate,
        approvalStatus: 'APPROVED',
        approvedBy: req.user._id,
        approvalDate: new Date(),
        createdBy: req.user._id
      });
      promotion.linkedSalaryRevision = revision._id;
    }

    promotion.implemented = true;
    promotion.implementedBy = req.user._id;
    promotion.implementedAt = new Date();
    await promotion.save();

    res.json({ success: true, promotion, message: 'Promotion implemented successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete promotion
// @route   DELETE /api/promotions/:id
exports.deletePromotion = async (req, res) => {
  try {
    const promotion = await PromotionRequest.findById(req.params.id);
    if (!promotion) return res.status(404).json({ message: 'Promotion request not found' });
    if (promotion.implemented) {
      return res.status(400).json({ message: 'Cannot delete an implemented promotion' });
    }
    await PromotionRequest.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Promotion request deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
