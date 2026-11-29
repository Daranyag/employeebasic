const { body, param, query, validationResult } = require('express-validator');
const mongoose = require('mongoose');
const { errorResponse } = require('../utils/apiResponse');

/**
 * Handle express-validator validation output
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return errorResponse(res, 400, 'Validation Error', formattedErrors);
  }
  next();
};

/**
 * Validation rules for creating an employee
 */
const createEmployeeValidationRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Employee name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Employee email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(/^[0-9+\-\s()]{7,20}$/)
    .withMessage('Please provide a valid phone number (7-20 digits)'),
  body('department')
    .trim()
    .notEmpty()
    .withMessage('Department is required'),
  body('designation')
    .trim()
    .notEmpty()
    .withMessage('Designation is required'),
  body('salary')
    .notEmpty()
    .withMessage('Salary is required')
    .isFloat({ min: 0 })
    .withMessage('Salary must be a positive number'),
  body('joiningDate')
    .optional()
    .isISO8601()
    .withMessage('Joining date must be a valid ISO8601 date (YYYY-MM-DD)'),
  body('status')
    .optional()
    .isIn(['Active', 'Inactive'])
    .withMessage('Status must be either Active or Inactive'),
  body('address')
    .optional()
    .isObject()
    .withMessage('Address must be an object'),
  validate,
];

/**
 * Validation rules for updating an employee
 */
const updateEmployeeValidationRules = [
  param('id')
    .custom((value) => {
      if (!mongoose.Types.ObjectId.isValid(value) && !value.startsWith('EMP-')) {
        throw new Error('Valid MongoDB ObjectId or Employee ID (e.g. EMP-2026-0001) required');
      }
      return true;
    }),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('phone')
    .optional()
    .trim()
    .matches(/^[0-9+\-\s()]{7,20}$/)
    .withMessage('Please provide a valid phone number (7-20 digits)'),
  body('salary')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Salary must be a positive number'),
  body('status')
    .optional()
    .isIn(['Active', 'Inactive'])
    .withMessage('Status must be either Active or Inactive'),
  body('joiningDate')
    .optional()
    .isISO8601()
    .withMessage('Joining date must be a valid ISO8601 date (YYYY-MM-DD)'),
  validate,
];

/**
 * Validation rules for ID param
 */
const employeeIdParamValidationRules = [
  param('id')
    .custom((value) => {
      if (!mongoose.Types.ObjectId.isValid(value) && !value.startsWith('EMP-')) {
        throw new Error('Valid MongoDB ObjectId or Employee ID is required');
      }
      return true;
    }),
  validate,
];

/**
 * Validation rules for search and query parameters
 */
const queryValidationRules = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer starting from 1'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be an integer between 1 and 100'),
  query('sortBy')
    .optional()
    .isIn(['name', 'salary', 'joiningDate', 'createdAt'])
    .withMessage('Sort field must be one of: name, salary, joiningDate, createdAt'),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),
  query('status')
    .optional()
    .isIn(['Active', 'Inactive'])
    .withMessage('Status must be Active or Inactive'),
  validate,
];

module.exports = {
  createEmployeeValidationRules,
  updateEmployeeValidationRules,
  employeeIdParamValidationRules,
  queryValidationRules,
};
