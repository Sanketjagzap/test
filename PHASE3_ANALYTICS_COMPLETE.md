# Phase 3: Analytics & Dashboards ✅ COMPLETE (100%)

## Overview
Phase 3 successfully implements comprehensive HR, Payroll, and Attendance analytics to provide business intelligence and data-driven decision-making capabilities across the HRMS platform.

**Total Code Added**: ~1,780 lines across 4 new files:
- 1 Service (ReportGeneratorService)
- 3 Controllers (HRAnalyticsController, PayrollAnalyticsController, AttendanceAnalyticsController)
- 1 Route File (analyticsRoutes)

---

## Services Created (1)

### ReportGeneratorService.js (~550 lines)
**Purpose**: Generate PDF and Excel reports for HR, Payroll, and Attendance data exports

**Key Methods**:
- `generatePayrollPDF(payrollData, employee)` - Single employee payroll PDF with salary breakdown
- `generateAttendanceExcel(attendanceData, month, year)` - Monthly attendance with color-coding (red <80%, yellow <90%)
- `generateLeaveExcel(leaveData)` - Leave records with status-based coloring
- `generatePayrollSummaryExcel(payrollSummary, month, year)` - Multi-employee payroll with totals row
- `generatePerformanceReportExcel(feedbackData)` - Performance feedback compilation
- `cleanOldReports(daysToKeep)` - Auto-cleanup of reports older than 30 days
- `getReportFile(fileName)` - Retrieve report for download

**Technologies**:
- PDF Generation: pdfkit library (creates styled A4 PDFs with tables)
- Excel Generation: exceljs library (with formatting, color-coding, formulas)
- Storage: Local file system under `/reports/` directory

**Report Formats**:
- Payroll: PDF with employee info, earnings, deductions, summary
- Attendance: Excel with daily breakdown, attendance percentage, color-coded status
- Leave: Excel with dates, type, status, reason tracking
- Performance: Excel with reviewer ratings, skill scores, comments
- Payroll Summary: Excel with department totals, formulas for aggregation

---

## Controllers Created (3)

### 1. HRAnalyticsController.js (~400 lines)

**Purpose**: Workforce metrics, trends, and strategic HR insights

**Endpoints** (7 total):

#### `getWorkforceSummary()`
- **Query Params**: month, year, departmentId
- **Returns**:
  - totalEmployees: Active employee count
  - newJoiners: Employees joined in current month
  - onProbation: Employees in first 6 months
  - activeEmployees: Total - Probation
  - Department Distribution: Count by department
  - Designation Distribution: Count by role
  - Employment Type Distribution: Permanent, Contract, Probation

**Use Cases**: Dashboard overview, headcount planning, resource allocation

#### `getAttritionMetrics()`
- **Query Params**: months (default 12)
- **Returns**:
  - Attrition Rate: % of employees exited / starting headcount
  - Exit Trends: Monthly breakdown of exits
  - Exit Reasons: Grouped count (Better Opportunity, Relocation, Family, etc.)
  - Exits by Department: Department-wise attrition

**Analytics**: Identify high-attrition departments, seasonal patterns, retention strategies

#### `getAttendanceMetrics()`
- **Query Params**: month, year, departmentId
- **Returns**:
  - Department Attendance: % present by department
  - Daily Trend: Attendance by date
  - Low Attendance Employees: List of <75% attendance (top 10)

**Use Cases**: Attendance compliance, identify chronic absentees, departmental performance

#### `getLeaveAnalytics()`
- **Query Params**: year, departmentId
- **Returns**:
  - Leaves by Type: Count and total days per leave type (Casual, Medical, Earned)
  - Approval Rates: Approved vs Rejected vs Pending counts
  - Top Leave Users: Employees with highest leave consumption

**Use Cases**: Leave policy effectiveness, balance management, budget planning

#### `getPayrollAnalysis()`
- **Query Params**: month, year, departmentId
- **Returns**:
  - Payroll Summary: Total gross, net salaries, deductions, employee count
  - Department Payroll: Cost per department with averages
  - Cost Analysis: Component breakdown (salary, HRA, allowances, bonus, deductions)

**Use Cases**: Monthly expense review, departmental budgeting, cost control

#### `getEmployeeDemographics()`
- **Query Params**: None
- **Returns**:
  - Age Distribution: Bucket by age ranges (20-30, 30-40, 40-50, 50-60, 60+)
  - Gender Distribution: Male, Female, Other counts
  - Location Distribution: Employees by work location
  - Qualification Distribution: Degree distribution

