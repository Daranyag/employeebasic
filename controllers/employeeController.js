const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * Helper to construct search and filter query
 */
const buildEmployeeQuery = (queryParams) => {
  const query = {};

  // Text search on name or email
  if (queryParams.search) {
    const searchRegex = new RegExp(queryParams.search.trim(), 'i');
    query.$or = [
      { name: searchRegex },
      { email: searchRegex },
      { employeeId: searchRegex },
      { department: searchRegex },
    ];
  }

  // Exact / Regex department filter
  if (queryParams.department) {
    query.department = new RegExp(`^${queryParams.department.trim()}$`, 'i');
  }

  // Status filter (Active / Inactive)
  if (queryParams.status) {
    query.status = queryParams.status;
  }

  return query;
};

/**
 * Helper to find by ObjectId OR auto-generated employeeId (e.g. EMP-2026-0001)
 */
const findEmployeeByIdOrEmpId = async (id) => {
  if (mongoose.Types.ObjectId.isValid(id)) {
    return await Employee.findById(id);
  }
  return await Employee.findOne({ employeeId: id.trim() });
};

/**
 * @desc    Create a new employee
 * @route   POST /api/employees
 * @access  Private / Admin
 */
const createEmployee = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      department,
      designation,
      salary,
      joiningDate,
      address,
      status,
      password, // Optional credentials provisioned by admin for user login
    } = req.body;

    // Check unique email in Employee model
    const existingEmployee = await Employee.findOne({ email: email.toLowerCase() });
    if (existingEmployee) {
      return errorResponse(res, 409, 'An employee with this email already exists', [
        { field: 'email', message: 'Employee email must be unique' },
      ]);
    }

    // If admin provided a password, create or update a corresponding login user
    let userRecord = null;
    if (password && password.trim().length >= 6) {
      userRecord = await User.findOne({ email: email.toLowerCase() });
      if (userRecord) {
        userRecord.password = password.trim();
        userRecord.name = name;
        await userRecord.save();
      } else {
        userRecord = await User.create({
          name,
          email: email.toLowerCase(),
          password: password.trim(),
          role: 'User',
        });
      }
    }

    const employee = await Employee.create({
      name,
      email: email.toLowerCase(),
      phone,
      department,
      designation,
      salary,
      joiningDate: joiningDate || Date.now(),
      address: address || {},
      status: status || 'Active',
      userId: userRecord ? userRecord._id : null,
    });

    return successResponse(res, 201, 'Employee created successfully', {
      employee,
      loginProvisioned: !!userRecord,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all employees with search, filter, pagination, and sorting
 * @route   GET /api/employees
 * @access  Private (Admin & User)
 */
const getAllEmployees = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const query = buildEmployeeQuery(req.query);

    // Sorting options: sortBy=name|salary|joiningDate|createdAt, sortOrder=asc|desc
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
    const sortOptions = { [sortBy]: sortOrder };

    const totalRecords = await Employee.countDocuments(query);
    const employees = await Employee.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(totalRecords / limit) || 1;

    return successResponse(res, 200, 'Employees retrieved successfully', {
      employees,
      pagination: {
        totalRecords,
        currentPage: page,
        totalPages,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single employee by MongoDB ObjectId or employeeId
 * @route   GET /api/employees/:id
 * @access  Private (Admin & User)
 */
const getEmployeeById = async (req, res, next) => {
  try {
    const employee = await findEmployeeByIdOrEmpId(req.params.id);

    if (!employee) {
      return errorResponse(res, 404, 'Employee not found', [
        { field: 'id', message: `No employee found with id '${req.params.id}'` },
      ]);
    }

    return successResponse(res, 200, 'Employee retrieved successfully', {
      employee,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update employee by ID
 * @route   PUT /api/employees/:id
 * @access  Private / Admin
 */
const updateEmployee = async (req, res, next) => {
  try {
    const employee = await findEmployeeByIdOrEmpId(req.params.id);

    if (!employee) {
      return errorResponse(res, 404, 'Employee not found');
    }

    // Check duplicate email if email is being updated
    if (req.body.email && req.body.email !== employee.email) {
      const emailExists = await Employee.findOne({
        email: req.body.email,
        _id: { $ne: employee._id },
      });
      if (emailExists) {
        return errorResponse(res, 409, 'An employee with this email already exists', [
          { field: 'email', message: 'Employee email must be unique' },
        ]);
      }
    }

    // Prevent overwriting internal immutable fields
    delete req.body._id;
    delete req.body.employeeId;
    delete req.body.createdAt;

    // Check if admin is updating password for the user
    if (req.body.password && req.body.password.trim().length >= 6) {
      const targetEmail = (req.body.email || employee.email).toLowerCase();
      let userRecord = await User.findOne({ email: targetEmail });
      if (userRecord) {
        userRecord.password = req.body.password.trim();
        userRecord.name = req.body.name || employee.name;
        await userRecord.save();
      } else {
        userRecord = await User.create({
          name: req.body.name || employee.name,
          email: targetEmail,
          password: req.body.password.trim(),
          role: 'User',
        });
      }
      req.body.userId = userRecord._id;
    }
    delete req.body.password;

    const updatedEmployee = await Employee.findByIdAndUpdate(
      employee._id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    return successResponse(res, 200, 'Employee updated successfully', {
      employee: updatedEmployee,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete employee by ID
 * @route   DELETE /api/employees/:id
 * @access  Private / Admin
 */
const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await findEmployeeByIdOrEmpId(req.params.id);

    if (!employee) {
      return errorResponse(res, 404, 'Employee not found');
    }

    await Employee.findByIdAndDelete(employee._id);

    return successResponse(res, 200, 'Employee deleted successfully', {
      deletedEmployeeId: employee.employeeId,
      id: employee._id,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get dashboard statistics (Total, Active, Inactive, Department breakdown)
 * @route   GET /api/employees/dashboard/stats
 * @access  Private (Admin & User)
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const totalEmployees = await Employee.countDocuments();
    const activeEmployees = await Employee.countDocuments({ status: 'Active' });
    const inactiveEmployees = await Employee.countDocuments({ status: 'Inactive' });

    // Aggregate department breakdown
    const departmentSummary = await Employee.aggregate([
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          department: '$_id',
          count: 1,
          _id: 0,
        },
      },
      { $sort: { count: -1 } },
    ]);

    return successResponse(res, 200, 'Dashboard statistics retrieved successfully', {
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      departmentSummary,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEmployee,
  getAllEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  getDashboardStats,
};
