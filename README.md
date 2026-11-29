# Employee Management System (EMS)

A full-stack, enterprise-grade Employee Management System REST API & Web Application built with **Node.js, Express.js, MongoDB Atlas (Mongoose), JWT Authentication, Role-Based Access Control (RBAC), and a responsive Bootstrap 5 Frontend**.

The application is deployed as a unified service hosting both the backend REST APIs and the static frontend client with zero CORS issues in production.

---

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [Key Features](#key-features)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Folder Structure](#folder-structure)
6. [API Endpoints Reference](#api-endpoints-reference)
7. [Data Models & Schema](#data-models--schema)
8. [Security & Authentication](#security--authentication)
9. [Local Development Setup](#local-development-setup)
10. [Environment Variables](#environment-variables)
11. [Testing](#testing)
12. [Deployment Guide (Render)](#deployment-guide-render)
13. [Troubleshooting & FAQ](#troubleshooting--faq)

---

## 1. Project Overview

The **Employee Management System (EMS)** is designed to streamline human resource workflows, centralize employee record keeping, and offer secure role-based operations:
- **Admin**: Full authority to create, edit, view, delete employees, inspect metrics, and seed initial system administrators.
- **User**: Read-only access to browse, search, filter, and view detailed profiles without administrative modification privileges.
- **Unified Deployment**: Designed to run as a single production service on platforms like Render where Express serves static web pages and handles all `/api/*` requests.

---

## 2. Key Features

### 🏢 Employee Management & Directory
- **Auto-Generated Employee IDs**: Format `EMP-YYYY-XXXX` generated sequentially using year-based atomic counters.
- **Comprehensive Profiles**: Full records including personal info, contact details, designation, department, salary, date of joining, employment status (Active/Inactive), and embedded address objects.
- **Live Search & Filtering**: Multi-field query search (by name, email, employee ID, department) with debounce.
- **Sorting & Pagination**: Dynamic sorting by name, department, salary, or join date, with customizable page limits.

### 🔐 Security & Access Control
- **Stateless JWT Authentication**: Secure bearer token authentication with configurable expiration.
- **Role-Based Access Control (RBAC)**: Route middleware restricting mutations (`POST`, `PUT`, `DELETE`) strictly to `Admin` users.
- **Password Protection**: Passwords salted and hashed with `bcryptjs` (10 rounds); credentials stripped automatically from JSON responses.
- **Strict Validation**: Input sanitization and format validation powered by `express-validator`.
- **Privilege Escalation Guard**: Public user registration (`/api/auth/register`) enforces `User` role.

### 📊 Modern UI / UX
- **Dashboard Metrics**: Real-time stats showing Total, Active, Inactive employee counts, and department-wise headcounts.
- **Responsive Bootstrap 5 UI**: Clean layouts, modals for delete confirmations, toast notifications, and mobile navigation toggles.
- **Smart Client-Side Routing**: Base API URL dynamically derived from `window.location.origin`, supporting both local dev and production domains out-of-the-box.
- **Automatic Session Handling**: Auto token attachment via Fetch interceptor and redirection on expired sessions.

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript (ES6+), Bootstrap 5.3.3 |
| **Backend Runtime** | Node.js (v18+) |
| **Web Framework** | Express.js (v4.19+) |
| **Database** | MongoDB Atlas / MongoDB Local (via Mongoose v8.4+) |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| **Validation** | `express-validator` (v7.1+) |
| **Logging & Utilities**| `morgan`, `dotenv`, `cors` |
| **Dev & Testing** | `nodemon`, custom integration test runner (`test-api.js`), Postman |

---

## 4. System Architecture

```text
       +-----------------------------------------------------------+
       |                       Client Browser                      |
       |  (Bootstrap 5 UI: Dashboard, Employees, Forms, Auth Pages)|
       +-----------------------------+-----------------------------+
                                     |
                             HTTP / HTTPS
                                     |
                                     v
       +-----------------------------------------------------------+
       |                  Express.js Web Server                    |
       |                                                           |
       |  [Static Middleware]               [API Routers]          |
       |  Serve frontend/ static assets     /api/auth              |
       |  (HTML, CSS, JS)                   /api/employees         |
       |                                           |               |
       |                                    [Middleware]           |
       |                                    - authMiddleware (JWT) |
       |                                    - roleMiddleware(RBAC) |
       |                                    - express-validator    |
       |                                           |               |
       |                                    [Controllers]          |
       |                                    - authController       |
       |                                    - employeeController   |
       +-----------------------------+-----------------------------+
                                     |
                                Mongoose ODM
                                     |
                                     v
       +-----------------------------------------------------------+
       |                    MongoDB Database                       |
       |              (Collections: users, employees)              |
       +-----------------------------------------------------------+
```

---

## 5. Folder Structure

```text
Employeeeement/
├── config/
│   └── db.js                 # MongoDB connection using Mongoose
├── controllers/
│   ├── authController.js     # User registration, login, and profile
│   └── employeeController.js # Employee CRUD, metrics, pagination, and search
├── middleware/
│   ├── authMiddleware.js     # JWT Bearer token verification
│   ├── roleMiddleware.js     # Role verification (Admin vs User)
│   └── errorMiddleware.js    # 404 handler and centralized error response
├── models/
│   ├── User.js               # User schema (email, password hash, role)
│   └── Employee.js           # Employee schema (auto-ID, department, salary, status)
├── routes/
│   ├── authRoutes.js         # /api/auth routes
│   └── employeeRoutes.js     # /api/employees routes
├── validators/
│   ├── authValidator.js      # Input validation for authentication
│   └── employeeValidator.js  # Validation rules for employee payloads & queries
├── utils/
│   ├── apiResponse.js        # Standardized JSON response helper
│   └── generateToken.js      # JWT generation helper
├── scripts/
│   └── seedAdmin.js          # Admin account creation / seed script
├── frontend/
│   ├── index.html            # Login page (Root URL: /)
│   ├── dashboard.html        # Overview dashboard with real-time stats
│   ├── employees.html        # Directory with live search, filters & pagination
│   ├── add-employee.html     # Onboard new employee (Admin only)
│   ├── edit-employee.html    # Edit employee information (Admin only)
│   ├── employee-details.html # Comprehensive employee profile viewer
│   ├── css/
│   │   └── style.css         # Custom layout, card styles, and theme variables
│   └── js/
│       ├── config.js         # Dynamic API origin resolver
│       ├── api.js            # Fetch wrapper with JWT headers and error handling
│       ├── auth.js           # Session management and RBAC view logic
│       ├── dashboard.js      # Metric counters & department table renderers
│       ├── employees.js      # Filter, pagination, and modal handlers
│       └── employee-form.js  # Create and update form validation handlers
├── .env                      # Local environment configuration (git ignored)
├── .env.example              # Environment variable template
├── .gitignore                # Git ignore configuration
├── package.json              # Project scripts and dependencies
├── postman_collection.json   # Ready-to-import Postman API collection
├── test-api.js               # Automated 15-point integration test suite
└── README.md                 # Complete project documentation
```

---

## 6. API Endpoints Reference

### Health Check
- `GET /api/health` - Check API and server status (Public).

### Authentication Routes (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register new user account (defaults to `User` role) |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and receive JWT |
| `GET` | `/api/auth/profile` | Private | Retrieve authenticated user profile |

### Employee Routes (`/api/employees`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/employees/dashboard/stats` | Private | Fetch summary stats (totals, active/inactive, departments) |
| `GET` | `/api/employees` | Private | List employees with search, department filter, sort & pagination |
| `GET` | `/api/employees/:id` | Private | Get single employee by MongoDB ObjectId or `employeeId` |
| `POST` | `/api/employees` | Private (Admin) | Create a new employee |
| `PUT` | `/api/employees/:id` | Private (Admin) | Update existing employee details |
| `DELETE` | `/api/employees/:id` | Private (Admin) | Delete employee record |

#### Supported Query Parameters for `GET /api/employees`:
- `search`: Searches across `name`, `email`, `employeeId`, and `department`.
- `department`: Filter by specific department name.
- `status`: Filter by `Active` or `Inactive`.
- `sortBy`: Field to sort (`name`, `salary`, `dateOfJoining`, `createdAt`, etc.).
- `sortOrder`: `asc` or `desc` (default: `desc`).
- `page`: Page number (default: `1`).
- `limit`: Number of records per page (default: `10`).

---

## 7. Data Models & Schema

### User Schema
- `name` (String, Required)
- `email` (String, Required, Unique, Lowercase)
- `password` (String, Required, Min 6 chars, Salted hash)
- `role` (String, Enum: `['Admin', 'User']`, Default: `'User'`)
- `createdAt`, `updatedAt` (Timestamps)

### Employee Schema
- `employeeId` (String, Unique, Indexed, Format: `EMP-YYYY-XXXX`)
- `name` (String, Required, Min 2, Max 100)
- `email` (String, Required, Unique, Lowercase)
- `phone` (String, Required)
- `department` (String, Required)
- `designation` (String, Required)
- `salary` (Number, Required, Min 0)
- `dateOfJoining` (Date, Required)
- `status` (String, Enum: `['Active', 'Inactive']`, Default: `'Active'`)
- `address` (Embedded Object: `street`, `city`, `state`, `country`, `zipCode`)
- `createdAt`, `updatedAt` (Timestamps)

---

## 8. Security & Authentication

1. **Password Hashing**: Pre-save Mongoose hook using `bcryptjs` with a cost factor of 10.
2. **Safe Serialization**: Sensitive fields (`password`, `__v`) are stripped using custom `toJSON` schema transformations.
3. **Protected Routes**: Incoming requests check the `Authorization: Bearer <token>` header, verified with `jsonwebtoken`.
4. **RBAC Guard**: Restricted routes evaluate `req.user.role === 'Admin'`, returning `403 Forbidden` for unauthorized role attempts.
5. **Validation Pipeline**: Incoming payloads are validated and sanitized via `express-validator` middleware before hitting controllers.

---

## 9. Local Development Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.0.0 or higher recommended)
- [MongoDB](https://www.mongodb.com/) (Local instance or MongoDB Atlas cluster connection string)
- Git

### Installation & Run Steps

1. **Clone the repository and enter directory**:
   ```bash
   cd d:\Employeeeement
   ```

2. **Install project dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Update `.env` with your MongoDB connection string and secrets.

4. **Seed Initial Admin User**:
   ```bash
   node scripts/seedAdmin.js
   ```

5. **Start the Application**:
   - For development with live reload:
     ```bash
     npm run dev
     ```
   - For production run:
     ```bash
     npm start
     ```

6. **Access the Application**:
   Open [http://localhost:5000](http://localhost:5000) in your web browser.

   **Default Admin Credentials**:
   - **Email**: `admin@ems.com`
   - **Password**: `Admin@12345`

---

## 10. Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.afhkthm.mongodb.net/employee_management?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# Initial Admin Seeding Credentials
ADMIN_NAME=Super Admin
ADMIN_EMAIL=admin@ems.com
ADMIN_PASSWORD=Admin@12345
```

---

## 11. Testing

### Automated API Integration Tests
The repository includes a comprehensive 15-point test runner (`test-api.js`):
```bash
npm run test:api
```

### Postman Collection
Import `postman_collection.json` directly into Postman to test:
- User registration, login, and profile retrieval
- Employee creation, query with filters, pagination, and sorting
- Employee update, retrieval by ID, and deletion
- Role restriction and validation error responses

---

## 12. Deployment Guide (Render)

This project is configured as a single Web Service on [Render](https://render.com/).

### Step 1: Push Code to GitHub
```bash
git init
git add .
git commit -m "feat: complete employee management system"
git branch -M main
git remote add origin https://github.com/<your-username>/employee-management-system.git
git push -u origin main
```

### Step 2: Configure MongoDB Atlas Network Access
1. Go to **MongoDB Atlas > Network Access**.
2. Click **Add IP Address** -> select **Allow Access From Anywhere** (`0.0.0.0/0`).
3. Confirm and wait for status to become active.

### Step 3: Create Render Web Service
1. In Render Dashboard, click **New +** -> **Web Service**.
2. Connect your GitHub repository.
3. Configure settings:
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: `Free`

### Step 4: Set Environment Variables on Render
Add the following keys in Render's **Environment** tab:
- `NODE_ENV`: `production`
- `PORT`: `10000`
- `MONGODB_URI`: `<Your MongoDB Atlas Connection String>`
- `JWT_SECRET`: `<Your Production Secret Key>`
- `JWT_EXPIRES_IN`: `7d`
- `ADMIN_NAME`: `Super Admin`
- `ADMIN_EMAIL`: `admin@ems.com`
- `ADMIN_PASSWORD`: `Admin@12345`

### Step 5: Seed Admin in Render Shell
Once deployed:
1. Open the **Shell** tab in Render dashboard.
2. Run:
   ```bash
   node scripts/seedAdmin.js
   ```
3. Access your live application at `https://<your-app>.onrender.com`.

---

## 13. Troubleshooting & FAQ

- **MongoDB Connection Error**:
  Ensure MongoDB Atlas Network Access allows `0.0.0.0/0` and special characters in passwords are URI-encoded.
- **Frontend Can't Connect to Backend**:
  The frontend uses `window.location.origin + '/api'`. Check browser console (`F12`) to verify the endpoints are reachable.
- **403 Forbidden on Add / Edit / Delete**:
  Only accounts with the `Admin` role can perform write actions. Log in using an Admin account or check user role in database.
- **Page Refresh Returns 404**:
  The Express server includes wildcard fallback routing (`app.get('*', ...)`) to ensure all routes resolve to the frontend interface.

---

## 📄 License
This project is licensed under the ISC License.
