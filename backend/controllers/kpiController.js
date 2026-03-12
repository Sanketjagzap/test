const KPI = require('../models/KPI');
const Employee = require('../models/Employee');

// @desc    Create KPI
// @route   POST /api/kpi
exports.createKPI = async (req, res) => {
  try {
    const kpi = await KPI.create(req.body);
    await kpi.populate(['employee', 'manager', 'review.reviewedBy']);
    res.status(201).json(kpi);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all KPIs
// @route   GET /api/kpi
exports.getKPIs = async (req, res) => {
  try {
    const { employeeId, managerId, status, period, page = 1, limit = 10 } = req.query;
    let query = {};
    if (employeeId) query.employee = employeeId;
    if (managerId) query.manager = managerId;
    if (status) query.status = status;
    if (period) query.period = period;

    const kpis = await KPI.find(query)
      .populate('employee', 'firstName lastName employeeCode')
      .populate('manager', 'firstName lastName employeeCode')
      .populate('review.reviewedBy', 'firstName lastName')
      .limit(limit * 1).skip((page - 1) * limit)
      .sort({ startDate: -1 });

    const count = await KPI.countDocuments(query);
    res.json({ 
      kpis, 
      totalPages: Math.ceil(count / limit), 
      currentPage: page, 
      total: count 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single KPI
// @route   GET /api/kpi/:id
exports.getKPI = async (req, res) => {
  try {
    const kpi = await KPI.findById(req.params.id)
      .populate('employee')
      .populate('manager')
      .populate('review.reviewedBy');
    
    if (!kpi) return res.status(404).json({ message: 'KPI not found' });
    res.json(kpi);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update KPI
// @route   PUT /api/kpi/:id
exports.updateKPI = async (req, res) => {
  try {
    const kpi = await KPI.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate(['employee', 'manager', 'review.reviewedBy']);

    if (!kpi) return res.status(404).json({ message: 'KPI not found' });
    res.json(kpi);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update KPI actual value
// @route   PUT /api/kpi/:id/actual
exports.updateKPIActual = async (req, res) => {
  try {
    const { actualValue } = req.body;
    const kpi = await KPI.findById(req.params.id);
    
    if (!kpi) return res.status(404).json({ message: 'KPI not found' });

    kpi.actualValue = actualValue;
    
    // Calculate achievement percentage
    if (typeof kpi.targetValue === 'number' && typeof actualValue === 'number') {
      kpi.achievement = (actualValue / kpi.targetValue) * 100;
      
      if (kpi.achievement >= 100) {
        kpi.status = 'completed';
      } else if (kpi.achievement >= 75) {
        kpi.status = 'on-track';
      } else {
        kpi.status = 'at-risk';
      }
    }

    await kpi.save();
    await kpi.populate(['employee', 'manager', 'review.reviewedBy']);
    res.json(kpi);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Review KPI
// @route   PUT /api/kpi/:id/review
exports.reviewKPI = async (req, res) => {
  try {
    const { comments, rating } = req.body;
    const kpi = await KPI.findByIdAndUpdate(
      req.params.id,
      {
        'review.comments': comments,
        'review.rating': rating,
        'review.reviewedBy': req.user._id,
        'review.reviewedAt': new Date()
      },
      { new: true }
    ).populate(['employee', 'manager', 'review.reviewedBy']);

    if (!kpi) return res.status(404).json({ message: 'KPI not found' });
    res.json(kpi);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete KPI
// @route   DELETE /api/kpi/:id
exports.deleteKPI = async (req, res) => {
  try {
    await KPI.findByIdAndDelete(req.params.id);
    res.json({ message: 'KPI deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
