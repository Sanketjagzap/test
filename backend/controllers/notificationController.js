const Notification = require('../models/Notification');

// @desc    Get notifications for current user
// @route   GET /api/notifications
exports.getNotifications = async (req, res) => {
  try {
    const userRole = req.user.role;
    const notifications = await Notification.find({
      $or: [
        { forRole: 'all' },
        { forRole: userRole },
        { userId: req.user._id }
      ]
    })
    .sort({ createdAt: -1 })
    .limit(20);
    
    res.json(notifications);
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get unread count
// @route   GET /api/notifications/unread-count
exports.getUnreadCount = async (req, res) => {
  try {
    const userRole = req.user.role;
    const count = await Notification.countDocuments({
      isRead: false,
      $or: [
        { forRole: 'all' },
        { forRole: userRole },
        { userId: req.user._id }
      ]
    });
    
    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
exports.markAsRead = async (req, res) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ message: 'Marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
exports.markAllAsRead = async (req, res) => {
  try {
    const userRole = req.user.role;
    await Notification.updateMany(
      {
        isRead: false,
        $or: [
          { forRole: 'all' },
          { forRole: userRole },
          { userId: req.user._id }
        ]
      },
      { isRead: true }
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create notification (internal use)
exports.createNotification = async (data) => {
  try {
    return await Notification.create(data);
  } catch (error) {
    console.error('Create notification error:', error);
  }
};