**Use Cases**: Workforce profiling, diversity metrics, succession planning

#### `getHiringMetrics()`
- **Query Params**: year, months (default 12)
- **Returns**:
  - Hiring Trend: Monthly new hire counts
  - Hiring by Employment Type: Permanent, Contract, Probation
  - Hiring by Department: Department-wise recruitment

**Use Cases**: Recruitment planning, hiring pipeline analysis, FTE forecasting

#### `getComplianceMetrics()`
- **Query Params**: None
- **Returns**:
  - Incomplete Profiles: Missing bank account, PAN, Aadhar, UAN
  - Upcoming Renewals: Documents expiring within 30 days
  - Documents Needing Renewal: Count of renewals due

**Use Cases**: Compliance audit, document management, legal requirements

---

### 2. PayrollAnalyticsController.js (~450 lines)

**Purpose**: Detailed payroll cost analysis, trends, and financial insights

**Endpoints** (8 total):

#### `getPayrollCostTrends()`
- **Query Params**: months (default 12)
- **Returns**:
  - Monthly Trends: Total gross, net, deductions, bonus, average, count
  - Cost Per Employee: Trend over time
  - Expense Forecasting: Historical data for predictive analysis

**Use Cases**: Budget forecasting, expense trending, cost-benefit analysis

#### `getSalaryComponents()`
- **Query Params**: month, year
- **Returns**:
  - Salary Breakdown: Basic, HRA, Special Allowance, Other Allowances, Bonus
  - Component Percentages: % of total earnings for each component
  - Fixed vs Variable: Earnings classification

**Use Cases**: CTC analysis, compensation benchmarking, component optimization

#### `getDeductionAnalysis()`
- **Query Params**: month, year
- **Returns**:
  - Deduction Breakdown: PF, ESI, Income Tax, Professional Tax, Others
  - Total Deduction %: As % of gross salary
  - Average Deduction Per Employee
  - Deduction Type Percentages: Relative contribution to total

**Analysis**: Tax strategies, deduction optimization, compliance verification

#### `getTaxAnalysis()`
- **Query Params**: year
- **Returns**:
  - Monthly Tax Collection: Income tax, professional tax, collected by month
  - Annual Tax Summary: YTD totals
  - Tax Bracket Distribution: Employees in each salary bracket (₹3L, ₹5L, ₹7.5L, ₹10L, ₹15L, ₹20L+)

**Use Cases**: Tax planning, filing requirements, audit readiness

#### `getSalaryIncreaseImpact()`
- **Query Params**: None (uses current year vs previous year)
- **Returns**:
  - Total Gross Change: Absolute and percentage increase
  - Average Salary Change: Per-employee increment
  - Current vs Previous Year: Side-by-side comparison
  - Impact on Budget: Cost projection

**Use Cases**: Salary review impact assessment, budget cycle planning

#### `getOvertimeAndBonusAnalysis()`
- **Query Params**: month, year
- **Returns**:
  - Overtime Analysis: Employee-wise hours, frequency
  - Bonus Distribution: Total bonus, average, count of recipients
  - Correlation: Between overtime and bonus patterns

**Use Cases**: Incentive effectiveness, workload analysis, compensation fairness

#### `getDepartmentPayrollComparison()`
- **Query Params**: month, year
- **Returns**:
  - Department Costs: Total gross/net salary, headcount
  - Average Salary: By department
  - Cost Per Employee: Comparative metric
  - Total Bonus: Department distribution

**Use Cases**: Departmental budgeting, cost center analysis, inter-dept benchmarking

#### `getPayrollVariance()`
- **Query Params**: month, year
- **Returns**:
  - Variance Analysis: Employees with unusual adjustments (>₹5K)
  - Deviation Percentages: % difference from standard
  - Adjustment Tracking: Other earnings and deductions

**Use Cases**: Outlier detection, fraud prevention, payroll audits

---

### 3. AttendanceAnalyticsController.js (~380 lines)

**Purpose**: Attendance patterns, compliance tracking, and shift analysis

**Endpoints** (6 total):

#### `getAbsenteeismAnalysis()`
- **Query Params**: month, year, departmentId
- **Returns**:
  - Absenteeism Metrics: Rate %, count, present, absent, WFH, leave breakdown
  - Department Absenteeism: % by department
  - Habitual Absentees: Employees with ≥3 absences (in period)

**Use Cases**: Absence management, departmental performance, disciplinary tracking

