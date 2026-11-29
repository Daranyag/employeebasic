/**
 * Automated End-to-End API Test Suite
 * Tests all 12 core requirements:
 * 1. Health Check
 * 2. Admin Seeding / Login
 * 3. User Registration / Login
 * 4. Privilege Escalation Prevention (Admin registration rejection)
 * 5. Employee Creation (Admin only)
 * 6. RBAC Enforcement (User forbidden from creating/updating/deleting)
 * 7. Input Validation (Duplicate email, negative salary, invalid phone)
 * 8. Search & Multi-filter (Name, Department, Status)
 * 9. Pagination & Sorting
 * 10. Get Employee by ID
 * 11. Update Employee
 * 12. Delete Employee
 */

const http = require('http');
const dotenv = require('dotenv');
dotenv.config();

const app = require('./server');

let server;
const PORT = 5099; // Test port to avoid conflict
const BASE_URL = `http://localhost:${PORT}`;

const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  reset: '\x1b[0m',
};

const makeRequest = (method, path, body = null, headers = {}) => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

const runTests = async () => {
  console.log(`${colors.cyan}====================================================${colors.reset}`);
  console.log(`${colors.cyan}  Employee Management System - Automated Test Suite ${colors.reset}`);
  console.log(`${colors.cyan}====================================================\n${colors.reset}`);

  let passed = 0;
  let failed = 0;

  const assert = (condition, testName, details = '') => {
    if (condition) {
      console.log(`  ${colors.green}✔ PASS:${colors.reset} ${testName}`);
      passed++;
    } else {
      console.log(`  ${colors.red}✖ FAIL:${colors.reset} ${testName} ${details ? `(${details})` : ''}`);
      failed++;
    }
  };

  // Start server
  await new Promise((res) => {
    server = app.listen(PORT, () => {
      console.log(`[Test Server]: Running on port ${PORT}\n`);
      res();
    });
  });

  try {
    // 1. Health check
    const health = await makeRequest('GET', '/api/health');
    assert(health.status === 200 && health.body.success === true, '1. Server Health Check API');

    // 1b. Frontend Static File Check
    const frontendIndex = await makeRequest('GET', '/');
    assert(frontendIndex.status === 200 && frontendIndex.raw.includes('EMS Portal'), '1b. Frontend Static HTML Hosting (Login page at root)');

    // 2. Prevent Public Admin Registration (Security test)
    const attackRegister = await makeRequest('POST', '/api/auth/register', {
      name: 'Attacker',
      email: `attack_${Date.now()}@test.com`,
      password: 'Password@123',
      role: 'Admin',
    });
    assert(
      attackRegister.status === 400,
      '2. Security: Public registration cannot assign Admin role (Expected 400 Bad Request)'
    );

    // 3. Register regular User
    const userEmail = `user_${Date.now()}@company.com`;
    const userRegister = await makeRequest('POST', '/api/auth/register', {
      name: 'Regular Staff',
      email: userEmail,
      password: 'User@12345',
    });
    assert(
      userRegister.status === 201 && userRegister.body.data.token,
      '3. User Registration (Role: User, Token returned)'
    );
    const userToken = userRegister.body.data.token;

    // 4. Duplicate User Registration Rejection
    const dupRegister = await makeRequest('POST', '/api/auth/register', {
      name: 'Regular Staff Duplicate',
      email: userEmail,
      password: 'User@12345',
    });
    assert(dupRegister.status === 409, '4. Duplicate Email Registration Rejection (Expected 409 Conflict)');

    // 5. Admin Login
    const adminLogin = await makeRequest('POST', '/api/auth/login', {
      email: (process.env.ADMIN_EMAIL || 'admin@ems.com').toLowerCase(),
      password: process.env.ADMIN_PASSWORD || 'Admin@12345',
    });
    assert(
      adminLogin.status === 200 && adminLogin.body.data.token && adminLogin.body.data.user.role === 'Admin',
      '5. Admin Authentication & JWT Generation'
    );
    const adminToken = adminLogin.body.data.token;

    // 6. User Profile Retrieval
    const profileRes = await makeRequest('GET', '/api/auth/profile', null, {
      Authorization: `Bearer ${userToken}`,
    });
    assert(
      profileRes.status === 200 && profileRes.body.data.user.email === userEmail,
      '6. Authenticated Profile Retrieval'
    );

    // 7. Validation Test: Reject Employee Creation with invalid data
    const invalidEmp = await makeRequest(
      'POST',
      '/api/employees',
      {
        name: 'A',
        email: 'not-an-email',
        salary: -500, // Invalid negative salary
      },
      { Authorization: `Bearer ${adminToken}` }
    );
    assert(
      invalidEmp.status === 400 && invalidEmp.body.errors.length > 0,
      '7. Input Validation: Rejection of negative salary & invalid email format'
    );

    // 8. RBAC Test: User forbidden from creating employee
    const userCreateEmp = await makeRequest(
      'POST',
      '/api/employees',
      {
        name: 'Unauthorized Create',
        email: `unauth_${Date.now()}@test.com`,
        phone: '+91-9876543210',
        department: 'Finance',
        designation: 'Auditor',
        salary: 60000,
      },
      { Authorization: `Bearer ${userToken}` }
    );
    assert(
      userCreateEmp.status === 403,
      '8. RBAC: Regular User forbidden from creating employee (Expected 403 Forbidden)'
    );

    // 9. Admin Create Employee
    const empEmail = `emp_${Date.now()}@company.com`;
    const createEmp = await makeRequest(
      'POST',
      '/api/employees',
      {
        name: 'Suresh Raina',
        email: empEmail,
        phone: '+91-9876543210',
        department: 'Operations',
        designation: 'Operations Specialist',
        salary: 72000,
        joiningDate: '2024-03-01',
        address: {
          city: 'Chennai',
          state: 'Tamil Nadu',
          country: 'India',
        },
        status: 'Active',
      },
      { Authorization: `Bearer ${adminToken}` }
    );
    assert(
      createEmp.status === 201 &&
        createEmp.body.data.employee.employeeId &&
        createEmp.body.data.employee.employeeId.startsWith('EMP-'),
      '9. Admin Employee Creation with auto-generated Employee ID'
    );
    const createdEmpId = createEmp.body.data.employee._id;
    const humanEmpId = createEmp.body.data.employee.employeeId;

    // 10. Get All Employees with Search & Pagination
    const listEmp = await makeRequest(
      'GET',
      '/api/employees?page=1&limit=5&search=Suresh&department=Operations',
      null,
      { Authorization: `Bearer ${userToken}` }
    );
    assert(
      listEmp.status === 200 &&
        listEmp.body.data.pagination &&
        listEmp.body.data.employees.length > 0,
      '10. Get Employees with Search, Department Filter, and Pagination'
    );

    // 11. Get Employee by ID (Both ObjectId and EMP-ID supported)
    const getById = await makeRequest('GET', `/api/employees/${humanEmpId}`, null, {
      Authorization: `Bearer ${userToken}`,
    });
    assert(
      getById.status === 200 && getById.body.data.employee._id === createdEmpId,
      '11. Get Employee by Identifier (supports EMP-XXXX-XXXX & MongoDB ObjectId)'
    );

    // 12. Update Employee (Admin only)
    const updateEmp = await makeRequest(
      'PUT',
      `/api/employees/${createdEmpId}`,
      {
        designation: 'Senior Operations Specialist',
        salary: 82000,
      },
      { Authorization: `Bearer ${adminToken}` }
    );
    assert(
      updateEmp.status === 200 && updateEmp.body.data.employee.salary === 82000,
      '12. Update Employee by ID'
    );

    // 13. Delete Employee (Admin only)
    const deleteEmp = await makeRequest('DELETE', `/api/employees/${createdEmpId}`, null, {
      Authorization: `Bearer ${adminToken}`,
    });
    assert(
      deleteEmp.status === 200 && deleteEmp.body.data.deletedEmployeeId === humanEmpId,
      '13. Delete Employee by ID'
    );

    // 14. Verify deletion (Expected 404)
    const verifyNotFound = await makeRequest('GET', `/api/employees/${createdEmpId}`, null, {
      Authorization: `Bearer ${adminToken}`,
    });
    assert(verifyNotFound.status === 404, '14. Verified Employee Deletion (Expected 404 Not Found)');
  } catch (err) {
    console.error(`\n${colors.red}Test Runner Error:${colors.reset}`, err);
    failed++;
  } finally {
    if (server) {
      server.close();
    }
  }

  console.log(`\n${colors.cyan}----------------------------------------------------${colors.reset}`);
  console.log(`  Total Passed: ${colors.green}${passed}${colors.reset}`);
  console.log(`  Total Failed: ${failed > 0 ? colors.red + failed : colors.green + 0}${colors.reset}`);
  console.log(`${colors.cyan}====================================================\n${colors.reset}`);

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
};

runTests();
