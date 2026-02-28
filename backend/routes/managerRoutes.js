const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getManagerDashboard,
  getMyTeam,
  getTeamMemberProfile,
  getTeamAttendance,
  getTeamLeaves,
  approveTeamLeave,
  rejectTeamLeave,
  getPendingLeaveCount,
  getTeamSummary
} = require('../controllers/managerController');

// All routes require authentication and manager/admin role
router.use(protect);
router.use(authorize('manager', 'admin'));

// Dashboard
router.get('/dashboard', getManagerDashboard);

// Team
router.get('/team', getMyTeam);
router.get('/team/:id', getTeamMemberProfile);

// Team Attendance
router.get('/team-attendance', getTeamAttendance);

// Team Leaves
router.get('/team-leaves', getTeamLeaves);
router.put('/team-leaves/:id/approve', approveTeamLeave);
router.put('/team-leaves/:id/reject', rejectTeamLeave);
router.get('/pending-leave-count', getPendingLeaveCount);

// Team Summary/Reports
router.get('/team-summary', getTeamSummary);

module.exports = router;
