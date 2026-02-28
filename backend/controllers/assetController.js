const Asset = require('../models/Asset');
const Employee = require('../models/Employee');

// @desc    Get all assets with filters
// @route   GET /api/assets
exports.getAssets = async (req, res) => {
  try {
    const { status, category, search, page = 1, limit = 20 } = req.query;
    const query = {};

    if (status) query.status = status;
    if (category) query.category = category;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { assetCode: { $regex: search, $options: 'i' } },
        { serialNumber: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } }
      ];
    }

    const assets = await Asset.find(query)
      .populate('allocatedTo', 'firstName lastName employeeCode')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Asset.countDocuments(query);

    res.json({
      assets,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get asset stats/summary
// @route   GET /api/assets/stats
exports.getAssetStats = async (req, res) => {
  try {
    const [total, available, allocated, inRepair, disposed] = await Promise.all([
      Asset.countDocuments(),
      Asset.countDocuments({ status: 'available' }),
      Asset.countDocuments({ status: 'allocated' }),
      Asset.countDocuments({ status: 'in-repair' }),
      Asset.countDocuments({ status: 'disposed' })
    ]);

    // Category breakdown
    const categoryBreakdown = await Asset.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Warranty expiring in 30 days
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    const warrantyExpiringSoon = await Asset.countDocuments({
      warrantyExpiry: { $gte: new Date(), $lte: thirtyDaysFromNow }
    });

    // Total asset value
    const valueResult = await Asset.aggregate([
      { $group: { _id: null, totalValue: { $sum: '$purchasePrice' } } }
    ]);

    res.json({
      total,
      available,
      allocated,
      inRepair,
      disposed,
      lost: await Asset.countDocuments({ status: 'lost' }),
      categoryBreakdown,
      warrantyExpiringSoon,
      totalValue: valueResult[0]?.totalValue || 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single asset
// @route   GET /api/assets/:id
exports.getAsset = async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id)
      .populate('allocatedTo', 'firstName lastName employeeCode email phone')
      .populate('allocationHistory.employee', 'firstName lastName employeeCode');

    if (!asset) return res.status(404).json({ message: 'Asset not found' });
    res.json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create asset
// @route   POST /api/assets
exports.createAsset = async (req, res) => {
  try {
    const asset = await Asset.create(req.body);
    res.status(201).json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update asset
// @route   PUT /api/assets/:id
exports.updateAsset = async (req, res) => {
  try {
    const asset = await Asset.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    }).populate('allocatedTo', 'firstName lastName employeeCode');

    if (!asset) return res.status(404).json({ message: 'Asset not found' });
    res.json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete asset
// @route   DELETE /api/assets/:id
exports.deleteAsset = async (req, res) => {
  try {
    const asset = await Asset.findByIdAndDelete(req.params.id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });
    res.json({ message: 'Asset deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Allocate asset to employee
// @route   POST /api/assets/:id/allocate
exports.allocateAsset = async (req, res) => {
  try {
    const { employeeId, expectedReturnDate, remarks } = req.body;
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });

    if (asset.status === 'allocated') {
      return res.status(400).json({ message: 'Asset is already allocated. Return it first.' });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    asset.status = 'allocated';
    asset.allocatedTo = employeeId;
    asset.allocatedDate = new Date();
    asset.expectedReturnDate = expectedReturnDate || null;

    asset.allocationHistory.push({
      employee: employeeId,
      employeeName: `${employee.firstName} ${employee.lastName}`,
      allocatedDate: new Date(),
      remarks: remarks || ''
    });

    await asset.save();
    await asset.populate('allocatedTo', 'firstName lastName employeeCode');
    res.json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Return asset from employee
// @route   POST /api/assets/:id/return
exports.returnAsset = async (req, res) => {
  try {
    const { condition, remarks } = req.body;
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });

    if (asset.status !== 'allocated') {
      return res.status(400).json({ message: 'Asset is not currently allocated' });
    }

    // Update last allocation history entry
    const lastEntry = asset.allocationHistory[asset.allocationHistory.length - 1];
    if (lastEntry && !lastEntry.returnedDate) {
      lastEntry.returnedDate = new Date();
      lastEntry.condition = condition || 'good';
      lastEntry.remarks = remarks || lastEntry.remarks;
    }

    asset.status = 'available';
    asset.condition = condition || asset.condition;
    asset.allocatedTo = null;
    asset.allocatedDate = null;
    asset.expectedReturnDate = null;

    await asset.save();
    res.json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get assets allocated to an employee
// @route   GET /api/assets/employee/:employeeId
exports.getEmployeeAssets = async (req, res) => {
  try {
    const assets = await Asset.find({ allocatedTo: req.params.employeeId })
      .populate('allocatedTo', 'firstName lastName employeeCode');
    res.json(assets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Asset audit report
// @route   GET /api/assets/report/audit
exports.getAssetAuditReport = async (req, res) => {
  try {
    const assets = await Asset.find()
      .populate('allocatedTo', 'firstName lastName employeeCode department')
      .sort({ category: 1, assetCode: 1 });

    // Summary by category
    const categorySummary = {};
    let totalValue = 0;

    assets.forEach(asset => {
      if (!categorySummary[asset.category]) {
        categorySummary[asset.category] = { total: 0, available: 0, allocated: 0, value: 0 };
      }
      categorySummary[asset.category].total++;
      categorySummary[asset.category].value += asset.purchasePrice || 0;
      totalValue += asset.purchasePrice || 0;
      if (asset.status === 'available') categorySummary[asset.category].available++;
      if (asset.status === 'allocated') categorySummary[asset.category].allocated++;
    });

    // Warranty alerts
    const now = new Date();
    const warrantyExpired = assets.filter(a => a.warrantyExpiry && a.warrantyExpiry < now);
    const warrantyExpiringSoon = assets.filter(a => {
      if (!a.warrantyExpiry) return false;
      const diff = (a.warrantyExpiry - now) / (1000 * 60 * 60 * 24);
      return diff > 0 && diff <= 30;
    });

    res.json({
      totalAssets: assets.length,
      totalValue,
      categorySummary,
      warrantyExpired: warrantyExpired.length,
      warrantyExpiringSoon: warrantyExpiringSoon.length,
      assets
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
