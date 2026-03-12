import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
// Admin pages
import Dashboard from './pages/admin/Dashboard'
import Employees from './pages/admin/Employees'
import Attendance from './pages/admin/Attendance'
import Leave from './pages/admin/Leave'
import Payroll from './pages/admin/Payroll'
import Reports from './pages/admin/Reports'
import Settings from './pages/admin/Settings'
import Assets from './pages/admin/Assets'
import AdminDashboard from './pages/admin/AdminDashboard'
import AnalyticsDashboard from './pages/admin/AnalyticsDashboard'
import AttendanceAnalyticsDashboard from './pages/admin/AttendanceAnalyticsDashboard'
import KPIManagement from './pages/admin/KPIManagement'
import LeaveManagement from './pages/admin/LeaveManagement'
import OnboardingChecklist from './pages/admin/OnboardingChecklist'
import PayrollAnalyticsDashboard from './pages/admin/PayrollAnalyticsDashboard'
import PayrollCompliance from './pages/admin/PayrollCompliance'
import PunchExceptionManagement from './pages/admin/PunchExceptionManagement'
import SelfieAttendance from './pages/admin/SelfieAttendance'
// Employee pages
import EmployeeDashboard from './pages/employee/EmployeeDashboard'
import MyProfile from './pages/employee/MyProfile'
import MyAttendance from './pages/employee/MyAttendance'
import MyLeaves from './pages/employee/MyLeaves'
import MyPayslips from './pages/employee/MyPayslips'
// Manager pages
import ManagerDashboard from './pages/manager/ManagerDashboard'
import MyTeam from './pages/manager/MyTeam'
import TeamAttendance from './pages/manager/TeamAttendance'
import LeaveApprovals from './pages/manager/LeaveApprovals'
import Approvals from './pages/manager/Approvals'
import TeamPerformance from './pages/manager/TeamPerformance'
import TeamReports from './pages/manager/TeamReports'
// HR pages
import HRDashboard from './pages/hr/HRDashboard'
import HREmployees from './pages/hr/HREmployees'
import HRAttendance from './pages/hr/HRAttendance'
import HRLeaves from './pages/hr/HRLeaves'
import HRPayroll from './pages/hr/HRPayroll'
import HRDepartments from './pages/hr/HRDepartments'
import HRReports from './pages/hr/HRReports'
import HRExpenses from './pages/hr/HRExpenses'
import HRBenefits from './pages/hr/HRBenefits'
import HRRequests from './pages/hr/HRRequests'
import HROffboarding from './pages/hr/HROffboarding'
import HRAppraisals from './pages/hr/HRAppraisals'
import HRPromotions from './pages/hr/HRPromotions'
import HRSkillMatrix from './pages/hr/HRSkillMatrix'
import HRSuccessionPlanning from './pages/hr/HRSuccessionPlanning'
import HRSalaryRevisions from './pages/hr/HRSalaryRevisions'
import HRTraining from './pages/hr/HRTraining'
import HROKRs from './pages/hr/HROKRs'
import HRShifts from './pages/hr/HRShifts'
import HRHolidays from './pages/hr/HRHolidays'
import HRProbation from './pages/hr/HRProbation'
import HRCompliance from './pages/hr/HRCompliance'
import HRBankTransfers from './pages/hr/HRBankTransfers'
import HRForm16 from './pages/hr/HRForm16'
import HRPolicyEnforcement from './pages/hr/HRPolicyEnforcement'
// Employee expense page
import MyExpenses from './pages/employee/MyExpenses'
import MyRequests from './pages/employee/MyRequests'
import MySkills from './pages/employee/MySkills'
import MyAppraisals from './pages/employee/MyAppraisals'
import MyTraining from './pages/employee/MyTraining'
import MyOKRs from './pages/employee/MyOKRs'
import MyForm16 from './pages/employee/MyForm16'
// Manager expense page
import TeamExpenses from './pages/manager/TeamExpenses'
import TeamAppraisals from './pages/manager/TeamAppraisals'

// Protected Route wrapper (admin/HR only)
const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useAuth()
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }
  
  if (!user) {
    return <Navigate to="/login" replace />
  }

  // If admin-only route and user is employee, redirect to employee dashboard
  if (adminOnly && user.role === 'employee') {
    return <Navigate to="/my-dashboard" replace />
  }

  // If admin-only route and user is manager, redirect to manager dashboard
  if (adminOnly && user.role === 'manager') {
    return <Navigate to="/manager/dashboard" replace />
  }

  // If admin-only route and user is HR, redirect to HR dashboard
  if (adminOnly && user.role === 'hr') {
    return <Navigate to="/hr/dashboard" replace />
  }
  
  return <Layout>{children}</Layout>
}

// Employee Route wrapper
const EmployeeRoute = ({ children }) => {
  const { user, loading } = useAuth()
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }
  
  if (!user) {
    return <Navigate to="/login" replace />
  }
  
  return <Layout>{children}</Layout>
}