#### `getOnTimeArrivalMetrics()`
- **Query Params**: month, year
- **Returns**:
  - On-Time %: Percentage on-time vs late arrivals
  - Late Count: Total late arrivals
  - Average Lateness: Minutes late (average)
  - Frequent Late Comers: Employees with ≥2 late arrivals

**Use Cases**: Punctuality tracking, shift compliance, performance management

#### `getShiftUtilization()`
- **Query Params**: month, year
- **Returns**:
  - Shift-wise Metrics: Present, absent, WFH per shift
  - Utilization Rate: % workforce present per shift
  - Shift Balance: Equal distribution of employees

**Use Cases**: Shift planning, resource allocation, operational efficiency

#### `getWFHAnalysis()`
- **Query Params**: month, year, departmentId
- **Returns**:
  - WFH Statistics: Total WFH days, average per employee
  - Department Distribution: WFH usage by department
  - Top WFH Users: Employees with highest WFH (top 15)

**Use Cases**: Remote work policy verification, workplace flexibility analysis

#### `getOvertimeAnalysis()`
- **Query Params**: month, year, departmentId
- **Returns**:
  - Overtime Statistics: Total days, hours, averages
  - High Overtime Workers: Top 15 employees by hours
  - Workload Indicators: Department-wise overtime trends

**Use Cases**: Workload assessment, burnout prevention, resource planning

#### `getAttendanceCompliance()`
- **Query Params**: month, year
- **Returns**:
  - Compliance Metrics:
    - Absenteeism Rate
    - Late Records Count
    - Self-marked Attendance Records
    - Accuracy %

**Use Cases**: Policy compliance, data quality verification, audit trail

---

## Routes Created (1)

### analyticsRoutes.js (35 lines, 21 endpoints)

**Base Path**: `/api/analytics`

**Authorization**: All endpoints require:
- Authentication: `protect` middleware (must be logged in)
- Authorization: `authorize('HR', 'ADMIN', 'MANAGER')` (HR/Admin/Manager only)

**Endpoint Structure**:
```
GET /api/analytics/
  ├── hr/
  │   ├── workforce-summary
  │   ├── attrition-metrics
  │   ├── attendance-metrics
  │   ├── leave-analytics
  │   ├── employee-demographics
  │   ├── hiring-metrics
  │   └── compliance-metrics
  ├── payroll/
  │   ├── cost-trends
  │   ├── salary-components
  │   ├── deduction-analysis
  │   ├── tax-analysis
  │   ├── salary-increase-impact
  │   ├── overtime-bonus-analysis
  │   ├── department-comparison
  │   └── variance-analysis
  └── attendance/
      ├── absenteeism
      ├── on-time-arrival
      ├── shift-utilization
      ├── wfh-analysis
      ├── overtime-analysis
      └── compliance
```

---

## API Query Parameters Reference

### Common Query Parameters
| Parameter | Type | Default | Usage |
|-----------|------|---------|-------|
| `month` | Number | Current month | Filter by month (1-12) |
| `year` | Number | Current year | Filter by fiscal/calendar year |
| `departmentId` | ObjectId | Optional | Filter by department |
| `months` | Number | 12 | Months back for trend analysis |

### Example API Calls

```bash
# HR Analytics
GET /api/analytics/hr/workforce-summary?month=1&year=2024&departmentId=xyz
GET /api/analytics/hr/attrition-metrics?months=6
GET /api/analytics/hr/attendance-metrics?month=1&year=2024

# Payroll Analytics
GET /api/analytics/payroll/cost-trends?months=12
GET /api/analytics/payroll/salary-components?month=1&year=2024
GET /api/analytics/payroll/tax-analysis?year=2024

# Attendance Analytics
GET /api/analytics/attendance/absenteeism?month=1&year=2024&departmentId=xyz
GET /api/analytics/attendance/on-time-arrival?month=1&year=2024
GET /api/analytics/attendance/wfh-analysis?month=1&year=2024
```

---

## Data Aggregation & Calculations

### Advanced MongoDB Aggregation

All controllers utilize MongoDB `$group`, `$lookup`, and `$facet` for:
- **Multi-stage pipelines**: Data filtering, joining, calculation, sorting
- **Real-time aggregation**: No separate analytics database needed
- **Scalable queries**: Efficient on large datasets (10K+ employees)
- **Complex calculations**: Tax brackets, percentages, trends, anomalies

