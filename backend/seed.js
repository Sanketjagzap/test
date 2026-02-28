const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Models
const User = require('./models/User');
const Department = require('./models/Department');
const Employee = require('./models/Employee');

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected');

    // Clear existing data
    await User.deleteMany({});
    await Department.deleteMany({});
    await Employee.deleteMany({});

    // Create Departments
    const departments = await Department.insertMany([
      { name: 'Engineering', code: 'ENG', description: 'Software Development' },
      { name: 'Human Resources', code: 'HR', description: 'HR Management' },
      { name: 'Sales', code: 'SALES', description: 'Sales & Business Development' },
      { name: 'Marketing', code: 'MKT', description: 'Marketing & Communications' },
      { name: 'Finance', code: 'FIN', description: 'Finance & Accounting' },
    ]);
    console.log('✅ Departments created');

    // Create Employees
    const employees = await Employee.insertMany([
      {
        employeeCode: 'EMP0001',
        firstName: 'Rahul', lastName: 'Sharma',
        email: 'rahul@vanavya.com', phone: '9876543210',
        department: departments[0]._id,
        designation: 'Senior Developer',
        joiningDate: new Date('2023-01-15'),
        status: 'active',
        basicSalary: 50000, hra: 20000, allowances: 20000
      },
      {
        employeeCode: 'EMP0002',
        firstName: 'Priya', lastName: 'Patel',
        email: 'priya@vanavya.com', phone: '9876543211',
        department: departments[1]._id,
        designation: 'HR Manager',
        joiningDate: new Date('2022-06-01'),
        status: 'active',
        basicSalary: 45000, hra: 18000, allowances: 17000
      },
      {
        employeeCode: 'EMP0003',
        firstName: 'Amit', lastName: 'Kumar',
        email: 'amit@vanavya.com', phone: '9876543212',
        department: departments[2]._id,
        designation: 'Sales Executive',
        joiningDate: new Date('2024-02-01'),
        status: 'probation',
        basicSalary: 30000, hra: 12000, allowances: 13000
      },
      {
        employeeCode: 'EMP0004',
        firstName: 'Neha', lastName: 'Singh',
        email: 'neha@vanavya.com', phone: '9876543213',
        department: departments[3]._id,
        designation: 'Marketing Lead',
        joiningDate: new Date('2023-03-20'),
        status: 'active',
        basicSalary: 55000, hra: 22000, allowances: 23000
      },
      {
        employeeCode: 'EMP0005',
        firstName: 'Vikram', lastName: 'Verma',
        email: 'vikram@vanavya.com', phone: '9876543214',
        department: departments[4]._id,
        designation: 'Accountant',
        joiningDate: new Date('2021-09-10'),
        status: 'active',
        basicSalary: 40000, hra: 16000, allowances: 14000
      }
    ]);
    console.log('✅ Employees created');

    // Create Admin User
    await User.create({
      name: 'Admin User',
      email: 'admin@vanavya.com',
      password: 'admin123',
      role: 'admin',
      permissions: {
        canViewEmployees: true, canEditEmployees: true,
        canViewPayroll: true, canProcessPayroll: true,
        canApproveLeave: true, canViewReports: true
      }
    });

    // Create HR User
    await User.create({
      name: 'Priya Patel',
      email: 'hr@vanavya.com',
      password: 'hr123',
      role: 'hr',
      employeeId: employees[1]._id,
      permissions: {
        canViewEmployees: true, canEditEmployees: true,
        canViewPayroll: true, canProcessPayroll: true,
        canApproveLeave: true, canViewReports: true
      }
    });

    // Create Employee User
    await User.create({
      name: 'Rahul Sharma',
      email: 'employee@vanavya.com',
      password: 'emp123',
      role: 'employee',
      employeeId: employees[0]._id,
      permissions: {
        canViewEmployees: false, canEditEmployees: false,
        canViewPayroll: false, canProcessPayroll: false,
        canApproveLeave: false, canViewReports: false
      }
    });
    console.log('✅ Users created');

    console.log('\n🎉 Database seeded successfully!');
    console.log('\n📝 Login Credentials:');
    console.log('   Admin: admin@vanavya.com / admin123');
    console.log('   HR: hr@vanavya.com / hr123');
    console.log('   Employee: employee@vanavya.com / emp123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
