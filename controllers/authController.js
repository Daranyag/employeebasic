const User = require('../models/User');
const Employee = require('../models/Employee');
const generateToken = require('../utils/generateToken');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * @desc    Register a new user (Restricted to 'User' role only)
 *          Automatically creates an Employee profile so it renders in Admin records
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, department, designation } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return errorResponse(res, 409, 'User with this email already exists', [
        { field: 'email', message: 'Email address is already registered' },
      ]);
    }

    // Always enforce 'User' role for public registration
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: 'User',
    });

    // Automatically create or link Employee profile so Admin immediately sees the user in records
    let employee = await Employee.findOne({ email: email.toLowerCase() });
    if (!employee) {
      employee = await Employee.create({
        name,
        email: email.toLowerCase(),
        phone: phone || '+91-0000000000',
        department: department || 'General',
        designation: designation || 'Associate',
        salary: 30000,
        status: 'Active',
        userId: user._id,
        registeredViaPublic: true,
      });
    } else {
      employee.userId = user._id;
      await employee.save();
    }

    const token = generateToken(user._id, user.role);

    return successResponse(
      res,
      201,
      'User registered successfully and employee profile created',
      {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
          employeeId: employee.employeeId,
        },
        token,
      }
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate user / admin & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Check user exists (select password explicitly as it is set to select: false)
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return errorResponse(res, 401, 'Invalid credentials');
    }

    // Role check if requested role is specified
    const requestedRole = req.body.role;
    if (requestedRole && user.role !== requestedRole) {
      return errorResponse(res, 403, `This account is a ${user.role} account. Please select ${user.role} login.`);
    }

    // Validate password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return errorResponse(res, 401, 'Invalid credentials');
    }

    // Lookup corresponding employee record if any
    const employee = await Employee.findOne({ email: user.email });

    const token = generateToken(user._id, user.role);

    return successResponse(
      res,
      200,
      'Login successful',
      {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          employeeId: employee ? employee.employeeId : null,
          createdAt: user.createdAt,
        },
        token,
      }
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/profile
 * @access  Private (Authenticated User / Admin)
 */
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return errorResponse(res, 404, 'User not found');
    }

    return successResponse(
      res,
      200,
      'Profile retrieved successfully',
      { user }
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getProfile,
};