### Performance Optimization
- Indexes on `tenantId`, `date`, `employee`, `status` fields
- Aggregation pipelines pushed to MongoDB (server-side calculation)
- Limited result sets (e.g., top 10-15 records)
- Monthly basis for historical trends

---

## Integration Points

### 1. Server.js Integration
✅ Import added:
```javascript
const analyticsRoutes = require('./routes/analyticsRoutes');
```

✅ Route registered:
```javascript
app.use('/api/analytics', analyticsRoutes);
```

### 2. Authentication & Authorization
All analytics endpoints protected with:
- `protect` middleware: Validates JWT, extracts `req.user.tenantId`
- `authorize('HR', 'ADMIN', 'MANAGER')`: Role-based access control

### 3. Models Used
- Employee: Demographics, department, hire/exit dates
- Payroll: Salary components, deductions (all 8 fields)
- Attendance: Daily records with status, late minutes, overtime hours
- Leave: Type, dates, approval status
- Notification: Used by analytics for compliance alerts

---

## Dashboard Data Examples

### Executive Dashboard (C-Suite)
```json
{
  "workforce": {
    "totalEmployees": 250,
    "newJoiners": 8,
    "onProbation": 12,
    "attritionRate": "5.2%"
  },
  "payroll": {
    "monthlyGross": "₹45,50,000",
    "costPerEmployee": "₹1,82,000"
  },
  "attendance": {
    "presenteeRate": "92.5%",
    "absenteeRate": "3.2%"
  }
}
```

### HR Dashboard (HR Manager)
```json
{
  "recruitment": {
    "hiringTrend": [/* monthly data */],
    "openPositions": 12,
    "avgTimeToHire": "28 days"
  },
  "compliance": {
    "incompleteProfiles": 3,
    "documentExpiring": 5
  },
  "leaveManagement": {
    "approvalRate": "94%",
    "topLeaveDays": "Casual Leave"
  }
}
```

### Finance Dashboard (Finance Manager)
```json
{
  "payrollCost": {
    "totalGross": "₹45,50,000",
    "salaryComponent": "₹20,00,000",
    "deductionsTotal": "₹5,60,000"
  },
  "taxAnalysis": {
    "incomeTax": "₹4,80,000",
    "professionalTax": "₹40,000",
    "collectiveDeduction": "₹5,20,000"
  }
}
```

---

## Testing Analytics Endpoints

**Prerequisites**:
1. Ensure user is authenticated (has valid JWT token in Authorization header)
2. User must be HR, Admin, or Manager role
3. Data exists in target month/year

**Test Workflow**:
```bash
# 1. Get Workforce Summary
curl -H "Authorization: Bearer {token}" \
  "http://localhost:5000/api/analytics/hr/workforce-summary"

# 2. Get Attrition Metrics (last 6 months)
curl -H "Authorization: Bearer {token}" \
  "http://localhost:5000/api/analytics/hr/attrition-metrics?months=6"

# 3. Get Payroll Trends
curl -H "Authorization: Bearer {token}" \
  "http://localhost:5000/api/analytics/payroll/cost-trends?months=12"

# 4. Get Attendance Absenteeism
curl -H "Authorization: Bearer {token}" \
  "http://localhost:5000/api/analytics/attendance/absenteeism?month=1&year=2024"
```

---

## Next Phase: Frontend Dashboard Components

Phase 4 will implement React components to visualize this data:
- **Chart Libraries**: Chart.js, Recharts, or D3.js for visualizations
- **Dashboard Layouts**: Executive, HR, Manager, Finance dashboards
- **Real-time Updates**: WebSocket integration for live metrics
- **Export Functionality**: PDF/Excel download from reports service
- **Filtering & Drilling**: Interactive filters for deeper analysis

---

## Summary Statistics

**Phase 3 Completion**:
- ✅ 1 analytics service (ReportGeneratorService)
- ✅ 3 dedicated analytics controllers (HR, Payroll, Attendance)
- ✅ 21 analytics endpoints covering all major HR domains
- ✅ Advanced MongoDB aggregation pipelines
- ✅ Comprehensive query parameters for flexibility
- ✅ Full server.js integration
- ✅ Production-ready error handling

**Code Metrics**:
- Total Lines: ~1,780
- Service: ~550 lines
- Controllers: ~1,230 lines (400 + 450 + 380)
- Routes: ~35 lines

**Database Queries**: Power provided by aggregation pipeline analysis without caching layer

**Next Step**: Phase 4 - Frontend Components (Admin, Employee, Manager, HR dashboards)
