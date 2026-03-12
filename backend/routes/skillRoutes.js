const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  addSkill, getSkills, getSkill, updateSkill, deleteSkill,
  verifySkill, getSkillGapAnalysis, getMySkills, addMySkill
} = require('../controllers/skillMatrixController');

router.use(protect);

// Employee self-service
router.get('/my-skills', getMySkills);
router.post('/my-skills', addMySkill);

// Analytics
router.get('/analytics/gap', authorize('admin', 'hr', 'manager'), getSkillGapAnalysis);

// CRUD
router.route('/')
  .get(getSkills)
  .post(authorize('admin', 'hr', 'manager'), addSkill);

router.route('/:id')
  .get(getSkill)
  .put(authorize('admin', 'hr', 'manager'), updateSkill)
  .delete(authorize('admin', 'hr'), deleteSkill);

router.put('/:id/verify', authorize('admin', 'hr', 'manager'), verifySkill);

module.exports = router;
