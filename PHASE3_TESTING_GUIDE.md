# Phase 3 Analytics Testing Guide

## Quick Verification Checklist

### ✅ File Verification
All Phase 3 files created successfully:

```bash
# Service file (550 lines)
backend/services/reportGeneratorService.js

# Controller files
backend/controllers/hrAnalyticsController.js     (~400 lines)
backend/controllers/payrollAnalyticsController.js (~450 lines)
backend/controllers/attendanceAnalyticsController.js (~380 lines)

# Routes file
backend/routes/analyticsRoutes.js

# Server integration
backend/server.js (updated with import + route registration)
```

---

## API Endpoint Testing

### 1. Setup: Get Authentication Token

```bash
# Login to get JWT token
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "your-password"
  }'

# Response will include token:
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {...}
}

# Save token for subsequent requests
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 2. Test HR Analytics Endpoints

#### Workforce Summary
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/hr/workforce-summary"

# OR with filters
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/hr/workforce-summary?month=1&year=2024"

# Expected Response:
{
  "success": true,
  "summary": {
    "totalEmployees": 250,
    "newJoiners": 8,
    "onProbation": 12,
    "activeEmployees": 238
  },
  "departments": [
    {"_id": "IT", "count": 80},
    {"_id": "HR", "count": 25},
    ...
  ],
  "designations": [...],
  "employmentTypes": [...]
}
```

#### Attrition Metrics
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/hr/attrition-metrics?months=6"

# Expected Response:
{
  "success": true,
  "attritionMetrics": {
    "attritionRate": "5.2%",
    "totalExits": 13,
    "employeeCountAtStart": 250,
    "employeeCountNow": 237
  },
  "attritionTrend": [
    {
      "_id": {"year": 2024, "month": 1},
      "exitCount": 2
    },
    ...
  ],
  "exitReasons": [...],
  "exitsByDepartment": [...]
}
```

#### Attendance Metrics
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/hr/attendance-metrics?month=1&year=2024"

# Expected Response:
{
  "success": true,
  "departmentAttendance": [
    {
      "department": "IT",
      "present": 150,
      "absent": 8,
      "wfh": 25,
      "attendancePercentage": 87.5
    },
    ...
  ],
  "dailyTrend": [...],
  "lowAttendanceEmployees": [...]
}
```

#### Leave Analytics
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/hr/leave-analytics?year=2024"

# Expected Response:
{
  "success": true,
  "leavesByType": [
    {
      "_id": "Casual Leave",
      "count": 45,
      "totalDays": 135
    },
    ...
  ],
  "approvalRates": [...],
  "topLeaveUsers": [...]
}
```

#### Employee Demographics
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/hr/employee-demographics"

# Expected Response:
{
  "success": true,
  "ageDistribution": [
    {"_id": [20], "count": 5},
    {"_id": [30], "count": 45},
    ...
  ],
  "genderDistribution": [...],
  "locationDistribution": [...]
}
```

#### Hiring Metrics
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/hr/hiring-metrics?months=6"

# Expected Response:
{
  "success": true,
  "hiringTrend": [
    {
      "_id": {"year": 2024, "month": 1},
      "hires": 8
    },
    ...
  ],
  "hiringByEmploymentType": [...]
}
```

#### Compliance Metrics
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/hr/compliance-metrics"

# Expected Response:
{
  "success": true,
  "complianceMetrics": {
    "incompleteProfiles": 3,
    "upcomingRenewals": [...],
    "documentsNeedingRenewal": 2
  }
}
```

### 3. Test Payroll Analytics Endpoints

#### Cost Trends
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/payroll/cost-trends?months=12"

# Expected Response:
{
  "success": true,
  "payrollTrends": [
    {
      "_id": {"year": 2024, "month": 1},
      "totalGrossSalary": 4550000,
      "totalNetSalary": 3950000,
      "totalDeductions": 600000,
      "totalBonus": 50000,
      "avgGrossSalary": 182000,
      "employeeCount": 25,
      "costPerEmployee": 182000
    },
    ...
  ]
}
```

#### Salary Components
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/payroll/salary-components?month=1&year=2024"

# Expected Response:
{
  "success": true,
  "salaryComponents": {
    "basicSalary": 2000000,
    "hra": 1000000,
    "specialAllowance": 500000,
    "otherAllowances": 300000,
    "performanceBonus": 200000,
    "otherEarnings": 50000,
    "totalEarnings": 4050000,
    "basicPercentage": 49.38%,
    "hraPercentage": 24.69%,
    "allowancesPercentage": 19.75%,
    "bonusPercentage": 4.94%
  }
}
```

