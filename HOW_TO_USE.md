# Vanavya HRMS - How to Use Guide

## 🚀 Getting Started

### Prerequisites
- **Node.js** v18+ installed
- **MongoDB** running on `localhost:27017`
- **npm** package manager

### Installation & Setup

```bash
# 1. Install backend dependencies
cd backend
npm install

# 2. Install frontend dependencies
cd ../frontend
npm install

# 3. Seed the database (first time only)
cd ../backend
node seed.js
```

### Starting the Application

```bash
# Terminal 1 - Start Backend (Port 5000)
cd backend
node server.js

# Terminal 2 - Start Frontend (Port 3000)
cd frontend
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## 🔐 Login Credentials

| Role     | Email                | Password   |
|----------|----------------------|------------|
| Admin    | admin@vanavya.com    | admin123   |
| HR       | hr@vanavya.com       | hr123      |
| Employee | employee@vanavya.com | emp123     |

> **Admin** has full access. **HR** can manage employees, payroll, reports. **Employee** has limited self-service access.

---

## 📋 Module-wise Usage

### 1. Dashboard (`/`)
- Shows real-time stats: Total Employees, Present Today, Pending Leaves, Monthly Payroll
- Weekly attendance chart (bar chart)
- Department distribution (pie chart)
- Quick action buttons to navigate to any module
- Pending leave approvals list
- Recent activity feed from notifications
- Click **Refresh Data** to update stats

### 2. Employees (`/employees`)

#### Add New Employee
1. Click **"+ Add Employee"** button
2. Fill required fields:
   - First Name, Last Name, Email, Phone
   - Department (select from dropdown), Designation
   - Joining Date, Employment Type
   - Basic Salary, HRA, Allowances
   - Password (for employee login)
3. Click **Save**
4. Employee Code (EMP0001, EMP0002...) is auto-generated

#### Edit Employee
1. Click the **pencil icon** on any employee row
2. Modify fields as needed
3. To change password: fill "New Password" field
4. Update status: Active / Probation / On Notice / Exited
5. Click **Update**

#### View Employee Details
- Click the **eye icon** to view full employee profile

#### Search & Filter
- Use the search bar to find by name, email, or employee code
- Filter by status using the dropdown

#### Delete Employee
- Click the **trash icon** (Admin only)

### 3. Attendance (`/attendance`)

#### Clock In / Clock Out
1. View today's attendance summary (Present, Absent, Late, On Leave)
2. Click **Clock In** for an employee to mark attendance
3. Click **Clock Out** when they leave
4. Late detection: Automatically marks "late" if clock-in is after 9:15 AM

#### View Attendance
- Toggle between **Today** and **Monthly** view
- Monthly view shows detailed records per employee

### 4. Leave Management (`/leave`)

#### Apply for Leave
1. Click **"+ Apply Leave"**
2. Select Employee, Leave Type (Casual/Sick/Earned/Unpaid)
3. Set From Date, To Date
4. Enter reason
5. Toggle "Half Day" if applicable
6. Click **Submit**

#### Approve / Reject Leave
1. View pending leave requests in the list
2. Click **✓** (green) to approve or **✗** (red) to reject
3. Leave balance is automatically deducted on approval

#### Leave Balance
- Each employee starts with: Casual (12), Sick (12), Earned (15) per year
- Balance auto-deducts on approval, restores on cancellation

### 5. Payroll (`/payroll`)

#### Generate Monthly Payroll
1. Select **Month** and **Year** from dropdowns
2. Click **"Generate Payroll"**
3. System auto-calculates for all active employees:
   - Gross = Basic + HRA + Allowances
   - Deductions = PF (12%) + ESI (0.75%) + Professional Tax + TDS
   - Net Salary = Gross - Deductions

#### Process Payroll
1. After generation, each payroll shows as **"Draft"**
2. Click **Process** to mark as processed
3. Status changes: Draft → Processed → Paid

#### View Payslip
- Click **eye icon** on any payroll entry to view detailed payslip
- Shows full salary breakdown with earnings and deductions

### 6. Reports (`/reports`)

7 report types available — click each tab:

| Report | What it Shows |
|--------|--------------|
| **Employees** | Full employee master list with status, salary |
| **Attendance** | Monthly attendance summary per employee (present, absent, late, OT) |
| **Leaves** | Leave requests with type, dates, status. Pie chart by leave type |
| **Payroll** | Salary details - gross, deductions, net. Filter by month |
| **Department** | Department-wise employee count and salary cost. Bar + Pie charts |
| **Attrition** | Monthly join/exit trend with attrition rate. Line chart |
| **Statutory** | PF/ESI/PT/TDS compliance data - separate tables per statutory type |

#### Using Filters
- Select **Month/Year** for time-based reports
- Select **Status** for employee reports
- Click **"Generate Report"** after changing filters

#### Export
- Click **"Export CSV"** to download report data as CSV file

### 7. Settings (`/settings`)

#### Organization Settings
- Update company name, address, GSTIN, PAN, PF/ESI numbers
- Click **Save Changes**

#### Departments
- **Add**: Enter name, code, description → Click **"+ Add"**
- **Edit**: Click pencil icon → modify → Save
- **Delete**: Click trash icon

#### Attendance Settings
- Configure working hours, late mark grace period, shift timings
- Set weekly off days

#### Leave Policy
- Set annual leave quotas (CL, SL, EL)
- Configure carry-forward and encashment rules

#### Payroll Settings
- PF percentage (employee & employer)
- ESI percentage and wage limit
- Professional Tax & TDS settings
- Payment date

#### Notifications
- Toggle which notifications to enable/disable
- Leave approval, attendance reminder, payslip, birthday, etc.

#### Holidays
- **Add Holiday**: Enter name, date, type (Public/Optional/Restricted)
- View holiday calendar
- Delete holidays

---

## 🔄 Typical Workflow (Day-to-Day)

```
1. HR logs in → Dashboard shows today's overview
2. Employees clock in → Attendance gets recorded
3. Employee applies leave → HR approves/rejects
4. Month end → HR generates payroll → Reviews → Processes
5. HR generates reports → Exports for management
6. Admin configures settings, departments, holidays as needed
```

### Complete Monthly Cycle:
```
Day 1-28:  Daily attendance tracking (clock in/out)
Day 1-28:  Leave requests → Approvals
Day 25-28: Generate payroll for current month
Day 28-30: Process payroll → Mark as paid
Day 30:    Generate reports (Attendance, Payroll, Statutory)
Day 30:    Export statutory reports (PF/ESI/PT/TDS) for compliance
```

---

## 🏗️ System Architecture

```
Frontend (React + Vite)     →  Port 3000
    ↓ API calls via /api/*
Backend (Node.js + Express) →  Port 5000
    ↓ Mongoose ODM
MongoDB                     →  Port 27017 (vanavya_hrms)
```

### Tech Stack
- **Frontend**: React 18, Tailwind CSS, Recharts, React Router, Axios
- **Backend**: Node.js, Express.js, Mongoose
- **Database**: MongoDB
- **Auth**: JWT tokens, bcrypt password hashing, Role-based access (RBAC)

### Role Permissions
| Feature | Admin | HR | Manager | Employee |
|---------|-------|----|---------|----------|
| Dashboard | ✅ | ✅ | ✅ | ✅ |
| View Employees | ✅ | ✅ | ✅ | ✅ |
| Add/Edit Employee | ✅ | ✅ | ❌ | ❌ |
| Delete Employee | ✅ | ❌ | ❌ | ❌ |
| Attendance | ✅ | ✅ | ✅ | ✅ |
| Leave Approve | ✅ | ✅ | ✅ | ❌ |
| Payroll | ✅ | ✅ | ❌ | ❌ |
| Reports | ✅ | ✅ | ✅ | ❌ |
| Settings | ✅ | ✅ | ❌ | ❌ |

---

## ❓ Troubleshooting

| Problem | Solution |
|---------|----------|
| "Cannot connect to server" | Make sure backend is running: `cd backend && node server.js` |
| "Session expired" | Login again — JWT token has expired |
| MongoDB connection error | Ensure MongoDB is running: `mongod` |
| Port 5000 in use | Kill process: `netstat -ano \| findstr :5000` then `taskkill /PID <PID> /F` |
| Port 3000 in use | Frontend will auto-use 3001 |
| No employees showing | Run seed: `cd backend && node seed.js` |
| Payroll shows empty | Generate payroll first from the Payroll page |
| Statutory report empty | Process payroll first, then check Statutory tab |
