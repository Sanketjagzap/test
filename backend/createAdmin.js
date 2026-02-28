const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected');

    // Admin details — change these as needed
    const adminData = {
      name: 'Admin',
      email: 'admin@vanavya.com',
      password: 'admin@123',
      role: 'admin',
      isActive: true,
      permissions: {
        canViewEmployees: true,
        canEditEmployees: true,
        canViewPayroll: true,
        canProcessPayroll: true,
        canApproveLeave: true,
        canViewReports: true
      }
    };

    // Check if admin already exists
    const existing = await User.findOne({ email: adminData.email });
    if (existing) {
      console.log('⚠️  Admin already exists with this email:', adminData.email);
      console.log('   Role:', existing.role);
      process.exit(0);
    }

    const admin = await User.create(adminData);
    console.log('✅ Admin created successfully!');
    console.log('   Name :', admin.name);
    console.log('   Email:', admin.email);
    console.log('   Role :', admin.role);
    console.log('\n   Default password: admin@123');
    console.log('   ⚠️  Please change the password after first login!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    process.exit(1);
  }
};

createAdmin();
