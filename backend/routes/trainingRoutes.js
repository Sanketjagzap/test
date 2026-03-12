const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const trainingController = require('../controllers/trainingController');

router.use(protect);

// Create training
router.post('/', authorize('admin', 'hr'), trainingController.createTraining);

// Get all trainings
router.get('/', trainingController.getTrainings);

// Get training by ID
router.get('/:id', trainingController.getTrainingById);

// Assign employees to training
router.post(
  '/:id/assign-employees',
  authorize('admin', 'hr'),
  trainingController.assignEmployeesToTraining
);

// Mark training completed for employee
router.put(
  '/:id/mark-completed',
  authorize('admin', 'hr'),
  trainingController.markTrainingCompleted
);

// Update training status
router.put('/:id/status', authorize('admin', 'hr'), trainingController.updateTrainingStatus);

// Get training report
router.get('/:id/report', trainingController.getTrainingReport);

module.exports = router;
