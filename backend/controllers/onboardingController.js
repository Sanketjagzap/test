const OnboardingChecklist = require('../models/OnboardingChecklist');
const Employee = require('../models/Employee');
const User = require('../models/User');

// @desc    Create onboarding checklist for employee
// @route   POST /api/onboarding
exports.createOnboarding = async (req, res) => {
  try {
    const { employeeId, checklistItems, targetCompletionDate } = req.body;
    const employee = await Employee.findById(employeeId);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const checklist = await OnboardingChecklist.create({
      employee: employeeId,
      checklistItems,
      startDate: new Date(),
      targetCompletionDate,
      createdBy: req.user._id
    });

    await checklist.populate(['employee', 'checklistItems.assignedTo', 'createdBy']);
    res.status(201).json(checklist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get onboarding checklist
// @route   GET /api/onboarding/:id
exports.getOnboarding = async (req, res) => {
  try {
    const checklist = await OnboardingChecklist.findById(req.params.id)
      .populate('employee')
      .populate('checklistItems.assignedTo')
      .populate('createdBy');
    if (!checklist) return res.status(404).json({ message: 'Onboarding checklist not found' });
    res.json(checklist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all onboarding checklists
// @route   GET /api/onboarding
exports.getAllOnboarding = async (req, res) => {
  try {
    const { status, employeeId, page = 1, limit = 10 } = req.query;
    let query = {};
    if (status) query.overallStatus = status;
    if (employeeId) query.employee = employeeId;

    const checklists = await OnboardingChecklist.find(query)
      .populate('employee', 'firstName lastName employeeCode')
      .populate('checklistItems.assignedTo', 'firstName lastName')
      .limit(limit * 1).skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await OnboardingChecklist.countDocuments(query);
    res.json({ 
      checklists, 
      totalPages: Math.ceil(count / limit), 
      currentPage: page, 
      total: count 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update checklist item
// @route   PUT /api/onboarding/:id/items/:itemIndex
exports.updateChecklistItem = async (req, res) => {
  try {
    const { itemIndex } = req.params;
    const { status, completedBy, remarks } = req.body;
    const checklist = await OnboardingChecklist.findById(req.params.id);
    
    if (!checklist) return res.status(404).json({ message: 'Onboarding checklist not found' });
    if (!checklist.checklistItems[itemIndex]) return res.status(400).json({ message: 'Item not found' });

    checklist.checklistItems[itemIndex].status = status;
    if (status === 'completed') {
      checklist.checklistItems[itemIndex].completedDate = new Date();
      checklist.checklistItems[itemIndex].completedBy = completedBy || req.user._id;
    }
    if (remarks) checklist.checklistItems[itemIndex].remarks = remarks;

    // Check if all items completed
    const allCompleted = checklist.checklistItems.every(item => 
      item.status === 'completed' || item.status === 'skipped'
    );
    if (allCompleted) {
      checklist.overallStatus = 'completed';
      checklist.completionDate = new Date();
    } else if (checklist.checklistItems.some(item => item.status === 'in-progress')) {
      checklist.overallStatus = 'in-progress';
    }

    await checklist.save();
    await checklist.populate(['employee', 'checklistItems.assignedTo', 'createdBy']);
    res.json(checklist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Complete onboarding
// @route   PUT /api/onboarding/:id/complete
exports.completeOnboarding = async (req, res) => {
  try {
    const checklist = await OnboardingChecklist.findByIdAndUpdate(
      req.params.id,
      { 
        overallStatus: 'completed',
        completionDate: new Date()
      },
      { new: true }
    ).populate(['employee', 'checklistItems.assignedTo', 'createdBy']);

    res.json(checklist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete onboarding checklist
// @route   DELETE /api/onboarding/:id
exports.deleteOnboarding = async (req, res) => {
  try {
    await OnboardingChecklist.findByIdAndDelete(req.params.id);
    res.json({ message: 'Onboarding checklist deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
