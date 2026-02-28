const Settings = require('../models/Settings');

// @desc    Get settings
// @route   GET /api/settings
exports.getSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      // Create default settings if not exists
      settings = await Settings.create({
        organization: { name: 'Vanavya Technologies' },
        holidays: [
          { name: 'Republic Day', date: new Date('2026-01-26'), type: 'national' },
          { name: 'Holi', date: new Date('2026-03-17'), type: 'national' },
          { name: 'Good Friday', date: new Date('2026-04-03'), type: 'national' },
          { name: 'Independence Day', date: new Date('2026-08-15'), type: 'national' },
          { name: 'Gandhi Jayanti', date: new Date('2026-10-02'), type: 'national' },
          { name: 'Diwali', date: new Date('2026-10-20'), type: 'national' },
          { name: 'Christmas', date: new Date('2026-12-25'), type: 'national' }
        ]
      });
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update organization settings
// @route   PUT /api/settings/organization
exports.updateOrganization = async (req, res) => {
  try {
    const settings = await Settings.findOneAndUpdate(
      {},
      { $set: { organization: req.body } },
      { new: true, upsert: true }
    );
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update attendance settings
// @route   PUT /api/settings/attendance
exports.updateAttendance = async (req, res) => {
  try {
    const settings = await Settings.findOneAndUpdate(
      {},
      { $set: { attendance: req.body } },
      { new: true, upsert: true }
    );
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update leave settings
// @route   PUT /api/settings/leave
exports.updateLeave = async (req, res) => {
  try {
    const settings = await Settings.findOneAndUpdate(
      {},
      { $set: { leave: req.body } },
      { new: true, upsert: true }
    );
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update payroll settings
// @route   PUT /api/settings/payroll
exports.updatePayroll = async (req, res) => {
  try {
    const settings = await Settings.findOneAndUpdate(
      {},
      { $set: { payroll: req.body } },
      { new: true, upsert: true }
    );
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update notification settings
// @route   PUT /api/settings/notifications
exports.updateNotifications = async (req, res) => {
  try {
    const settings = await Settings.findOneAndUpdate(
      {},
      { $set: { notifications: req.body } },
      { new: true, upsert: true }
    );
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get holidays
// @route   GET /api/settings/holidays
exports.getHolidays = async (req, res) => {
  try {
    const { year } = req.query;
    const settings = await Settings.findOne();
    let holidays = settings?.holidays || [];
    
    if (year) {
      holidays = holidays.filter(h => new Date(h.date).getFullYear() === parseInt(year));
    }
    
    res.json(holidays);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add holiday
// @route   POST /api/settings/holidays
exports.addHoliday = async (req, res) => {
  try {
    const { name, date, type } = req.body;
    const settings = await Settings.findOneAndUpdate(
      {},
      { $push: { holidays: { name, date, type } } },
      { new: true, upsert: true }
    );
    res.json(settings.holidays);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete holiday
// @route   DELETE /api/settings/holidays/:id
exports.deleteHoliday = async (req, res) => {
  try {
    const settings = await Settings.findOneAndUpdate(
      {},
      { $pull: { holidays: { _id: req.params.id } } },
      { new: true }
    );
    res.json(settings.holidays);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
