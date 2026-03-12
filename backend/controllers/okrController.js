const OKR = require('../models/OKR');

// @desc    Create OKR
// @route   POST /api/okr
exports.createOKR = async (req, res) => {
  try {
    const data = { ...req.body };
    // Map frontend key result fields to model fields
    if (data.keyResults) {
      data.keyResults = data.keyResults.map(kr => ({
        title: kr.title || kr.result,
        targetValue: kr.target != null ? Number(kr.target) : (kr.targetValue != null ? Number(kr.targetValue) : 100),
        currentValue: kr.currentValue != null ? Number(kr.currentValue) : 0,
        unit: kr.unit || '%',
        weight: kr.weight,
        status: kr.status || 'not-started'
      }));
    }
    const okr = await OKR.create(data);
    await okr.populate(['employee', 'manager', 'alignedWith', 'review.reviewedBy']);
    res.status(201).json(okr);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all OKRs
// @route   GET /api/okr
exports.getOKRs = async (req, res) => {
  try {
    const { employeeId, managerId, status, period, page = 1, limit = 10 } = req.query;
    let query = {};
    if (employeeId) query.employee = employeeId;
    if (managerId) query.manager = managerId;
    if (status) query.overallStatus = status;
    if (period) query.period = period;

    const okrs = await OKR.find(query)
      .populate('employee', 'firstName lastName employeeCode')
      .populate('manager', 'firstName lastName employeeCode')
      .populate('alignedWith', 'objective')
      .populate('review.reviewedBy', 'firstName lastName')
      .limit(limit * 1).skip((page - 1) * limit)
      .sort({ startDate: -1 });

    const count = await OKR.countDocuments(query);
    res.json({ 
      okrs, 
      totalPages: Math.ceil(count / limit), 
      currentPage: page, 
      total: count 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single OKR
// @route   GET /api/okr/:id
exports.getOKR = async (req, res) => {
  try {
    const okr = await OKR.findById(req.params.id)
      .populate('employee')
      .populate('manager')
      .populate('alignedWith')
      .populate('review.reviewedBy');
    
    if (!okr) return res.status(404).json({ message: 'OKR not found' });
    res.json(okr);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update OKR
// @route   PUT /api/okr/:id
exports.updateOKR = async (req, res) => {
  try {
    const okr = await OKR.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate(['employee', 'manager', 'alignedWith', 'review.reviewedBy']);

    if (!okr) return res.status(404).json({ message: 'OKR not found' });
    res.json(okr);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update key result
// @route   PUT /api/okr/:id/key-results/:krIndex
exports.updateKeyResult = async (req, res) => {
  try {
    const { krIndex } = req.params;
    const { currentValue, actualValue, status } = req.body;
    const okr = await OKR.findById(req.params.id);

    if (!okr) return res.status(404).json({ message: 'OKR not found' });
    if (!okr.keyResults[krIndex]) return res.status(400).json({ message: 'Key result not found' });

    const kr = okr.keyResults[krIndex];
    const newValue = currentValue != null ? currentValue : actualValue;
    if (newValue != null) kr.currentValue = newValue;
    if (status) kr.status = status;

    // Auto-calculate status based on progress
    if (newValue != null && kr.targetValue) {
      const pct = (kr.currentValue / kr.targetValue) * 100;
      if (pct >= 100) kr.status = 'completed';
      else if (pct >= 70) kr.status = 'on-track';
      else if (pct >= 30) kr.status = 'in-progress';
    }

    // Calculate overall achievement
    const totalProgress = okr.keyResults.reduce((sum, r) => {
      return sum + ((r.currentValue || 0) / (r.targetValue || 1)) * 100;
    }, 0);
    okr.overallAchievement = totalProgress / okr.keyResults.length;

    await okr.save();
    await okr.populate(['employee', 'manager', 'alignedWith', 'review.reviewedBy']);
    res.json(okr);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Review OKR
// @route   PUT /api/okr/:id/review
exports.reviewOKR = async (req, res) => {
  try {
    const { comments, rating } = req.body;
    const okr = await OKR.findByIdAndUpdate(
      req.params.id,
      {
        'review.comments': comments,
        'review.rating': rating,
        'review.reviewedBy': req.user._id,
        'review.reviewedAt': new Date()
      },
      { new: true }
    ).populate(['employee', 'manager', 'alignedWith', 'review.reviewedBy']);

    if (!okr) return res.status(404).json({ message: 'OKR not found' });
    res.json(okr);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Activate OKR
// @route   PUT /api/okr/:id/activate
exports.activateOKR = async (req, res) => {
  try {
    const okr = await OKR.findByIdAndUpdate(
      req.params.id,
      { overallStatus: 'active' },
      { new: true }
    ).populate(['employee', 'manager', 'alignedWith', 'review.reviewedBy']);

    if (!okr) return res.status(404).json({ message: 'OKR not found' });
    res.json(okr);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete OKR
// @route   DELETE /api/okr/:id
exports.deleteOKR = async (req, res) => {
  try {
    await OKR.findByIdAndDelete(req.params.id);
    res.json({ message: 'OKR deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
