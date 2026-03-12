import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import { 
  HiOutlineHome, HiOutlineUsers, HiOutlineClipboardCheck, 
  HiOutlineCalendar, HiOutlineCurrencyRupee, HiOutlineChartBar,
  HiOutlineCog, HiOutlineLogout, HiOutlineMenu, HiOutlineX,
  HiOutlineBell, HiOutlineSearch, HiOutlineUserCircle, HiOutlineChevronDown,
  HiOutlineMoon, HiOutlineSun, HiOutlineQuestionMarkCircle,
  HiOutlineIdentification, HiOutlineDocumentText, HiOutlineUserGroup,
  HiOutlineShieldCheck, HiOutlineCash, HiOutlineReceiptTax,
  HiOutlineClipboardList, HiOutlineDesktopComputer,
  HiOutlineStar, HiOutlinePresentationChartBar,
  HiOutlineAcademicCap, HiOutlineTrendingUp, HiOutlineLightBulb,
  HiOutlineUserRemove, HiOutlineCollection,
  HiOutlineFlag, HiOutlineClock, HiOutlineGlobe,
  HiOutlineDatabase, HiOutlineOfficeBuilding, HiOutlineBookOpen,
  HiOutlineScale, HiOutlineFingerPrint
} from 'react-icons/hi'

// Admin menu items
const adminMenuItems = [
  { name: 'Dashboard', path: '/', icon: HiOutlineHome },
  { name: 'Admin Dashboard', path: '/admin/dashboard', icon: HiOutlinePresentationChartBar },
  { name: 'Employees', path: '/employees', icon: HiOutlineUsers },
  { name: 'Attendance', path: '/attendance', icon: HiOutlineClipboardCheck },
  { name: 'Leave', path: '/leave', icon: HiOutlineCalendar },
  { name: 'Leave Management', path: '/admin/leave-management', icon: HiOutlineClipboardList },
  { name: 'Payroll', path: '/payroll', icon: HiOutlineCurrencyRupee },
  { name: 'Payroll Compliance', path: '/admin/payroll-compliance', icon: HiOutlineScale },
  { name: 'Assets', path: '/assets', icon: HiOutlineDesktopComputer },
  { name: 'Analytics', path: '/admin/analytics', icon: HiOutlineChartBar },
  { name: 'Attendance Analytics', path: '/admin/attendance-analytics', icon: HiOutlineGlobe },
  { name: 'Payroll Analytics', path: '/admin/payroll-analytics', icon: HiOutlineDatabase },
  { name: 'KPI Management', path: '/admin/kpi', icon: HiOutlineTrendingUp },
  { name: 'Onboarding', path: '/admin/onboarding', icon: HiOutlineOfficeBuilding },
  { name: 'Punch Exceptions', path: '/admin/punch-exceptions', icon: HiOutlineFingerPrint },
  { name: 'Selfie Attendance', path: '/admin/selfie-attendance', icon: HiOutlineUserCircle },
  { name: 'Reports', path: '/reports', icon: HiOutlineChartBar },
  { name: 'Settings', path: '/settings', icon: HiOutlineCog },
]

// HR menu items
const hrMenuItems = [
  { name: 'Dashboard', path: '/hr/dashboard', icon: HiOutlineHome },
  { name: 'Employees', path: '/hr/employees', icon: HiOutlineUsers },
  { name: 'Attendance', path: '/hr/attendance', icon: HiOutlineClipboardCheck },
  { name: 'Leave', path: '/hr/leaves', icon: HiOutlineCalendar, badgeKey: 'leave' },
  { name: 'Payroll', path: '/hr/payroll', icon: HiOutlineCurrencyRupee },
  { name: 'Expenses', path: '/hr/expenses', icon: HiOutlineReceiptTax },
  { name: 'Benefits', path: '/hr/benefits', icon: HiOutlineShieldCheck },
  { name: 'Appraisals', path: '/hr/appraisals', icon: HiOutlineStar },
  { name: 'Promotions', path: '/hr/promotions', icon: HiOutlineTrendingUp },
  { name: 'Skill Matrix', path: '/hr/skills', icon: HiOutlineLightBulb },
  { name: 'Succession', path: '/hr/succession', icon: HiOutlineCollection },
  { name: 'Salary Revisions', path: '/hr/salary-revisions', icon: HiOutlineCurrencyRupee },
  { name: 'Training', path: '/hr/training', icon: HiOutlineAcademicCap },
  { name: 'OKRs', path: '/hr/okrs', icon: HiOutlineFlag },
  { name: 'Shifts', path: '/hr/shifts', icon: HiOutlineClock },
  { name: 'Holidays', path: '/hr/holidays', icon: HiOutlineCalendar },
  { name: 'Probation', path: '/hr/probation', icon: HiOutlineUserCircle },
  { name: 'Compliance', path: '/hr/compliance', icon: HiOutlineScale },
  { name: 'Bank Transfers', path: '/hr/bank-transfers', icon: HiOutlineCash },
  { name: 'Form 16', path: '/hr/form16', icon: HiOutlineDocumentText },
  { name: 'Policy Enforcement', path: '/hr/policy-enforcement', icon: HiOutlineShieldCheck },
  { name: 'Offboarding', path: '/hr/offboarding', icon: HiOutlineUserRemove },
  { name: 'Departments', path: '/hr/departments', icon: HiOutlineIdentification },
  { name: 'Reports', path: '/hr/reports', icon: HiOutlineChartBar },
  { name: 'Requests', path: '/hr/requests', icon: HiOutlineClipboardList },
]

