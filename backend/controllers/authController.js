const User = require('../models/User');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// @desc    Register user
// @route   POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }
    // Set permissions based on role
    let permissions = {};
    switch(role) {
      case 'admin':
        permissions = {
          canViewEmployees: true, canEditEmployees: true,
          canViewPayroll: true, canProcessPayroll: true,
          canApproveLeave: true, canViewReports: true
        };
        break;
      case 'hr':
        permissions = {
          canViewEmployees: true, canEditEmployees: true,
          canViewPayroll: true, canProcessPayroll: true,
          canApproveLeave: true, canViewReports: true
        };
        break;
      case 'manager':
        permissions = {
          canViewEmployees: true, canEditEmployees: false,
          canViewPayroll: false, canProcessPayroll: false,
          canApproveLeave: true, canViewReports: true
        };
        break;
      default:
        permissions = {
          canViewEmployees: false, canEditEmployees: false,
          canViewPayroll: false, canProcessPayroll: false,
          canApproveLeave: false, canViewReports: false
        };
    }
    const user = await User.create({ name, email, password, role, permissions });
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      permissions: user.permissions,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: user.permissions,
        employeeId: user.employeeId || null,
        token: generateToken(user._id)
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
exports.getProfile = async (req, res) => {
  const user = await User.findById(req.user._id).populate('employeeId');
  res.json(user);
};

// @desc    Get all users
// @route   GET /api/auth/users
exports.getUsers = async (req, res) => {
  const users = await User.find({}).select('-password');
  res.json(users);
};

// @desc    Update user
// @route   PUT /api/auth/users/:id
exports.updateUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (user) {
    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;
    user.role = req.body.role || user.role;
    user.isActive = req.body.isActive !== undefined ? req.body.isActive : user.isActive;
    if (req.body.permissions) {
      user.permissions = { ...user.permissions, ...req.body.permissions };
    }
    const updatedUser = await user.save();
    res.json({ _id: updatedUser._id, name: updatedUser.name, email: updatedUser.email, role: updatedUser.role });
  } else {
    res.status(404).json({ message: 'User not found' });
  }
};
