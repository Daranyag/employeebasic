const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables before anything else
dotenv.config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const messageRoutes = require('./routes/messageRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Initialize database connection
connectDB();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Serve frontend static files
app.use(express.static(path.join(__dirname, 'frontend')));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Employee Management System API is running smoothly',
    timestamp: new Date().toISOString(),
  });
});

// One-time Setup/Seed Admin endpoint (handy for serverless/free platforms without shell)
app.get('/api/setup-admin', async (req, res) => {
  try {
    const User = require('./models/User');
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@ems.com').toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
    const adminName = process.env.ADMIN_NAME || 'Super Admin';

    let admin = await User.findOne({ email: adminEmail });
    if (admin) {
      return res.status(200).json({
        success: true,
        message: `Admin account (${adminEmail}) already exists. You can log in!`,
        email: adminEmail,
      });
    }

    admin = await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'Admin',
    });

    return res.status(201).json({
      success: true,
      message: 'Admin account created successfully!',
      email: admin.email,
      role: admin.role,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/messages', messageRoutes);

// Root route - serve index.html (Login)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// Fallback for API routes: trigger 404 handler
app.all('/api/*', notFound);

// Serve frontend SPA/pages fallback (redirects any other browser page to frontend index if not matching static file)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// Centralized Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`[EMS Server]: Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    console.log(`[EMS Server]: Web application available at http://localhost:${PORT}`);
    console.log(`[EMS Server]: Health check available at http://localhost:${PORT}/api/health`);
  });
}

module.exports = app;