// Manager menu items
const managerMenuItems = [
  { name: 'Dashboard', path: '/manager/dashboard', icon: HiOutlineHome },
  { name: 'My Team', path: '/manager/my-team', icon: HiOutlineUserGroup },
  { name: 'Team Attendance', path: '/manager/team-attendance', icon: HiOutlineClipboardCheck },
  { name: 'Leave Approvals', path: '/manager/leave-approvals', icon: HiOutlineShieldCheck, badgeKey: 'leave' },
  { name: 'WFH/Corrections', path: '/manager/approvals', icon: HiOutlineClipboardList, badgeKey: 'requests' },
  { name: 'Performance', path: '/manager/team-performance', icon: HiOutlineStar },
  { name: 'Team Appraisals', path: '/manager/team-appraisals', icon: HiOutlineAcademicCap },
  { name: 'Team Reports', path: '/manager/team-reports', icon: HiOutlinePresentationChartBar },
  { name: 'Team Expenses', path: '/manager/team-expenses', icon: HiOutlineReceiptTax },
  { name: 'My Profile', path: '/my-profile', icon: HiOutlineIdentification },
  { name: 'My Attendance', path: '/my-attendance', icon: HiOutlineCalendar },
  { name: 'My Leaves', path: '/my-leaves', icon: HiOutlineDocumentText },
  { name: 'My Expenses', path: '/my-expenses', icon: HiOutlineCash },
  { name: 'My Requests', path: '/my-requests', icon: HiOutlineClipboardList },
  { name: 'My Payslips', path: '/my-payslips', icon: HiOutlineCurrencyRupee },
  { name: 'My Skills', path: '/my-skills', icon: HiOutlineLightBulb },
  { name: 'My Appraisals', path: '/my-appraisals', icon: HiOutlineStar },
  { name: 'My Training', path: '/my-training', icon: HiOutlineAcademicCap },
  { name: 'My OKRs', path: '/my-okrs', icon: HiOutlineFlag },
  { name: 'My Form 16', path: '/my-form16', icon: HiOutlineDocumentText },
]