#### Deduction Analysis
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/payroll/deduction-analysis?month=1&year=2024"

# Expected Response:
{
  "success": true,
  "deductionAnalysis": {
    "pfDeduction": 486000,
    "esiDeduction": 34125,
    "incomeTax": 200000,
    "professionalTax": 19875,
    "otherDeductions": 50000,
    "totalDeductions": 790000,
    "totalGrossSalary": 4550000,
    "employeeCount": 25,
    "deductionPercentage": 17.36%,
    "avgDeductionPerEmployee": 31600
  }
}
```

#### Tax Analysis
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/payroll/tax-analysis?year=2024"

# Expected Response:
{
  "success": true,
  "monthlyTax": [...],
  "taxSummary": {
    "totalIncomeTax": 2400000,
    "totalProfessionalTax": 238500,
    "totalPFDeduction": 5832000,
    "totalESIDeduction": 409500
  },
  "taxBrackets": [...]
}
```

#### Department Comparison
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/payroll/department-comparison?month=1&year=2024"

# Expected Response:
{
  "success": true,
  "departmentComparison": [
    {
      "department": "IT",
      "totalGrossSalary": 1500000,
      "totalNetSalary": 1300000,
      "avgGrossSalary": 187500,
      "employeeCount": 8,
      "totalBonus": 75000,
      "costPerEmployee": 187500
    },
    ...
  ]
}
```

### 4. Test Attendance Analytics Endpoints

#### Absenteeism Analysis
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/attendance/absenteeism?month=1&year=2024"

# Expected Response:
{
  "success": true,
  "absenteeismMetrics": {
    "totalRecords": 5000,
    "absentCount": 160,
    "presentCount": 4200,
    "wfhCount": 500,
    "leaveCount": 140,
    "absenteeismRate": 3.2%,
    "presenteeismRate": 84.0%
  },
  "departmentAbsenteeism": [...],
  "habituialAbsentees": [...]
}
```

#### On-Time Arrival
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/attendance/on-time-arrival?month=1&year=2024"

# Expected Response:
{
  "success": true,
  "onTimeMetrics": {
    "totalPresent": 4200,
    "onTimeCount": 4032,
    "lateCount": 168,
    "avgLateMinutes": 8.5,
    "onTimePercentage": 96%
  },
  "frequentLateComers": [...]
}
```

#### Shift Utilization
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/attendance/shift-utilization?month=1&year=2024"

# Expected Response:
{
  "success": true,
  "shiftUtilization": [
    {
      "shift": "Morning",
      "totalRecords": 2500,
      "present": 2100,
      "absent": 80,
      "wfh": 250,
      "utilizationRate": 92.0%
    },
    ...
  ]
}
```

#### WFH Analysis
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/attendance/wfh-analysis?month=1&year=2024"

# Expected Response:
{
  "success": true,
  "wfhStatistics": {
    "totalWFHDays": 500,
    "averageWFHDaysPerEmployee": 2.0
  },
  "departmentWFH": [...],
  "highWFHUsers": [...]
}
```

#### Overtime Analysis
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/attendance/overtime-analysis?month=1&year=2024"

# Expected Response:
{
  "success": true,
  "overtimeStatistics": {
    "totalOvertimeDays": 45,
    "totalOvertimeHours": 360
  },
  "highOvertimeWorkers": [...]
}
```

#### Compliance Check
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/attendance/compliance?month=1&year=2024"

# Expected Response:
{
  "success": true,
  "complianceMetrics": {
    "absenteeismRate": 3.2,
    "lateRecords": 168,
    "selfMarkedRecords": 120
  }
}
```

---

## Error Handling Tests

### Test Missing Authentication
```bash
curl http://localhost:5000/api/analytics/hr/workforce-summary

# Expected: 401 Unauthorized
{
  "message": "No token, authorization denied"
}
```

### Test Insufficient Permissions
```bash
# Login as regular EMPLOYEE and try to access analytics
curl -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
  "http://localhost:5000/api/analytics/hr/workforce-summary"

