const Holiday = require('../models/Holiday');
const { manualAuditLog } = require('../middleware/auditLogging');

exports.createHoliday = async (req, res) => {
  try {
    const {
      holidayName,
      date,
      holidayType,
      applicableTo,
      applicableBranches,
      applicableDepartments,
      isOptional,
      maxEmployeesCanTake,
      description,
    } = req.body;

    const holidayDate = new Date(date);
    const year = holidayDate.getFullYear();

    const holiday = new Holiday({
      tenantId: req.user.tenantId,
      holidayName,
      date: holidayDate,
      holidayType,
      applicableTo,
      applicableBranches,
      applicableDepartments,
      isOptional,
      maxEmployeesCanTake,
      description,
      year,
      createdBy: req.user._id,
    });

    await holiday.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'CREATE',
      'Holiday',
      holiday._id,
      null,
      `Created holiday ${holidayName} on ${date}`
    );

    res.status(201).json({ message: 'Holiday created', data: holiday });
  } catch (error) {
    res.status(500).json({ message: 'Error creating holiday', error: error.message });
  }
};

exports.getHolidays = async (req, res) => {
  try {
    const { year, limit = 50, skip = 0, status = 'ACTIVE' } = req.query;

    const query = { tenantId: req.user.tenantId };
    if (year) query.year = parseInt(year);
    if (status) query.status = status;

    const holidays = await Holiday.find(query)
      .sort({ date: 1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await Holiday.countDocuments(query);

    res.json({ data: holidays, total, limit: parseInt(limit), skip: parseInt(skip) });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching holidays' });
  }
};

exports.getHolidaysByYear = async (req, res) => {
  try {
    const year = parseInt(req.params.year);
    const holidays = await Holiday.find({
      tenantId: req.user.tenantId,
      year,
      status: 'ACTIVE',
    }).sort({ date: 1 });

    res.json({
      data: holidays,
      year,
      total: holidays.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching holidays' });
  }
};

exports.updateHoliday = async (req, res) => {
  try {
    const updates = req.body;
    const holiday = await Holiday.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    });

    if (!holiday) {
      return res.status(404).json({ message: 'Holiday not found' });
    }

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'Holiday',
      holiday._id,
      { updates },
      `Updated holiday`
    );

    res.json({ message: 'Holiday updated', data: holiday });
  } catch (error) {
    res.status(500).json({ message: 'Error updating holiday' });
  }
};

exports.cancelHoliday = async (req, res) => {
  try {
    const { cancellationReason } = req.body;

    const holiday = await Holiday.findByIdAndUpdate(
      req.params.id,
      {
        status: 'CANCELLED',
        cancellationReason,
      },
      { new: true }
    );

    if (!holiday) {
      return res.status(404).json({ message: 'Holiday not found' });
    }

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'Holiday',
      holiday._id,
      { cancellationReason },
      `Cancelled holiday`
    );

    res.json({ message: 'Holiday cancelled', data: holiday });
  } catch (error) {
    res.status(500).json({ message: 'Error cancelling holiday' });
  }
};

exports.deleteHoliday = async (req, res) => {
  try {
    const holiday = await Holiday.findByIdAndDelete(req.params.id);

    if (!holiday) {
      return res.status(404).json({ message: 'Holiday not found' });
    }

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'DELETE',
      'Holiday',
      req.params.id,
      null,
      `Deleted holiday`
    );

    res.json({ message: 'Holiday deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting holiday' });
  }
};

exports.getHolidaysBranch = async (req, res) => {
  try {
    const { branchId, year } = req.params;

    const query = {
      tenantId: req.user.tenantId,
      year: parseInt(year),
      status: 'ACTIVE',
      $or: [
        { applicableTo: 'ALL' },
        { applicableTo: 'SPECIFIC_BRANCHES', applicableBranches: branchId },
      ],
    };

    const holidays = await Holiday.find(query).sort({ date: 1 });

    res.json({
      data: holidays,
      branchId,
      year: parseInt(year),
      total: holidays.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching branch holidays' });
  }
};