// Employee menu items
const employeeMenuItems = [
  { name: 'Dashboard', path: '/my-dashboard', icon: HiOutlineHome },
  { name: 'My Profile', path: '/my-profile', icon: HiOutlineIdentification },
  { name: 'My Attendance', path: '/my-attendance', icon: HiOutlineClipboardCheck },
  { name: 'My Leaves', path: '/my-leaves', icon: HiOutlineCalendar },
  { name: 'My Requests', path: '/my-requests', icon: HiOutlineClipboardList },
  { name: 'My Expenses', path: '/my-expenses', icon: HiOutlineCash },
  { name: 'My Payslips', path: '/my-payslips', icon: HiOutlineDocumentText },
  { name: 'My Skills', path: '/my-skills', icon: HiOutlineLightBulb },
  { name: 'My Appraisals', path: '/my-appraisals', icon: HiOutlineStar },
  { name: 'My Training', path: '/my-training', icon: HiOutlineAcademicCap },
  { name: 'My OKRs', path: '/my-okrs', icon: HiOutlineFlag },
  { name: 'My Form 16', path: '/my-form16', icon: HiOutlineDocumentText },
]

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [showNotifications, setShowNotifications] = useState(false)
  const [pendingLeaves, setPendingLeaves] = useState(0)
  const [pendingRequests, setPendingRequests] = useState(0)
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const mainRef = useRef(null)

  // Scroll to top on route change
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo(0, 0)
    }
  }, [location.pathname])

  useEffect(() => {
    fetchNotifications()
    if (user?.role !== 'employee') {
      fetchPendingLeaves()
    }
    if (user?.role === 'manager') {
      fetchPendingRequests()
    }
  }, [])

  const fetchPendingLeaves = async () => {
    try {
      const endpoint = user?.role === 'manager' ? '/manager/pending-leave-count' : '/leaves/pending-count'
      const { data } = await api.get(endpoint)
      setPendingLeaves(data?.pendingCount || 0)
    } catch (error) {
      setPendingLeaves(0)
    }
  }

  const fetchPendingRequests = async () => {
    try {
      const { data } = await api.get('/manager/pending-request-count')
      setPendingRequests(data?.pendingCount || 0)
    } catch {
      setPendingRequests(0)
    }
  }

  const isEmployee = user?.role === 'employee'
  const isManager = user?.role === 'manager'
  const isHR = user?.role === 'hr'
  const baseMenuItems = isEmployee ? employeeMenuItems : isManager ? managerMenuItems : isHR ? hrMenuItems : adminMenuItems

  const menuItems = baseMenuItems.map(item => ({
    ...item,
    badge: (item.name === 'Leave' && !isEmployee && !isManager && !isHR && pendingLeaves > 0) ? String(pendingLeaves)
         : (item.badgeKey === 'leave' && (isManager || isHR) && pendingLeaves > 0) ? String(pendingLeaves)
         : (item.badgeKey === 'requests' && isManager && pendingRequests > 0) ? String(pendingRequests)
         : null
  }))

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/notifications')
      setNotifications(data || [])
    } catch (error) {
      setNotifications([])
    }
  }

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all')
      setNotifications(notifications.map(n => ({ ...n, isRead: true })))
    } catch (error) {
      // Error handled by interceptor
    }
  }

  const getTimeAgo = (dateString) => {
    const now = new Date()
    const date = new Date(dateString)
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)
    
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins} min ago`
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const unreadCount = notifications.filter(n => !n.isRead).length

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-72' : 'w-20'} bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 transition-all duration-300 flex flex-col shadow-2xl`}>
        {/* Logo */}
        <div className="h-20 flex items-center justify-between px-4">
          {sidebarOpen ? (
            <div className="flex items-center gap-3">
              <div className="">
                <img src="/vanwa.png" alt="Vanavya" className="w-8 h-8 object-contain" />
              </div>
              <div>
                <span className="font-bold text-xl text-white block">Vanavya ERP</span>
              </div>
            </div>
          ) : (
            <div className=" mx-auto">
              <img src="/vanwa.png" alt="Vanavya" className="w-8 h-8 object-contain" />
            </div>
          )}
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)} 
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            {sidebarOpen ? <HiOutlineX className="w-5 h-5 text-slate-400" /> : <HiOutlineMenu className="w-5 h-5 text-slate-400" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-6 px-3 space-y-2 overflow-y-auto">
          {sidebarOpen && (
            <p className="px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Main Menu</p>
          )}
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all relative group ${
                  isActive 
                    ? 'bg-gradient-to-r from-primary-600 to-primary-500 text-white shadow-lg shadow-primary-500/30' 
                    : 'text-slate-400 hover:text-white hover:bg-white/10'
                }`}
              >
                <item.icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-white' : ''}`} />
                {sidebarOpen && (
                  <>
                    <span className="font-medium">{item.name}</span>
                    {item.badge && (
                      <span className="ml-auto px-2 py-0.5 text-xs font-bold bg-red-500 text-white rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
                {!sidebarOpen && item.badge && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 text-xs font-bold bg-red-500 text-white rounded-full flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* User section */}
        <div className="p-4 border-t border-slate-700/50">
          {sidebarOpen ? (
            <div className="bg-slate-800/50 rounded-xl p-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-lg">
                  <span className="text-lg font-bold text-white">
                    {user?.name?.charAt(0) || 'U'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white truncate">{user?.name || 'User'}</p>
                  <p className="text-xs text-slate-400 capitalize">{user?.role || 'Employee'}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center justify-center gap-2 w-full mt-3 py-2.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg transition-all"
              >
                <HiOutlineLogout className="w-4 h-4" />
                <span className="text-sm font-medium">Logout</span>
              </button>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="flex items-center justify-center w-full p-3 text-red-400 hover:bg-red-500/20 rounded-lg transition-all"
              title="Logout"
            >
              <HiOutlineLogout className="w-5 h-5" />
            </button>
          )}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top navbar */}
        <header className="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-6 shadow-sm">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-gray-100 rounded-lg lg:hidden"
            >
              <HiOutlineMenu className="w-6 h-6 text-gray-600" />
            </button>
            <div className="relative hidden md:block">
              <HiOutlineSearch className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search employees, reports..."
                className="pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl w-80 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Help button */}
            <button className="p-2.5 hover:bg-gray-100 rounded-xl transition-colors" title="Help">
              <HiOutlineQuestionMarkCircle className="w-5 h-5 text-gray-500" />
            </button>
            
            {/* Notifications */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2.5 hover:bg-gray-100 rounded-xl transition-colors relative"
              >
                <HiOutlineBell className="w-5 h-5 text-gray-600" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-5 h-5 text-xs font-bold bg-red-500 text-white rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              
              {/* Notifications dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden">
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="font-semibold text-gray-800">Notifications</h3>
                    <span onClick={markAllRead} className="text-xs text-primary-600 cursor-pointer hover:underline">Mark all read</span>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-gray-500">
                        <HiOutlineBell className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                        <p className="text-sm">No notifications yet</p>
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div key={notif._id} className={`p-4 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors ${!notif.isRead ? 'bg-primary-50/30' : ''}`}>
                          <div className="flex items-start gap-3">
                            {!notif.isRead && <span className="w-2 h-2 bg-primary-500 rounded-full mt-2 flex-shrink-0"></span>}
                            <div className={!notif.isRead ? '' : 'ml-5'}>
                              <p className="text-sm font-medium text-gray-800">{notif.title}</p>
                              <p className="text-xs text-gray-500 mt-1">{notif.message}</p>
                              <p className="text-xs text-gray-400 mt-2">{getTimeAgo(notif.createdAt)}</p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="p-3 bg-gray-50">
                    <button className="w-full text-center text-sm text-primary-600 font-medium hover:underline">
                      View all notifications
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Divider */}
            <div className="h-8 w-px bg-gray-200"></div>

            {/* Date & Time */}
            <div className="text-right hidden lg:block">
              <p className="text-sm font-semibold text-gray-800">
                {new Date().toLocaleDateString('en-IN', { weekday: 'long' })}
              </p>
              <p className="text-xs text-gray-500">
                {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>

            {/* User avatar */}
            <div className="relative">
              <button 
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-3 p-2 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-md">
                  <span className="text-sm font-bold text-white">
                    {user?.name?.charAt(0) || 'U'}
                  </span>
                </div>
                <div className="text-left hidden md:block">
                  <p className="text-sm font-semibold text-gray-800">{user?.name || 'User'}</p>
                  <p className="text-xs text-gray-500 capitalize">{user?.role || 'Employee'}</p>
                </div>
                <HiOutlineChevronDown className="w-4 h-4 text-gray-400 hidden md:block" />
              </button>

              {/* User dropdown */}
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden">
                  <div className="p-4 border-b border-gray-100">
                    <p className="font-semibold text-gray-800">{user?.name}</p>
                    <p className="text-xs text-gray-500">{user?.email || 'user@vanavya.com'}</p>
                  </div>
                  <div className="p-2">
                    <Link to={(isEmployee || isManager) ? '/my-profile' : '/settings'} className="flex items-center gap-3 p-2.5 hover:bg-gray-100 rounded-lg transition-colors">
                      {(isEmployee || isManager) ? <HiOutlineIdentification className="w-4 h-4 text-gray-500" /> : <HiOutlineCog className="w-4 h-4 text-gray-500" />}
                      <span className="text-sm text-gray-700">{(isEmployee || isManager) ? 'My Profile' : 'Settings'}</span>
                    </Link>
                    <button 
                      onClick={handleLogout}
                      className="flex items-center gap-3 p-2.5 hover:bg-red-50 rounded-lg transition-colors w-full text-left"
                    >
                      <HiOutlineLogout className="w-4 h-4 text-red-500" />
                      <span className="text-sm text-red-600">Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main ref={mainRef} className="flex-1 overflow-y-auto p-6 bg-gray-50">
          {children}
        </main>
      </div>

      {/* Click outside handler */}
      {(showNotifications || showUserMenu) && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => { setShowNotifications(false); setShowUserMenu(false); }}
        ></div>
      )}
    </div>
  )
}
