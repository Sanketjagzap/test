const AssetAllocationReturn = require('../models/AssetAllocationReturn');
const Asset = require('../models/Asset');
const Employee = require('../models/Employee');
const { createNotification } = require('./notificationController');

// @desc    Request asset return
// @route   POST /api/asset-returns/request
exports.requestAssetReturn = async (req, res) => {
  try {
    const { assetId, employeeId, returnReason } = req.body;

    const asset = await Asset.findById(assetId);
    const employee = await Employee.findById(employeeId);

    if (!asset) return res.status(404).json({ message: 'Asset not found' });
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    // Find active allocation
    const allocation = await AssetAllocationReturn.findOne({
      asset: assetId,
      employee: employeeId,
      returnStatus: 'allocated'
    });

    if (!allocation) {
      return res.status(400).json({ message: 'No active allocation found for this asset' });
    }

    allocation.returnStatus = 'return-requested';
    await allocation.save();

    // Update asset status
    asset.status = 'in-repair';
    await asset.save();

    // Create notification
    await createNotification({
      user: employeeId,
      type: 'asset_return',
      title: 'Asset Return Request',
      message: `Return request submitted for ${asset.name}`,
      actionUrl: `/assets/${assetId}`
    });

    await allocation.populate(['asset', 'employee']);
    res.json(allocation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Process asset return
// @route   PUT /api/asset-returns/:id/process
exports.processAssetReturn = async (req, res) => {
  try {
    const { returnedCondition, comments, acceptedBy } = req.body;
    const allocation = await AssetAllocationReturn.findById(req.params.id);

    if (!allocation) return res.status(404).json({ message: 'Asset allocation not found' });

    allocation.returnDate = new Date();
    allocation.returnedCondition = returnedCondition;
    allocation.returnStatus = 'returned';
    allocation.acceptedBy = acceptedBy || req.user._id;
    if (comments) allocation.comments = comments;

    // Calculate depreciation
    const asset = await Asset.findById(allocation.asset);
    if (asset) {
      const allocationPeriodMonths = Math.floor((allocation.returnDate - allocation.allocationDate) / (1000 * 60 * 60 * 24 * 30));
      const monthlyDepreciation = (asset.purchasePrice || 0) * (allocation.depreciationRate / 100) / 12;
      allocation.accumulatedDepreciation = monthlyDepreciation * allocationPeriodMonths;

      // Update asset status
      asset.status = 'available';
      await asset.save();
    }

    await allocation.save();
    await allocation.populate(['asset', 'employee', 'acceptedBy']);
    res.json(allocation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark asset as missing/lost
// @route   PUT /api/asset-returns/:id/mark-missing
exports.markAssetMissing = async (req, res) => {
  try {
    const { remarks } = req.body;
    const allocation = await AssetAllocationReturn.findById(req.params.id);

    if (!allocation) return res.status(404).json({ message: 'Asset allocation not found' });

    allocation.returnStatus = 'missing';
    allocation.returnDate = new Date();
    if (remarks) allocation.comments = remarks;

    // Update asset status
    const asset = await Asset.findById(allocation.asset);
    if (asset) {
      asset.status = 'lost';
      await asset.save();
    }

    await allocation.save();
    await allocation.populate(['asset', 'employee']);
    res.json(allocation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get asset allocation history
// @route   GET /api/asset-returns
exports.getAssetReturns = async (req, res) => {
  try {
    const { employeeId, assetId, returnStatus, page = 1, limit = 10 } = req.query;
    let query = {};

    if (employeeId) query.employee = employeeId;
    if (assetId) query.asset = assetId;
    if (returnStatus) query.returnStatus = returnStatus;

    const returns = await AssetAllocationReturn.find(query)
      .populate('asset', 'name category serialNumber')
      .populate('employee', 'firstName lastName employeeCode')
      .populate('returnedBy', 'firstName lastName')
      .populate('acceptedBy', 'firstName lastName')
      .limit(limit * 1).skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await AssetAllocationReturn.countDocuments(query);
    res.json({ 
      returns, 
      totalPages: Math.ceil(count / limit), 
      currentPage: page, 
      total: count 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get asset depreciation report
// @route   GET /api/asset-returns/depreciation/report
exports.getDepreciationReport = async (req, res) => {
  try {
    const { assetId } = req.query;
    let query = { returnStatus: 'returned' };

    if (assetId) query.asset = assetId;

    const returns = await AssetAllocationReturn.find(query)
      .populate('asset', 'name purchasePrice')
      .populate('employee', 'firstName lastName');

    const depreciationData = returns.map(r => ({
      asset: r.asset?.name,
      employee: `${r.employee?.firstName} ${r.employee?.lastName}`,
      allocationDate: r.allocationDate,
      returnDate: r.returnDate,
      monthsAllocated: Math.floor((r.returnDate - r.allocationDate) / (1000 * 60 * 60 * 24 * 30)),
      depreciationRate: r.depreciationRate,
      accumulatedDepreciation: r.accumulatedDepreciation,
      condition: r.returnedCondition
    }));

    const totalDepreciation = depreciationData.reduce((sum, d) => sum + d.accumulatedDepreciation, 0);

    res.json({
      reportDate: new Date(),
      totalAssets: depreciationData.length,
      totalDepreciation,
      details: depreciationData
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single asset return record
// @route   GET /api/asset-returns/:id
exports.getAssetReturn = async (req, res) => {
  try {
    const allocation = await AssetAllocationReturn.findById(req.params.id)
      .populate('asset')
      .populate('employee')
      .populate('returnedBy', 'firstName lastName')
      .populate('acceptedBy', 'firstName lastName');

    if (!allocation) return res.status(404).json({ message: 'Asset allocation not found' });
    res.json(allocation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