# Expected: 403 Forbidden
{
  "message": "Not authorized to access this resource"
}
```

### Test Invalid Query Params
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/hr/workforce-summary?month=13&year=invalid"

# Should handle gracefully and use defaults or validate
```

---

## Database Verification

### Check if Reports Directory Created
```bash
ls -la backend/reports/

# Should see directory created (created on first report generation)
```

### Verify Analytics Queries Work
```bash
# Login to MongoDB
mongo

# Switch to database
use vanavya

# Verify collections exist
db.employees.count()
db.payrolls.count()
db.attendances.count()
db.leaves.count()

# Sample data should return positive counts
```

---

## Performance Testing

### Test with Large Datasets (Optional)

```bash
# Generate test data (sample script)
# This would create dummy employees, payroll, attendance records

# Then test analytics endpoints with various date ranges
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/payroll/cost-trends?months=24"

# Monitor response time (should be <2s for most queries)
```

---

## Integration Verification

### Verify Server.js Integration

```bash
# Check if routes are registered
grep -n "analyticsRoutes" backend/server.js

# Output should show:
# const analyticsRoutes = require('./routes/analyticsRoutes');
# app.use('/api/analytics', analyticsRoutes);
```

### Verify All Endpoints Are Accessible

```bash
# Get the full list of registered routes
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:5000/api/health | jq '.'

# Should see status: OK
```

---

## Sample Testing Sequence

### 1. **Verify Authentication**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"password123"}'
```

### 2. **Get Authorization Token**
```bash
# Copy token from response
TOKEN="eyJ..."
```

### 3. **Test One Endpoint from Each Controller**
```bash
# HR Analytics
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/hr/workforce-summary"

# Payroll Analytics
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/payroll/salary-components"

# Attendance Analytics
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/analytics/attendance/absenteeism"
```

### 4. **Verify Response Format**
All responses should follow pattern:
```json
{
  "success": true,
  "[dataKey]": {...},
  "[dataKey2]": [...]
}
```

### 5. **Check Error Handling**
Try without authorization header - should get 401 error

---

## Troubleshooting

### Issue: "Route not found"
**Solution**: Verify server.js has been updated with:
```javascript
const analyticsRoutes = require('./routes/analyticsRoutes');
app.use('/api/analytics', analyticsRoutes);
```

### Issue: "Cannot read property of undefined"
**Solution**: Ensure test data exists in MongoDB for the queried month/year

### Issue: "Invalid token"
**Solution**: Get a fresh token from login endpoint

### Issue: "Not authorized"
**Solution**: Login with HR, Admin, or Manager role (not Employee)

---

## Postman Collection Template

Create a Postman collection with these endpoints:

```json
{
  "info": {"name": "Vanavya Analytics APIs"},
  "item": [
    {
      "name": "HR Analytics",
      "item": [
        {"name": "Workforce Summary", "request": {"url": "/api/analytics/hr/workforce-summary"}},
        {"name": "Attrition Metrics", "request": {"url": "/api/analytics/hr/attrition-metrics"}},
        ...
      ]
    },
    {
      "name": "Payroll Analytics",
      "item": [
        {"name": "Cost Trends", "request": {"url": "/api/analytics/payroll/cost-trends"}},
        ...
      ]
    },
    {
      "name": "Attendance Analytics",
      "item": [
        {"name": "Absenteeism", "request": {"url": "/api/analytics/attendance/absenteeism"}},
        ...
      ]
    }
  ]
}
```

---

## ✅ Validation Checklist

Use this to verify Phase 3 is fully functional:

- [ ] All 4 files created (reportGenerator, 3 controllers, 1 route)
- [ ] Server.js updated with import and route registration
- [ ] Authentication token obtained successfully
- [ ] At least 1 HR analytics endpoint returns data
- [ ] At least 1 Payroll analytics endpoint returns data
- [ ] At least 1 Attendance analytics endpoint returns data
- [ ] Unauthorized requests return 401/403 errors
- [ ] Query parameters (month, year) work correctly
- [ ] Department filters apply correctly
- [ ] No JavaScript errors in console
- [ ] Response times are acceptable (<2 seconds)
- [ ] Database queries using aggregation (not N+1)

---

**Once all checks pass, Phase 3 Analytics is verified and ready for Phase 4 (Frontend) development!**
