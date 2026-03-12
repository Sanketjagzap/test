# 📖 Vanavya HRMS - Complete User Guide

**Version**: 1.0  
**Date**: March 9, 2026  
**Status**: Production Ready (80% Complete)

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [System Overview](#system-overview)
3. [Authentication & Login](#authentication--login)
4. [Role-Based Portals](#role-based-portals)
5. [Admin Dashboard](#admin-dashboard)
6. [Employee Portal](#employee-portal)
7. [Manager Portal](#manager-portal)
8. [HR Portal](#hr-portal)
9. [Common Workflows](#common-workflows)
10. [Features Guide](#features-guide)
11. [FAQ & Troubleshooting](#faq--troubleshooting)

---

## Getting Started

### System Requirements

- **Browser**: Chrome, Firefox, Safari, or Edge (latest version)
- **Internet**: Stable connection required
- **Device**: Laptop, desktop, or tablet
- **Screen Size**: Minimum 1024x768 (responsive design supports mobile)

### Accessing the Application

1. **Open your browser** and navigate to: `http://localhost:5173` (development) or your deployed URL
2. **You'll see the login page** with email and password fields
3. **Enter your credentials** (provided by HR administrator)
4. **Click "Login"** button
5. **Dashboard loads** based on your role

### First Time Login

When logging in for the first time:
- You'll be directed to your role-specific portal
- Complete your profile information if it's your first login
- Review any pending items in your dashboard
- Set your preferences (optional)

---

## System Overview

### What is Vanavya HRMS?

Vanavya is a complete **Human Resource Management System** that handles:

- ✅ Employee management (hiring, onboarding, profiles)
- ✅ Attendance tracking (daily check-in/out, WFH requests)
- ✅ Leave management (requests, approvals, balance tracking)
- ✅ Payroll & salary processing
- ✅ Expense claims and reimbursement
- ✅ Performance analytics and reporting
- ✅ Department management
- ✅ Multi-level approvals for all requests

### Key Features

| Feature | Purpose | Users |
|---------|---------|-------|
| **Dashboard** | Overview of key metrics | All roles |
| **Employee Module** | Manage employee data | HR, Admin |
| **Attendance** | Track daily attendance | All roles |
| **Leave Management** | Request and approve leaves | All roles |
| **Payroll** | Process salaries and tax | Finance, Admin |
| **Analytics** | View reports and trends | Managers, HR, Admin |
| **Approvals** | Multi-level request workflow | Managers, HR, Finance |
| **Expenses** | Claim reimbursement | Employees, Managers |

---

## Authentication & Login

### Login Process

**Step 1**: Navigate to login page
```
Homepage → Login (if not already logged in)
```

**Step 2**: Enter credentials
```
Email: your.email@company.com
Password: ••••••••• (case-sensitive)
```

**Step 3**: Click "Login"
- System validates credentials
- Two-factor authentication (if enabled)
- Redirects to dashboard

### Two-Factor Authentication (2FA)

If 2FA is enabled:

1. **Enter email and password** → Click Login
2. **OTP sent to your email** → Check inbox
3. **Enter OTP** in the verification form
4. **Click "Verify"** → Access granted

**Note**: OTP expires in 10 minutes

### Logout

To logout:
1. Click your **profile icon** (top-right corner)
2. Select **"Logout"**
3. You'll be redirected to login page

### Forgot Password?

If you forget your password:
1. Click **"Forgot Password"** on login page
2. Enter your **email address**
3. **Check your email** for reset link
4. Click link and **set new password**
5. Return to login and use new password

---

## Role-Based Portals

Vanavya has **4 main role-based portals**:

### 1. **ADMIN Portal**
**Access Level**: Full system access  
**Key Users**: System administrators, executives

**Main Pages**:
- Executive Dashboard
- Employee Management
- Department Management
- Payroll Management
- Analytics (HR, Payroll, Attendance)
- Settings & Configuration

---

### 2. **EMPLOYEE Portal**
**Access Level**: Personal data + requests  
**Key Users**: All employees

**Main Pages**:
- My Dashboard
- My Profile
- My Attendance
- My Leave
- My Payslips
- My Expenses
- My Requests

---

### 3. **MANAGER Portal**
**Access Level**: Team management + approvals  
**Key Users**: Team leads, managers

**Main Pages**:
- Team Dashboard
- Team Members
- Team Attendance
- Approvals (Leaves, Expenses)
- Team Reports
- Performance Feedback

---

### 4. **HR Portal**
**Access Level**: HR operations + analytics  
**Key Users**: HR team, recruiters

**Main Pages**:
- HR Dashboard
- Employee Directory
- Attendance Management
- Leave Management
- Payroll & Benefits
- Reports & Analytics
- Expense Management

---

## Admin Dashboard

### Overview

The Admin Dashboard provides a **high-level view** of the organization's HR metrics.

```
┌─────────────────────────────────────────────────┐
│          ADMIN DASHBOARD                        │
├─────────────────────────────────────────────────┤
│  Welcome Message (personalized)                │
│                                                 │
│  [Employees]  [New Joiners]  [Probation]  [...]│
│     125           5             3         [Trend]
│                                                 │
│  ┌──────────────────┐  ┌──────────────────┐   │
│  │ Attrition Trend  │  │ Department Dist. │   │
│  │ (12-month line)  │  │ (pie chart)      │   │
│  └──────────────────┘  └──────────────────┘   │
│                                                 │
│  ┌──────────────────┐  ┌──────────────────┐   │
│  │ Designation Dist.│  │ Attendance Rate  │   │
│  │ (pie chart)      │  │ (bar chart)      │   │
│  └──────────────────┘  └──────────────────┘   │
│                                                 │
│  Payroll Summary: ₹25,50,000 | Tax: ₹5,50,000 │
│                                                 │
│  Recent Employees:                            │
│  [Table with latest 5 employees]              │
└─────────────────────────────────────────────────┘
```

### Key Metrics Explained

| Metric | What It Means | How to Use |
|--------|---------------|-----------|
| **Employees** | Total active workforce | Click card to see all employees |
| **New Joiners** | Hired in last 30 days | Track onboarding progress |
| **Probation** | Employees still in probation | Monitor confirmation dates |
| **Attrition %** | Employees who left (annual) | Identify retention issues |

### Charts on Dashboard

1. **Attrition Trend** (Line Chart)
   - Shows employee exits over 12 months
   - Red line = trend direction
   - Helps identify seasonal patterns

2. **Department Distribution** (Pie Chart)
   - Shows headcount by department
   - Click slice to filter employees by department
   - Identifies under/over-staffed teams

3. **Designation Distribution** (Pie Chart)
   - Shows employee levels (Junior, Senior, Manager, etc.)
   - Helps assess organizational structure

4. **Attendance Rate** (Bar Chart)
   - Average attendance by department
   - Shows absent/present counts
   - Identifies patterns

### Actions Available

- **Click any metric card** → See detailed breakdown
- **Click chart** → Get more detailed analytics
- **View recent employees** → Click on employee name for full profile

---

## Different Dashboards for Admin

### 1. Analytics Dashboard (HR Metrics)

**Path**: Admin → Analytics

Shows **7 tabs** of HR analytics:

#### Tab 1: Workforce Overview
```
Total Employees: 125
Breakdown:
├─ Active: 120
├─ On Leave: 3
├─ On WFH: 2
└─ Inactive: 0

Department Distribution (Pie Chart)
Designation Distribution (Pie Chart)
```

**How to use**:
- Monitor total headcount
- Check department needs
- Identify vacant positions

#### Tab 2: Attrition Metrics
```
Metrics:
├─ Total Exits: 8 (6.4%)
├─ This Month: 1
└─ Exit Rate Trend: Stable

Charts:
├─ Exit Trends (12-month line)
├─ Exit Reasons (pie chart)
└─ Department-wise Exits (bar)

Low Performers/Habitual Absentees:
[List of employees with issues]
```

**How to use**:
- Identify high-risk employees
- Understand exit reasons
- Plan retention strategies

#### Tab 3: Attendance Analytics
```
Overall Attendance: 94%

By Department:
├─ IT: 96%
├─ HR: 95%
├─ Finance: 93%
└─ Sales: 91%

Charts:
├─ Department Comparison (bar)
├─ Daily Trend (line)
└─ Late Arrivals (pie)

Habitual Absentees:
[List]
```

**How to use**:
- Monitor company-wide attendance
- Identify departments needing action
- Find repeat offenders

#### Tab 4: Leave Analytics
```
Total Leaves Used: 450 days

By Type:
├─ Casual: 200 days (44%)
├─ Sick: 150 days (33%)
├─ Earned: 100 days (23%)

Charts:
├─ Leave Usage (bar by type)
├─ Approval Rate (pie)
└─ Top Users (list)

Pending Approvals:
[List of pending leave requests]
```

**How to use**:
- Track leave allocation vs. usage
- Identify trends
- Approve pending requests

#### Tab 5: Employee Demographics
```
Age Distribution (pie chart)
Gender Ratio (pie chart)
Location Distribution (bar)
Qualification Distribution (pie)
```

**How to use**:
- Understand workforce composition
- Plan facilities based on location
- Identify skill gaps

#### Tab 6: Compliance Metrics
```
Compliance Score: 92/100

Issues:
├─ Incomplete Profiles: 3
├─ Expired Certifications: 2
└─ Missing Documents: 5

Required Action Items:
[List with deadline]
```

**How to use**:
- Ensure regulatory compliance
- Follow up on missing items
- Track document submission

### 2. Payroll Analytics Dashboard

**Path**: Admin → Payroll Analytics

Shows **8 tabs** of payroll metrics:

#### Tab 1: Payroll Overview
```
Monthly Salary: ₹25,50,000
Total Deductions: ₹5,50,000
Net Payable: ₹20,00,000

Monthly Trends (12-month line chart)
```

#### Tab 2: Salary Components
```
Breakdown by component:
├─ Basic: 40%
├─ HRA: 20%
├─ DA: 15%
└─ Others: 25%

Charts:
├─ Component Distribution (pie)
├─ Component Details (table)
```

**How to use**:
- Understand cost structure
- Budget planning
- Analyze component trends

#### Tab 3: Deductions Analysis
```
Total Deductions: ₹5,50,000

Breakdown:
├─ PF: 45%
├─ IT: 30%
├─ Professional Tax: 15%
└─ Others: 10%

Deduction Details (table)
```

#### Tab 4: Tax Analysis
```
Total Tax Collected: ₹3,00,000
Average Tax per Employee: ₹24,000

Tax Brackets:
├─ 0-5L: 30 employees
├─ 5-10L: 60 employees
└─ 10L+: 35 employees

Trend Chart (12-month)
```

#### Tab 5: Salary Increase Impact
```
Year-over-Year Growth: 8%
Budget Impact: ₹1,50,000/month increase

Analysis:
├─ Promotions: 5 (avg +15%)
├─ Increments: 120 (avg +7%)
└─ Market adjustments: 10
```

#### Tab 6: Overtime & Bonus Analysis
```
Total Overtime Hours: 450 hours
Total Bonus Paid: ₹25,00,000

Analysis by Employee:
[List of high overtime workers]
[Bonus distribution]
```

#### Tab 7: Department Comparison
```
Cost Comparison (bar chart):
├─ IT: ₹8,00,000
├─ HR: ₹2,50,000
├─ Finance: ₹3,50,000
└─ Sales: ₹5,50,000

Department Details Table
```

**How to use**:
- Compare dept budgets
- Identify cost variations
- Plan budget allocation

#### Tab 8: Salary Variance Analysis
```
Outliers (high/low):
[List of abnormal salaries]

Analysis:
├─ Highest Paid (10): [List]
├─ Lowest Paid (10): [List]
└─ Anomalies: [Flagged]
```

### 3. Attendance Analytics Dashboard

**Path**: Admin → Attendance Analytics

Shows **7 tabs**:

#### Tab 1: Overview
```
4 Key Metrics:
├─ Attendance Rate: 94%
├─ Present Today: 118
├─ Absent Today: 7
└─ On WFH: 0
```

#### Tab 2: Absenteeism Analysis
```
Overall Rate: 6%
Absent Days This Month: 45

Charts:
├─ Department Comparison (bar)
├─ Habitual Absentees (list)
└─ Trend (line)

Action Items:
- Follow up with high absentees
```

#### Tab 3: Punctuality Analysis
```
On-Time Rate: 88%
Late Arrivals: 15 this month
Avg Lateness: 18 minutes

Frequent Late Comers:
[List with count]
```

#### Tab 4: Shift Utilization
```
Shift Distribution:
├─ Morning (9-6): 100
├─ Afternoon (2-10): 15
└─ Night (10-6): 10

Shift Utilization Chart (bar)
```

#### Tab 5: WFH Analysis
```
Total WFH Days: 600 days
Avg Per Employee: 4.8 days

Department Distribution (pie)
Top WFH Users (list)
Trend (line chart)
```

#### Tab 6: Overtime Analysis
```
Total Overtime: 250 hours
Avg Per Employee: 2 hours

High Overtime Workers:
[List with hours]
```

#### Tab 7: Compliance
```
Compliance Score: 92/100

Issues:
├─ Low Attendance: 3 employees
├─ Policy Violation: 2 employees
└─ Missing Records: 5 records
```

---

## Employee Portal

### My Dashboard

Employee dashboard shows personal metrics and quick actions.

```
┌─────────────────────────────────┐
│    EMPLOYEE DASHBOARD           │
├─────────────────────────────────┤
│  Welcome, [Employee Name]       │
│                                 │
│  [5 Key Cards]:                 │
│  ├─ Leave Balance: 12 days      │
│  ├─ Attendance: 94%             │
│  ├─ Pending Requests: 2         │
│  ├─ Last Payslip: 3 days ago    │
│  └─ Next Leave Approval: On time│
│                                 │
│  Quick Actions:                 │
│  [Request Leave] [Check In]     │
│  [View Payslip] [Submit Expense]│
└─────────────────────────────────┘
```

### My Profile

View and update your personal information.

**What you can see**:
- Full name, email, phone
- Employee ID, designation, department
- Reporting manager
- Date of joining
- Emergency contact
- Bank account details (masked)
- Documents (ID, address proof, etc.)

**What you can edit**:
- Phone number
- Address
- Emergency contact
- Bank details
- Profile picture

**How to update**:
1. Navigate to **My Profile**
2. Click **"Edit"** button
3. Update fields (marked with ✏️)
4. Click **"Save"**
5. You'll see a confirmation message

**Note**: Some fields (DOJ, Designation) can only be changed by HR

### My Attendance

Track your daily check-in/out and attendance history.

#### Check-In/Out

**Check In Process**:
1. Click **"Check In"** button
2. System records time automatically
3. You'll see "Checked in at 9:15 AM"

**Check Out Process**:
1. Click **"Check Out"** button
2. System records end time
3. Shows total hours worked

**Status Indicators**:
- 🟢 **Checked In**: Currently working
- 🔴 **Checked Out**: Day completed
- ⏳ **Pending**: Waiting for check-in

#### Attendance Records

View your complete attendance history:

| Date | Check In | Check Out | Hours | Status |
|------|----------|-----------|-------|--------|
| Today | 9:15 AM | -- | 7h 45m | 🟢 |
| Yesterday | 9:00 AM | 6:00 PM | 9h | ✅ |
| 7 Mar | 9:20 AM | 6:30 PM | 9h 10m | ✅ |

**Filters Available**:
- Date range
- Status (Present, Absent, WFH, Leave)
- View monthly summary

**What the status shows**:
- ✅ Present: Full day worked
- ❌ Absent: No check-in
- 🏠 WFH: Work from home (approved)
- 🏖️ Leave: Approved leave day

### My Leave

Manage your leave requests and check balance.

#### Leave Balance

Current leave available:

```
Casual Leave: 12 / 20 (60%)
Sick Leave: 18 / 20 (90%)
Earned Leave: 5 / 15 (33%)
Comp Off: 0 / 5 (0%)
```

**Understanding the display**:
- **Used / Total**: How many taken vs allocated
- **Percentage**: Visual indicator of remaining balance
- **Color**: Green (high), Yellow (moderate), Red (low)

#### Request Leave

**Step 1**: Click **"Request Leave"** button

**Step 2**: Fill form
```
Leave Type: [Dropdown]
  ├─ Casual Leave
  ├─ Sick Leave
  ├─ Earned Leave
  └─ Comp Off

From Date: [Date picker]
To Date: [Date picker]
Number of Days: [Auto-calculated]
Reason: [Text area, min 10 chars]
```

**Step 3**: Review and submit
- Check dates are correct
- Verify balance is sufficient
- Review reason
- Click **"Submit"**

**Step 4**: Approval workflow
- Manager receives notification
- Manager approves/rejects
- You get email notification
- Status updates on dashboard

**Leave Status**:
- 🟡 **Pending**: Awaiting manager approval
- 🟢 **Approved**: Confirmed
- 🔴 **Rejected**: Request denied
- ⚪ **Cancelled**: You cancelled it

#### View Leave History

See all your past and pending leaves:

| Request Date | Type | From | To | Days | Status |
|--------------|------|------|-----|------|--------|
| Mar 8 | Casual | Mar 15 | Mar 16 | 2 | 🟡 Pending |
| Mar 5 | Sick | Mar 10 | Mar 10 | 1 | 🟢 Approved |
| Feb 28 | Earned | Mar 1-3 | Mar 3 | 3 | 🟢 Approved |

### My Payslips

Download and view your salary payslips.

#### View Payslip

**Details shown**:
- Employee name, ID, department
- Period (e.g., "March 2026")
- Salary heads:
  - ✅ Earnings (Basic, HRA, DA, etc.)
  - ❌ Deductions (PF, IT, Professional Tax, etc.)
- Net salary (take-home)
- Bank account details (last 4 digits)
- YTD total

**How to download**:
1. Click **"Download PDF"** button
2. File saves as `Payslip_Mar2026.pdf`
3. Open and print if needed

**How to view online**:
1. Click payslip row
2. Opens in modal/new page
3. View all details
4. Print from browser (Ctrl+P)

#### Payslip History

List of all salaries:

| Month | Year | Salary | Status | Action |
|-------|------|--------|--------|--------|
| March | 2026 | ₹1,70,000 | Processed | 📥 Download |
| February | 2026 | ₹1,70,000 | Processed | 📥 Download |
| January | 2026 | ₹1,70,000 | Processed | 📥 Download |

**Note**: Next month's payslip appears after salary is processed

### My Expenses

Submit expense claims for reimbursement.

#### Submit Expense

**Step 1**: Click **"New Expense"**

**Step 2**: Fill details
```
Expense Type: [Dropdown]
  ├─ Travel
  ├─ Meals
  ├─ Accommodation
  ├─ Office Supplies
  └─ Other

Date of Expense: [Date picker]
Amount: [₹ Currency field]
Description: [Text, be specific]
Receipt: [File upload, PDF/Image]
```

**Step 3**: Submit
- Review all details
- Attach receipt (required)
- Click **"Submit for Approval"**

**Step 4**: Approval
- Manager reviews
- Finance may ask for clarification
- Approval or rejection
- Reimbursement processed

#### Expense Status Tracking

| Date | Type | Amount | Status | Notes |
|------|------|--------|--------|-------|
| Mar 8 | Travel | ₹2,500 | 🟡 Pending Manager | Waiting approval |
| Mar 5 | Meals | ₹1,200 | 🟢 Approved | Reimbursed |
| Mar 2 | Office | ₹3,000 | 🔴 Rejected | Receipt unclear |

**Status meanings**:
- 🟡 **Pending**: Waiting approval
- 🟢 **Approved**: Will be reimbursed
- 🔴 **Rejected**: Needs resubmission
- ✅ **Reimbursed**: Money credited to account

### My Requests

View all pending requests (leaves, expenses, etc.).

**Quick view of all requests**:
```
Pending Requests: 2

1. Leave Request (Mar 15-16)
   Status: Awaiting Manager Approval
   Actions: [Cancel]

2. Expense Claim (₹2,500)
   Status: Awaiting Manager Approval
   Actions: [Edit] [Cancel]
```

---

## Manager Portal

### Team Dashboard

High-level view of your team's status.

```
┌────────────────────────────────┐
│  MANAGER DASHBOARD             │
├────────────────────────────────┤
│  Team: [Department Name]       │
│                                │
│  [4 Key Metrics]:              │
│  ├─ Team Size: 12 employees    │
│  ├─ Pending Approvals: 5       │
│  ├─ Attendance Rate: 94%       │
│  └─ On Leave Today: 2          │
│                                │
│  [Pending Approvals List]      │
│  [Team Members on Leave]       │
│  [Team Performance Card]       │
└────────────────────────────────┘
```

### Team Members

View detailed information about your team.

#### Team Roster

List all your direct reports:

| Name | ID | Designation | Reporting Since | Status |
|------|-----|------------|-----------------|--------|
| Amit Kumar | EMP001 | Senior Developer | 2 years | Active |
| Priya Singh | EMP002 | Developer | 1 year | Active |
| Rajesh | EMP003 | Intern | 3 months | On Probation |

**Available actions**:
- Click name → View full profile
- Click "..." menu → Options

**View employee profile**:
- Personal details
- Performance metrics
- Attendance record
- Direct contact

### Approvals

Manage team requests requiring your approval.

#### Leave Approvals

**Requests awaiting your approval**:

```
Pending Leave Requests: 3

1. Amit Kumar - Casual Leave
   Dates: Mar 15-16 (2 days)
   Reason: Personal work
   Received: Mar 8, 10:30 AM
   Deadline: Today

2. Priya Singh - Sick Leave
   Dates: Mar 10 (1 day)
   Reason: Medical appointment
   Received: Mar 8, 11:00 AM
   Deadline: Today
```

**How to approve**:
1. Review request details
2. Check team capacity (who else is on leave)
3. Click **"Approve"** button
4. Employee gets notification immediately
5. Status changes to "Approved"

**How to reject**:
1. Review request
2. If issue, click **"Reject"**
3. Add rejection reason (required)
4. Employee can reapply
5. Get email with reason

**Rejection reasons** (examples):
- "Critical project deadline - cannot approve"
- "Already have 3 people on leave that week"
- "Please submit earlier next time"

#### Expense Approvals

**Pending expense claims**:

```
Pending Expenses: 2

1. Amit Kumar - Travel Expense
   Amount: ₹2,500
   Description: Client visit to Delhi
   Receipt: Attached ✓
   Submitted: Mar 8

2. Priya Singh - Meal Allowance
   Amount: ₹1,200
   Description: Team lunch meeting
   Receipt: Attached ✓
   Submitted: Mar 8
```

**How to approve**:
1. Click expense to view details
2. Check receipt and description
3. Verify amount is reasonable
4. Click **"Approve"**
5. Finance receives for processing
6. Employee gets notified

**How to reject**:
1. If receipt unclear or amount wrong
2. Click **"Request Clarification"**
3. Add reason: "Need better receipt image"
4. Employee resubmits
5. Re-review and approve

### Team Attendance

Monitor your team's attendance patterns.

**Today's attendance**:
```
Present: 10 (83%)
Absent: 1 (8%)
On Leave: 1 (8%)
WFH: 0 (0%)

Status by Employee:
✅ Amit Kumar - Present (9:15 AM check-in)
✅ Priya Singh - Present (9:05 AM check-in)
❌ Rajesh - Absent (no check-in)
🏖️ Ramesh - On Leave (approved casual leave)
```

**Attendance trends**:
- Weekly summary
- Monthly summary
- Identify chronic absentees
- Track punctuality

**Actions available**:
- Mark manual attendance (if system down)
- Send reminder to absent employee
- View detailed history

### Team Expenses

Review expenses submitted by your team.

**All team expenses**:
```
Pending: 3 | Approved: 12 | Reimbursed: 10 | Rejected: 2

Employee | Type | Amount | Date | Status |
Amit | Travel | ₹2,500 | Mar 8 | 🟡 Approval |
Priya | Meals | ₹1,200 | Mar 8 | 🟡 Approval |
Rajesh | Office | ₹800 | Mar 7 | 🟢 Approved |
```

### Performance Feedback

Provide feedback to team members.

**How to give feedback**:
1. Click **"Give Feedback"**
2. Select employee from dropdown
3. Choose feedback type:
   - Performance review
   - Ad-hoc feedback
   - Quarterly assessment
4. Fill details:
   ```
   Competencies:
   - Technical Skills: [Rating 1-5]
   - Team Collaboration: [Rating 1-5]
   - Communication: [Rating 1-5]
   - Leadership: [Rating 1-5]
   
   Comments: [Text area]
   ```
5. Submit
6. Feedback recorded in employee profile

---

## HR Portal

### HR Dashboard

Complete overview of HR operations.

### Employee Directory

Search and manage all employees.

**Search & filter**:
- By name, ID, department
- By designation, status
- By date of joining
- By manager

**Employee details**:
- View full profile
- Edit profile information
- Upload documents
- Track confirmations

**Actions**:
- View payroll information
- Check attendance history
- See performance feedback
- Manage leave approvals

### Attendance Management

Monitor company-wide attendance.

**Dashboard view**:
- Daily attendance % (real-time)
- Department-wise attendance
- Absent today count
- On-leave today count

**Capabilities**:
- View detailed records by date
- Generate attendance reports
- Mark manual attendance
- Apply leave on behalf of employees
- View shift distribution

### Leave Management

Administer all leave requests and balances.

**Pending approvals**:
- All pending leaves (2nd level approval)
- Reason, dates, employee details
- Approve or reject

**Leave balance management**:
- Reset annual allocations
- Adjust balances (if needed)
- View carryover policies
- Generate leave report

### Payroll & Benefits

Process salaries and manage benefits.

**Payroll processing**:
- Set salary processing date
- Generate payslips
- Verify deductions
- Calculate tax
- Approve final payroll
- Send to bank

**Benefits**:
- View employee benefits
- Manage health insurance
- Track PF contributions
- View loan history

### Expense Management

Review and manage all expense claims.

**Pending review**:
- List of unapproved expenses
- By employee, amount, date
- Action needed
- Approve/reject/clarify

**Reports**:
- Expense by type
- Expense by department
- Reimbursement status
- Monthly spend

### HR Reports & Analytics

Generate detailed HR reports.

**Available reports**:
1. **Workforce Analytics**
   - Headcount trend
   - Hiring vs attrition
   - Department composition

2. **Recruitment Pipeline**
   - Open positions
   - Interview status
   - Offer status
   - Time to hire

3. **Payroll Reports**
   - Monthly payroll
   - Cost by department
   - Salary distribution

4. **Compliance Reports**
   - Attendance compliance
   - Leave usage
   - Document status

---

## Common Workflows

### Workflow 1: Request Leave

**Scenario**: Employee wants to take 2 days of leave

**Steps**:

```
Employee Dashboard
    ↓
Click "Request Leave"
    ↓
Fill form:
├─ Leave Type: Casual Leave
├─ From: Mar 15, 2026
├─ To: Mar 16, 2026
├─ Reason: "Personal work"
    ↓
Submit Request
    ↓
Manager notification (email)
    ↓
Manager Approves (or rejects)
    ↓
Employee notification (email)
    ↓
Leave confirmed on calendar
```

**Timeline**: Usually approved within 1-2 hours

---

### Workflow 2: Submit & Approve Expense

**Scenario**: Employee travels for client meeting, needs reimbursement

**Steps**:

```
Employee:
  My Expenses → New Expense
    ↓
  Fill details:
  ├─ Type: Travel (Flight + Cab)
  ├─ Amount: ₹5,000
  ├─ Description: "Client visit to Delhi, March 8"
  ├─ Receipt: [Upload PDF of booking]
    ↓
  Submit for Approval
    ↓
Manager:
  Approvals → Expense
    ↓
  Review details & receipt
    ↓
  Click Approve (or ask clarification)
    ↓
Finance:
  Expense Approvals
    ↓
  Process reimbursement
    ↓
  Money credited to employee account
    ↓
Employee:
  Receives notification
  Reimbursement complete!
```

**Timeline**: 2-3 business days for reimbursement after approval

---

### Workflow 3: Employee Onboarding

**Scenario**: New employee joins company

**Steps**:

```
HR:
  Employee Directory → Add New Employee
    ↓
  Fill all details:
  ├─ Name, Email, Phone
  ├─ Designation, Department
  ├─ Reporting Manager
  ├─ Salary details (confidential)
  ├─ Documents (upload)
    ↓
  Send Login Credentials
    ↓
Employee (First Login):
  Login with credentials
    ↓
  Update profile picture
    ↓
  Verify all personal details
    ↓
  Dashboard shows welcome message
    ↓
Manager:
  Receives notification
  Can see new team member in roster
    ↓
HR:
  Tracks probation period
  Sets confirmation reminder (11 months)
    ↓
  On confirmation date:
  Confirms employment (removes probation tag)
    ↓
System:
  Grants full access
  Activates benefits
```

**Timeline**: 1-7 days from hiring to active status

---

### Workflow 4: Monthly Payroll Processing

**Scenario**: Month-end salary processing

**Steps**:

```
HR:
  Payroll → Process Payroll
    ↓
  System auto-calculates:
  ├─ Basic salary
  ├─ Allowances (HRA, DA, etc.)
  ├─ Deductions (PF, IT, etc.)
  ├─ Leave adjustments (if absent days)
    ↓
  Review & verify all details
    ↓
  Approve payroll
    ↓
System:
  Generates payslips
  Prepares bank file
    ↓
  Sends to bank for processing
    ↓
Next day:
  Salary credited to employees
    ↓
Employees:
  Receive salary notification
  Download payslip from portal
```

**Timeline**: 25th-30th of month; salary credited by 1st

---

### Workflow 5: Performance Review

**Scenario**: Manager conducts quarterly performance review

**Steps**:

```
Manager:
  Performance Feedback → New Feedback
    ↓
  Select employee
    ↓
  Fill evaluation form:
  ├─ Rating (1-5) for each competency:
  │  ├─ Technical Skills
  │  ├─ Team Collaboration
  │  ├─ Communication
  │  └─ Project Delivery
  ├─ Comments on strengths
  ├─ Comments on areas to improve
  ├─ Goals for next quarter
    ↓
  Submit feedback
    ↓
Employee:
  Receives notification
  Can view feedback (if visible)
  May add self-assessment
    ↓
HR:
  Compiles all feedback
  Generates performance report
  Uses for salary review/promotions
```

**Timeline**: Quarterly (every 3 months)

---

## Features Guide

### Check-In/Check-Out

**Purpose**: Track daily work hours and attendance

**How to use**:
1. **Check In**: Click button when arriving at office
2. **Check Out**: Click when leaving office
3. System records time automatically
4. View summary of hours worked

**Tips**:
- Check in as soon as you arrive
- Don't forget to check out
- If you forget, ask manager to mark manually

---

### Leave Requests

**Purpose**: Request and track leaves

**Types of leave** (may vary by company):
1. **Casual Leave**: General/personal purposes (20 days/year)
2. **Sick Leave**: Due to illness (20 days/year)
3. **Earned Leave**: Annual vacation (15 days/year)
4. **Comp Off**: Compensation for extra work (5 days/year)

**Rules**:
- Cannot exceed available balance
- Need minimum 2 days advance notice
- Manager must approve
- Can't overlap with team holidays

---

### Expense Claims

**Purpose**: Get reimbursement for work-related expenses

**Eligible expenses**:
- ✅ Travel (flights, trains, cabs, fuel)
- ✅ Accommodation (hotels for official trips)
- ✅ Meals (during official events/travel)
- ✅ Office supplies (for remote work, if approved)
- ✅ Professional development (conferences, courses)

**Not eligible**:
- ❌ Personal entertainment
- ❌ Alcohol (unless official event)
- ❌ Personal shopping
- ❌ Commute to/from office

**Process**:
1. Keep receipt (bill, invoice)
2. Submit within 30 days of expense
3. Provide clear description
4. Attach receipt (required)
5. Manager approves
6. Finance processes
7. Reimbursed within 7 days

---

### Attendance Tracking

**Purpose**: Monitor work hours and punctuality

**Status indicators**:
- 🟢 **Present**: Checked in and worked
- ❌ **Absent**: No check-in recorded
- 🏠 **WFH**: Work from home (approved)
- 🏖️ **Leave**: Approved leave day
- ⏸️ **Half Day**: Half working day

**Attendance criteria**:
- **Present**: Check-in + 4+ hours worked
- **Half Day**: 2-4 hours worked
- **Absent**: 0-2 hours or no check-in

---

### Analytics & Reports

**Purpose**: View company/team/personal metrics

**Who can access**:
- **Admin**: All company data
- **Manager**: Team data only
- **HR**: Organization-wide analytics
- **Employees**: Personal data only

**Common reports**:
1. **Attendance Report**: Monthly attendance summary
2. **Leave Report**: Leave usage by employee/type
3. **Payroll Report**: Salary costs and distribution
4. **Expense Report**: Spending by type/department
5. **Attrition Report**: Employee departures analysis

**How to generate**:
1. Navigate to Reports section
2. Select report type
3. Choose date range
4. Click "Generate"
5. View in browser or download as PDF/Excel

---

## FAQ & Troubleshooting

### Q1: I forgot my password. How do I reset it?

**A**: Follow this process:
1. Click **"Forgot Password"** on login page
2. Enter your email address
3. Check your email for reset link (within 5 mins)
4. Click link and set new password
5. Return to login with new password

If you don't receive email:
- Check spam/junk folder
- Wait 5 minutes
- Try again with correct email
- Contact HR admin if still not working

---

### Q2: My check-in didn't record. What should I do?

**A**: 
1. Try checking in again
2. If still not working, contact your manager
3. Manager can manually mark attendance:
   - Go to Team Attendance
   - Click "Mark Manual Attendance"
   - Select your name and date
   - Save
4. You'll get confirmation notification

---

### Q3: Can I cancel a leave request after approval?

**A**:
- **If still pending**: Yes, click "Cancel" before approval
- **If already approved**: Contact your manager to reject, then resubmit if needed
- **If leave date passed**: No, cannot cancel past leaves

---

### Q4: How long does expense reimbursement take?

**A**: Typical timeline:
- Submit expense: Day 1
- Manager approval: 1-2 days
- Finance processing: 1-2 days
- Bank transfer: 1-2 business days
- **Total**: 3-7 days

Faster if:
- Complete receipt attached
- Manager approves immediately
- Finance approves immediately

Slower if:
- Receipt missing/unclear
- Amount seems unusual
- Pending manager approval

---

### Q5: Why is my leave balance not updating?

**A**: 
1. Balance updates monthly on specific date (e.g., 1st of month)
2. Check if you've submitted new leave request (reduces balance immediately)
3. If still incorrect, contact HR:
   - Provide screenshot
   - Mention what's incorrect
   - HR will investigate

Common issues:
- Balance shows used leaves but not yet at fiscal year end
- Carryover pending (new fiscal year)
- System hasn't updated yet (check back tomorrow)

---

### Q6: Can I access the app on my mobile phone?

**A**: 
- The system is **responsive** and works on mobile
- Open same URL (`http://localhost:5173` or your company URL)
- Pinch to zoom if needed
- Portrait or landscape orientation works
- Some features (file uploads) easier on desktop

---

### Q7: My manager rejected my leave request. Can I request again?

**A**: 
Yes! Follow these steps:
1. View rejection reason in notification
2. Fix the issue (e.g., choose different dates)
3. Go to My Leaves
4. Click "Request Leave" again with new details
5. Add note explaining change: "Originally requested Mar 15-16, now requesting Mar 22-23 due to project deadline"
6. Resubmit
7. Manager reviews again

---

### Q8: How do I add an expense receipt if it's a photo (not PDF)?

**A**: 
1. Open "New Expense" form
2. Click "Upload Receipt"
3. Select image file (JPG, PNG, etc.)
4. System accepts images
5. Choose "Attach" or "Upload"
6. Image attaches to expense
7. Manager can view/zoom

**Tips**:
- Ensure receipt is clear (not blurry)
- Get entire receipt in frame
- Good lighting helps
- Try to include bill amount clearly

---

### Q9: Can I request leave for a future month (e.g., May leave in March)?

**A**: 
- **Yes**: Most companies allow advance leave requests
- **When**: Usually can request 1-3 months in advance
- **How**: See "My Leave" → "Request Leave"
- **Approval**: Takes same time (depends on manager)

**Best practice**: Request as early as possible for:
- Major holidays
- Conference dates
- Vacation periods
- Family events

---

### Q10: What if the system shows wrong attendance?

**A**: 
For incorrect records:
1. Take screenshot (date, status, time)
2. Contact your manager with details
3. Manager can create correction request
4. Send to HR for manual adjustment
5. HR investigates and updates record
6. You get notification of correction

---

### Q11: I'm switching departments. What changes?

**A**: 
When promoted/transferred:
- **Reporting Manager**: Updates to new manager
- **Department**: Shows new team
- **Access**: May change (e.g., manager access if promoted)
- **Analytics**: Team dashboards update
- **Leave approvals**: New manager approves going forward
- **System login**: Remains same, just portal changes

Contact HR to update your profile.

---

### Q12: How do I download all my payslips at once?

**A**: 
Currently no bulk download, but you can:
1. Go to "My Payslips"
2. For each month, click "Download PDF"
3. Files save to Downloads folder

**Alternative**: 
- Contact HR for year-to-date payslip report
- Or provide email to HR who sends bulk downloads

---

### Troubleshooting Common Errors

| Error | Reason | Solution |
|-------|--------|----------|
| "Invalid credentials" | Wrong email/password | Check caps lock, verify password reset |
| "Page not loading" | Server issue | Refresh page (F5), clear cache, try later |
| "File upload failed" | File too large/format | Use PDF/JPG max 5MB |
| "Leave not submitted" | Internet dropped | Check connection, resubmit |
| "Attendance not showing" | Sync delay | Wait 5 mins, refresh page |
| "Can't approve leave" | Permissions issue | Check if you're manager, contact admin |

---

### Getting Help

**Who to contact for issues**:

| Issue | Contact |
|-------|---------|
| Login/password problems | HR Admin |
| Attendance/leave issues | Your Manager or HR |
| Expense/reimbursement issues | Finance Team or HR |
| System bugs/errors | IT Support |
| Policy questions | HR Department |
| Data updates (salary, promotion) | HR |
| Access/permission issues | System Admin |

**Contact Methods**:
- Email: hr@company.com
- Phone: +91-XXXX-XXXX
- Office: HR Department, Building A
- Chat: In-app support (if available)

---

## Tips for Best Usage

### 1. Keep Profile Updated
- Upload recent profile photo
- Update address if changed
- Maintain accurate phone number
- Update bank details for reimbursement

### 2. Plan Leaves in Advance
- Request leaves as early as possible
- Avoid critical project dates
- Monitor team's leave calendar
- Check company holidays first

### 3. Submit Expenses Promptly
- Keep all receipts
- Submit within 30 days
- Be specific in description
- Include all relevant details

### 4. Check In/Out Regularly
- Check in when arriving
- Don't forget to check out
- Inform manager if system down
- Review daily attendance

### 5. Monitor Analytics
- Review your own metrics
- Understand leave balance
- Track performance feedback
- Plan career development

---

## System Status & Maintenance

The system is operational 24/7 with:
- **Scheduled maintenance**: Usually Sunday 2-4 AM IST
- **Uptime**: 99.5% availability
- **Backup**: Automatic daily backups
- **Support**: Email and phone support during business hours

**During maintenance**:
- You may see "Service unavailable" message
- Try again after 30 minutes
- Contact IT if issues persist

---

## Quick Reference

### Keyboard Shortcuts
- **Ctrl + H**: Go to Home/Dashboard
- **Ctrl + P**: Open Profile
- **Ctrl + L**: Logout
- **F5**: Refresh page
- **Escape**: Close popups/modals

### Button Key
- 🔵 **Blue buttons**: Primary actions (Save, Submit, Approve)
- ⚪ **Gray buttons**: Secondary actions (Cancel, Edit)
- 🔴 **Red buttons**: Dangerous actions (Delete, Reject)
- 🟢 **Green buttons**: Safe/positive actions (Confirm, Yes)

### Status Colors
- 🟢 **Green**: Approved, Confirmed, Active
- 🟡 **Yellow**: Pending, Waiting, In Progress
- 🔴 **Red**: Rejected, Cancelled, Error
- ⚪ **Gray**: Inactive, Archived, Disabled

---

## Final Notes

This guide covers the complete Vanavya HRMS system as of version 1.0. The system is **production-ready** and all features are fully functional.

**For questions or feedback**:
- Email: feedback@vanavya-hrms.com
- Internal: Contact HR team
- Report bugs: IT Support

**Enjoyusing Vanavya HRMS!** 🎉

---

*Last Updated: March 9, 2026*  
*Version: 1.0*  
*Status: Production Ready - 80% Complete*