// HR Route wrapper
const HRRoute = ({ children }) => {
  const { user, loading } = useAuth()
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }
  
  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Only HR and admin can access HR routes
  if (user.role !== 'hr' && user.role !== 'admin') {
    if (user.role === 'employee') return <Navigate to="/my-dashboard" replace />
    if (user.role === 'manager') return <Navigate to="/manager/dashboard" replace />
    return <Navigate to="/" replace />
  }
  
  return <Layout>{children}</Layout>
}

// Manager Route wrapper
const ManagerRoute = ({ children }) => {
  const { user, loading } = useAuth()
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }
  
  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Only manager and admin can access manager routes
  if (user.role !== 'manager' && user.role !== 'admin') {
    if (user.role === 'employee') return <Navigate to="/my-dashboard" replace />
    return <Navigate to="/" replace />
  }
  
  return <Layout>{children}</Layout>
}

function App() {
  const { user } = useAuth()

  // Determine home page based on role
  const getHomePage = () => {
    if (!user) return <Navigate to="/login" replace />
    if (user.role === 'employee') return <Navigate to="/my-dashboard" replace />
    if (user.role === 'manager') return <Navigate to="/manager/dashboard" replace />
    if (user.role === 'hr') return <Navigate to="/hr/dashboard" replace />
    return <ProtectedRoute><Dashboard /></ProtectedRoute>
  }

  return (
    <Routes>
      <Route path="/login" element={
        user 
          ? (user.role === 'employee' 
              ? <Navigate to="/my-dashboard" replace /> 
              : user.role === 'manager' 
                ? <Navigate to="/manager/dashboard" replace />
                : user.role === 'hr'
                  ? <Navigate to="/hr/dashboard" replace />
                  : <Navigate to="/" replace />
            ) 
          : <Login />
      } />
      
      {/* Home route - redirects based on role */}
      <Route path="/" element={getHomePage()} />
      
      {/* Admin/HR routes */}
      <Route path="/employees" element={
        <ProtectedRoute adminOnly>
          <Employees />
        </ProtectedRoute>
      } />
      
      <Route path="/attendance" element={
        <ProtectedRoute adminOnly>
          <Attendance />
        </ProtectedRoute>
      } />
      
      <Route path="/leave" element={
        <ProtectedRoute adminOnly>
          <Leave />
        </ProtectedRoute>
      } />
      
      <Route path="/payroll" element={
        <ProtectedRoute adminOnly>
          <Payroll />
        </ProtectedRoute>
      } />

      <Route path="/assets" element={
        <ProtectedRoute adminOnly>
          <Assets />
        </ProtectedRoute>
      } />
      
      <Route path="/reports" element={
        <ProtectedRoute adminOnly>
          <Reports />
        </ProtectedRoute>
      } />
      
      <Route path="/settings" element={
        <ProtectedRoute adminOnly>
          <Settings />
        </ProtectedRoute>
      } />

      <Route path="/admin/dashboard" element={
        <ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>
      } />
      <Route path="/admin/analytics" element={
        <ProtectedRoute adminOnly><AnalyticsDashboard /></ProtectedRoute>
      } />
      <Route path="/admin/attendance-analytics" element={
        <ProtectedRoute adminOnly><AttendanceAnalyticsDashboard /></ProtectedRoute>
      } />
      <Route path="/admin/kpi" element={
        <ProtectedRoute adminOnly><KPIManagement /></ProtectedRoute>
      } />
      <Route path="/admin/leave-management" element={
        <ProtectedRoute adminOnly><LeaveManagement /></ProtectedRoute>
      } />
      <Route path="/admin/onboarding" element={
        <ProtectedRoute adminOnly><OnboardingChecklist /></ProtectedRoute>
      } />
      <Route path="/admin/payroll-analytics" element={
        <ProtectedRoute adminOnly><PayrollAnalyticsDashboard /></ProtectedRoute>
      } />
      <Route path="/admin/payroll-compliance" element={
        <ProtectedRoute adminOnly><PayrollCompliance /></ProtectedRoute>
      } />
      <Route path="/admin/punch-exceptions" element={
        <ProtectedRoute adminOnly><PunchExceptionManagement /></ProtectedRoute>
      } />
      <Route path="/admin/selfie-attendance" element={
        <ProtectedRoute adminOnly><SelfieAttendance /></ProtectedRoute>
      } />

      {/* HR routes */}
      <Route path="/hr/dashboard" element={
        <HRRoute><HRDashboard /></HRRoute>
      } />
      <Route path="/hr/employees" element={
        <HRRoute><HREmployees /></HRRoute>
      } />
      <Route path="/hr/attendance" element={
        <HRRoute><HRAttendance /></HRRoute>
      } />
      <Route path="/hr/leaves" element={
        <HRRoute><HRLeaves /></HRRoute>
      } />
      <Route path="/hr/payroll" element={
        <HRRoute><HRPayroll /></HRRoute>
      } />
      <Route path="/hr/departments" element={
        <HRRoute><HRDepartments /></HRRoute>
      } />
      <Route path="/hr/reports" element={
        <HRRoute><HRReports /></HRRoute>
      } />
      <Route path="/hr/expenses" element={
        <HRRoute><HRExpenses /></HRRoute>
      } />
      <Route path="/hr/benefits" element={
        <HRRoute><HRBenefits /></HRRoute>
      } />
      <Route path="/hr/requests" element={
        <HRRoute><HRRequests /></HRRoute>
      } />
      <Route path="/hr/offboarding" element={
        <HRRoute><HROffboarding /></HRRoute>
      } />
      <Route path="/hr/appraisals" element={
        <HRRoute><HRAppraisals /></HRRoute>
      } />
      <Route path="/hr/promotions" element={
        <HRRoute><HRPromotions /></HRRoute>
      } />
      <Route path="/hr/skills" element={
        <HRRoute><HRSkillMatrix /></HRRoute>
      } />
      <Route path="/hr/succession" element={
        <HRRoute><HRSuccessionPlanning /></HRRoute>
      } />
      <Route path="/hr/salary-revisions" element={
        <HRRoute><HRSalaryRevisions /></HRRoute>
      } />
      <Route path="/hr/training" element={
        <HRRoute><HRTraining /></HRRoute>
      } />
      <Route path="/hr/okrs" element={
        <HRRoute><HROKRs /></HRRoute>
      } />
      <Route path="/hr/shifts" element={
        <HRRoute><HRShifts /></HRRoute>
      } />
      <Route path="/hr/holidays" element={
        <HRRoute><HRHolidays /></HRRoute>
      } />
      <Route path="/hr/probation" element={
        <HRRoute><HRProbation /></HRRoute>
      } />
      <Route path="/hr/compliance" element={
        <HRRoute><HRCompliance /></HRRoute>
      } />
      <Route path="/hr/bank-transfers" element={
        <HRRoute><HRBankTransfers /></HRRoute>
      } />
      <Route path="/hr/form16" element={
        <HRRoute><HRForm16 /></HRRoute>
      } />
      <Route path="/hr/policy-enforcement" element={
        <HRRoute><HRPolicyEnforcement /></HRRoute>
      } />

      {/* Manager routes */}
      <Route path="/manager/dashboard" element={
        <ManagerRoute>
          <ManagerDashboard />
        </ManagerRoute>
      } />
      
      <Route path="/manager/my-team" element={
        <ManagerRoute>
          <MyTeam />
        </ManagerRoute>
      } />
      
      <Route path="/manager/team-attendance" element={
        <ManagerRoute>
          <TeamAttendance />
        </ManagerRoute>
      } />
      
      <Route path="/manager/team-expenses" element={
        <ManagerRoute>
          <TeamExpenses />
        </ManagerRoute>
      } />
      
      <Route path="/manager/leave-approvals" element={
        <ManagerRoute>
          <LeaveApprovals />
        </ManagerRoute>
      } />

      <Route path="/manager/approvals" element={
        <ManagerRoute>
          <Approvals />
        </ManagerRoute>
      } />

      <Route path="/manager/team-performance" element={
        <ManagerRoute>
          <TeamPerformance />
        </ManagerRoute>
      } />

      <Route path="/manager/team-reports" element={
        <ManagerRoute>
          <TeamReports />
        </ManagerRoute>
      } />

      <Route path="/manager/team-appraisals" element={
        <ManagerRoute>
          <TeamAppraisals />
        </ManagerRoute>
      } />

      {/* Employee self-service routes (shared by employee + manager) */}
      <Route path="/my-dashboard" element={
        <EmployeeRoute>
          <EmployeeDashboard />
        </EmployeeRoute>
      } />

      <Route path="/my-profile" element={
        <EmployeeRoute>
          <MyProfile />
        </EmployeeRoute>
      } />

      <Route path="/my-attendance" element={
        <EmployeeRoute>
          <MyAttendance />
        </EmployeeRoute>
      } />

      <Route path="/my-leaves" element={
        <EmployeeRoute>
          <MyLeaves />
        </EmployeeRoute>
      } />

      <Route path="/my-payslips" element={
        <EmployeeRoute>
          <MyPayslips />
        </EmployeeRoute>
      } />

      <Route path="/my-expenses" element={
        <EmployeeRoute>
          <MyExpenses />
        </EmployeeRoute>
      } />

      <Route path="/my-requests" element={
        <EmployeeRoute>
          <MyRequests />
        </EmployeeRoute>
      } />

      <Route path="/my-skills" element={
        <EmployeeRoute>
          <MySkills />
        </EmployeeRoute>
      } />

      <Route path="/my-appraisals" element={
        <EmployeeRoute>
          <MyAppraisals />
        </EmployeeRoute>
      } />

      <Route path="/my-training" element={
        <EmployeeRoute><MyTraining /></EmployeeRoute>
      } />
      <Route path="/my-okrs" element={
        <EmployeeRoute><MyOKRs /></EmployeeRoute>
      } />
      <Route path="/my-form16" element={
        <EmployeeRoute><MyForm16 /></EmployeeRoute>
      } />
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
