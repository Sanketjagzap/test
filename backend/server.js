const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const connectDB = require('./config/db');

// Routes
const authRoutes = require('./routes/authRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const leaveRoutes = require('./routes/leaveRoutes');
const payrollRoutes = require('./routes/payrollRoutes');
const reportsRoutes = require('./routes/reportsRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const employeeSelfRoutes = require('./routes/employeeSelfRoutes');
const managerRoutes = require('./routes/managerRoutes');
const hrRoutes = require('./routes/hrRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const assetRoutes = require('./routes/assetRoutes');
const onboardingRoutes = require('./routes/onboardingRoutes');
const offboardingRoutes = require('./routes/offboardingRoutes');
const punchExceptionRoutes = require('./routes/punchExceptionRoutes');
const leavePolicyRoutes = require('./routes/leavePolicyRoutes');
const kpiRoutes = require('./routes/kpiRoutes');
const okrRoutes = require('./routes/okrRoutes');
const complianceRoutes = require('./routes/complianceRoutes');
const bankTransferRoutes = require('./routes/bankTransferRoutes');
const selfieAttendanceRoutes = require('./routes/selfieAttendanceRoutes');
const assetReturnRoutes = require('./routes/assetReturnRoutes');
const probationRoutes = require('./routes/probationRoutes');
const salaryRevisionRoutes = require('./routes/salaryRevisionRoutes');
const shiftRoutes = require('./routes/shiftRoutes');
const holidayRoutes = require('./routes/holidayRoutes');
const trainingRoutes = require('./routes/trainingRoutes');
const advancedComplianceRoutes = require('./routes/advancedComplianceRoutes');
const bankTransferFileRoutes = require('./routes/bankTransferFileRoutes');
const form16Routes = require('./routes/form16Routes');
const benefitEnrollmentRoutes = require('./routes/benefitEnrollmentRoutes');
const expenseApprovalRoutes = require('./routes/expenseApprovalRoutes');
const leavePolicyEnforcementRoutes = require('./routes/leavePolicyEnforcementRoutes');
const attendancePolicyEnforcementRoutes = require('./routes/attendancePolicyEnforcementRoutes');
const fileUploadRoutes = require('./routes/fileUploadRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const skillRoutes = require('./routes/skillRoutes');
const promotionRoutes = require('./routes/promotionRoutes');
const successionRoutes = require('./routes/successionRoutes');
const appraisalRoutes = require('./routes/appraisalRoutes');

// Load env vars
dotenv.config({ path: path.join(__dirname, '.env') });

// Connect to database
connectDB();

const app = express();

// Middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.FRONTEND_URL 
    : ['http://localhost:3000', 'http://localhost:5173'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Request logging in development
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
  });
}

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/selfie-attendance', selfieAttendanceRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/leave-policies', leavePolicyRoutes);
app.use('/api/payroll', payrollRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/employee-self', employeeSelfRoutes);
app.use('/api/manager', managerRoutes);
app.use('/api/hr', hrRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/asset-returns', assetReturnRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/offboarding', offboardingRoutes);
app.use('/api/punch-exceptions', punchExceptionRoutes);
app.use('/api/kpi', kpiRoutes);
app.use('/api/okr', okrRoutes);
app.use('/api/compliance', complianceRoutes);
app.use('/api/bank-transfer', bankTransferRoutes);
app.use('/api/probation', probationRoutes);
app.use('/api/salary-revisions', salaryRevisionRoutes);
app.use('/api/shifts', shiftRoutes);
app.use('/api/holidays', holidayRoutes);
app.use('/api/trainings', trainingRoutes);
app.use('/api/advanced-compliance', advancedComplianceRoutes);
app.use('/api/bank-transfer-files', bankTransferFileRoutes);
app.use('/api/form16', form16Routes);
app.use('/api/benefits', benefitEnrollmentRoutes);
app.use('/api/expense-approvals', expenseApprovalRoutes);
app.use('/api/leave-policy-enforcement', leavePolicyEnforcementRoutes);
app.use('/api/attendance-policy-enforcement', attendancePolicyEnforcementRoutes);
app.use('/api/files', fileUploadRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/succession-plans', successionRoutes);
app.use('/api/appraisals', appraisalRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Vanavya HRMS API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/dist')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, '../frontend/dist/index.html'));
  });
}

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  console.error('Stack:', err.stack);
  
  if (err.name === 'ValidationError') {
    return res.status(400).json({ 
      message: 'Validation Error', 
      errors: Object.values(err.errors).map(e => e.message) 
    });
  }
  
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format' });
  }
  
  if (err.code === 11000) {
    return res.status(400).json({ message: 'Duplicate entry found' });
  }
  
  res.status(err.status || 500).json({ 
    message: err.message || 'Something went wrong!',
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Vanavya HRMS Server running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
});
