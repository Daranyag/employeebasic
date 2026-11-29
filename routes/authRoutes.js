const express = require('express');
const router = express.Router();
const { register, login, getProfile } = require('../controllers/authController');
const authenticate = require('../middleware/authMiddleware');
const {
  registerValidationRules,
  loginValidationRules,
} = require('../validators/authValidator');

// @route   POST /api/auth/register
// @desc    Register a new user (always User role)
// @access  Public
router.post('/register', registerValidationRules, register);

// @route   POST /api/auth/login
// @desc    Authenticate User/Admin and return JWT token
// @access  Public
router.post('/login', loginValidationRules, login);

// @route   GET /api/auth/profile
// @desc    Get currently authenticated user's profile
// @access  Private
router.get('/profile', authenticate, getProfile);

module.exports = router;
