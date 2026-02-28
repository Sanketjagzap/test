const Department = require('../models/Department');

// @desc    Get all departments
exports.getDepartments = async (req, res) => {
  try {
    const departments = await Department.find({ isActive: true }).populate('head', 'firstName lastName');
    res.json(departments);
  } catch (error) {
    console.error('Get departments error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create department
exports.createDepartment = async (req, res) => {
  try {
    const { name, code } = req.body;
    
    // Check for existing department with same name or code
    const existingDept = await Department.findOne({
      $or: [
        { name: { $regex: new RegExp(`^${name}$`, 'i') } },
        { code: { $regex: new RegExp(`^${code}$`, 'i') } }
      ]
    });
    
    if (existingDept) {
      return res.status(400).json({ 
        message: existingDept.name.toLowerCase() === name.toLowerCase() 
          ? 'Department with this name already exists' 
          : 'Department with this code already exists' 
      });
    }
    
    const department = await Department.create(req.body);
    res.status(201).json(department);
  } catch (error) {
    console.error('Create department error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Department name or code already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update department
exports.updateDepartment = async (req, res) => {
  try {
    const department = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(department);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete department
exports.deleteDepartment = async (req, res) => {
  try {
    await Department.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Department deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
