const express = require('express');
const router = express.Router();
const Employee = require('../models/Employee');
const {
  createEmployee,
  getAllEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  getDashboardStats,
} = require('../controllers/employeeController');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const {
  createEmployeeValidationRules,
  updateEmployeeValidationRules,
  employeeIdParamValidationRules,
  queryValidationRules,
} = require('../validators/employeeValidator');

// Protect all employee routes with JWT authentication
router.use(authenticate);

// @route   GET /api/employees/dashboard/stats
// @desc    Get dashboard metrics and department distribution
// @access  Private (Admin & User)
router.get('/dashboard/stats', getDashboardStats);

// @route   POST /api/employees
// @desc    Create a new employee
// @access  Private / Admin only
router.post(
  '/',
  authorize('Admin'),
  createEmployeeValidationRules,
  createEmployee
);

// @route   GET /api/employees
// @desc    Get all employees with pagination, search, filter, and sort
// @access  Private (Admin & User)
router.get(
  '/',
  queryValidationRules,
  getAllEmployees
);

// @route   GET /api/employees/me/profile
// @desc    Get currently logged in user's linked employee profile
// @access  Private (User & Admin)
router.get('/me/profile', async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ email: req.user.email });
    return res.status(200).json({
      success: true,
      data: { employee },
    });
  } catch (err) {
    next(err);
  }
});

// @route   GET /api/employees/:id
// @desc    Get employee by ObjectId or employeeId (e.g. EMP-2026-0001)
// @access  Private (Admin & User)
router.get(
  '/:id',
  employeeIdParamValidationRules,
  getEmployeeById
);

// @route   PUT /api/employees/:id
// @desc    Update employee
// @access  Private / Admin only
router.put(
  '/:id',
  authorize('Admin'),
  updateEmployeeValidationRules,
  updateEmployee
);

// @route   DELETE /api/employees/:id
// @desc    Delete employee
// @access  Private / Admin only
router.delete(
  '/:id',
  authorize('Admin'),
  employeeIdParamValidationRules,
  deleteEmployee
);

module.exports = router;
