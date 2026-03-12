const SkillMatrix = require('../models/SkillMatrix');
const Employee = require('../models/Employee');

// @desc    Add skill for employee
// @route   POST /api/skills
exports.addSkill = async (req, res) => {
  try {
    const skill = await SkillMatrix.create({
      ...req.body,
      tenantId: req.user.tenantId
    });
    const populated = await SkillMatrix.findById(skill._id)
      .populate('employee', 'firstName lastName employeeId designation department')
      .populate('verifiedBy', 'name');
    res.status(201).json({ success: true, skill: populated });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'This skill already exists for the employee' });
    }
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get skills (with filters)
// @route   GET /api/skills
exports.getSkills = async (req, res) => {
  try {
    const { employeeId, category, proficiencyLevel, status, skillName, page = 1, limit = 50 } = req.query;
    const filter = { tenantId: req.user.tenantId };

    if (employeeId) filter.employee = employeeId;
    if (category) filter.category = category;
    if (proficiencyLevel) filter.proficiencyLevel = proficiencyLevel;
    if (status) filter.status = status;
    if (skillName) filter.skillName = { $regex: skillName, $options: 'i' };

    const total = await SkillMatrix.countDocuments(filter);
    const skills = await SkillMatrix.find(filter)
      .populate('employee', 'firstName lastName employeeId designation department')
      .populate('verifiedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, skills, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single skill
// @route   GET /api/skills/:id
exports.getSkill = async (req, res) => {
  try {
    const skill = await SkillMatrix.findById(req.params.id)
      .populate('employee', 'firstName lastName employeeId designation department')
      .populate('verifiedBy', 'name');
    if (!skill) return res.status(404).json({ message: 'Skill not found' });
    res.json({ success: true, skill });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update skill
// @route   PUT /api/skills/:id
exports.updateSkill = async (req, res) => {
  try {
    const skill = await SkillMatrix.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('employee', 'firstName lastName employeeId designation department');
    if (!skill) return res.status(404).json({ message: 'Skill not found' });
    res.json({ success: true, skill });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete skill
// @route   DELETE /api/skills/:id
exports.deleteSkill = async (req, res) => {
  try {
    const skill = await SkillMatrix.findByIdAndDelete(req.params.id);
    if (!skill) return res.status(404).json({ message: 'Skill not found' });
    res.json({ success: true, message: 'Skill deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify a skill
// @route   PUT /api/skills/:id/verify
exports.verifySkill = async (req, res) => {
  try {
    const skill = await SkillMatrix.findByIdAndUpdate(
      req.params.id,
      { isVerified: true, verifiedBy: req.user._id, verifiedAt: new Date() },
      { new: true }
    ).populate('employee', 'firstName lastName employeeId designation department')
     .populate('verifiedBy', 'name');
    if (!skill) return res.status(404).json({ message: 'Skill not found' });
    res.json({ success: true, skill });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get skill gap analysis for department/org
// @route   GET /api/skills/analytics/gap
exports.getSkillGapAnalysis = async (req, res) => {
  try {
    const { departmentId } = req.query;
    const matchFilter = { tenantId: req.user.tenantId };

    // Skill distribution by category
    const byCategory = await SkillMatrix.aggregate([
      { $match: matchFilter },
      { $group: { _id: '$category', count: { $sum: 1 }, avgScore: { $avg: '$proficiencyScore' } } },
      { $sort: { count: -1 } }
    ]);

    // Proficiency distribution
    const byProficiency = await SkillMatrix.aggregate([
      { $match: matchFilter },
      { $group: { _id: '$proficiencyLevel', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    // Top skills
    const topSkills = await SkillMatrix.aggregate([
      { $match: matchFilter },
      { $group: { _id: '$skillName', count: { $sum: 1 }, avgScore: { $avg: '$proficiencyScore' } } },
      { $sort: { count: -1 } },
      { $limit: 15 }
    ]);

    // Employees with fewest skills
    const skillCoverage = await SkillMatrix.aggregate([
      { $match: matchFilter },
      { $group: { _id: '$employee', skillCount: { $sum: 1 }, avgProficiency: { $avg: '$proficiencyScore' } } },
      { $sort: { skillCount: 1 } },
      { $limit: 10 }
    ]);

    res.json({
      success: true,
      analytics: { byCategory, byProficiency, topSkills, skillCoverage }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get my skills (employee self-service)
// @route   GET /api/skills/my-skills
exports.getMySkills = async (req, res) => {
  try {
    const employee = await Employee.findById(req.user.employeeId);
    if (!employee) return res.status(404).json({ message: 'Employee record not found' });

    const skills = await SkillMatrix.find({ employee: employee._id })
      .populate('verifiedBy', 'name')
      .sort({ category: 1, skillName: 1 });

    res.json({ success: true, skills });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add my own skill (employee self-service)
// @route   POST /api/skills/my-skills
exports.addMySkill = async (req, res) => {
  try {
    const employee = await Employee.findById(req.user.employeeId);
    if (!employee) return res.status(404).json({ message: 'Employee record not found' });

    const skill = await SkillMatrix.create({
      ...req.body,
      employee: employee._id,
      tenantId: req.user.tenantId,
      isVerified: false
    });
    res.status(201).json({ success: true, skill });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'You already have this skill listed' });
    }
    res.status(500).json({ message: error.message });
  }
};
