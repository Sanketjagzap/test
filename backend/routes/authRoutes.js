const express = require('express');
const router = express.Router();
const { register, login, getProfile, getUsers, updateUser } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

router.post('/register', protect, authorize('admin'), register);
router.post('/login', login);
router.get('/profile', protect, getProfile);
router.get('/users', protect, authorize('admin', 'hr'), getUsers);
router.put('/users/:id', protect, authorize('admin'), updateUser);

module.exports = router;
