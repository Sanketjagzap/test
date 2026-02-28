import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { 
  HiOutlineUsers, HiOutlineClipboardCheck, HiOutlineCalendar, 
  HiOutlineCurrencyRupee, HiOutlineArrowUp, HiOutlineArrowDown,
  HiOutlineClock, HiOutlineUserGroup, HiOutlineBriefcase,
  HiOutlineDocumentText, HiOutlineChartBar, HiOutlineRefresh,
  HiOutlineExclamationCircle, HiOutlineCheckCircle, HiOutlineBell
} from 'react-icons/hi'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

export default function Dashboard() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [stats, setStats] = useState({
    employees: { totalEmployees: 0, activeEmployees: 0, onNotice: 0, probation: 0, newJoins: 0 },
    attendance: { totalEmployees: 0, present: 0, late: 0, absent: 0, onLeave: 0, wfh: 0 },
    leaves: { pendingCount: 0, approvedToday: 0 },
    payroll: { totalCost: 0, processed: 0, pending: 0 }
  })
  const [attendanceData, setAttendanceData] = useState([])
  const [departmentData, setDepartmentData] = useState([])
  const [recentActivity, setRecentActivity] = useState([])
  const [pendingApprovals, setPendingApprovals] = useState([])
  const [upcomingEvents, setUpcomingEvents] = useState([])

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    setRefreshing(true)
    
    try {
      const [empRes, attRes, leaveRes, deptRes, weeklyRes, notifRes, pendingLeavesRes] = await Promise.all([
        api.get('/employees/stats').catch(() => null),
        api.get('/attendance/today').catch(() => null),
        api.get('/leaves/pending-count').catch(() => null),
        api.get('/departments').catch(() => null),
        api.get('/attendance/weekly').catch(() => null),
        api.get('/notifications?limit=10').catch(() => null),
        api.get('/leaves?status=pending').catch(() => null)
      ])

      if (empRes?.data) {
        setStats(prev => ({ ...prev, employees: empRes.data }))
      }
      if (attRes?.data) {
        setStats(prev => ({ ...prev, attendance: attRes.data }))
      }
      if (leaveRes?.data) {
        setStats(prev => ({ ...prev, leaves: leaveRes.data }))
      }
      
      if (deptRes?.data) {
        const deptColors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']
        setDepartmentData(deptRes.data.slice(0, 6).map((d, i) => ({
          name: d.name,
          employees: d.employeeCount || 0,
          color: deptColors[i % deptColors.length]
        })))
      }
      
      // Weekly attendance chart data
      if (weeklyRes?.data) {
        setAttendanceData(weeklyRes.data)
      }
      
      // Recent activity from notifications
      if (notifRes?.data) {
        setRecentActivity((notifRes.data || []).slice(0, 8).map(n => ({
          id: n._id,
          user: n.title,
          action: n.message,
          time: getTimeAgo(n.createdAt),
          status: n.type === 'employee' ? 'success' : n.type === 'leave' ? 'warning' : n.type === 'payroll' ? 'info' : 'pending'
        })))
      }
      
      // Pending leave approvals
      if (pendingLeavesRes?.data) {
        setPendingApprovals((pendingLeavesRes.data || []).slice(0, 5).map(l => ({
          id: l._id,
          employee: l.employee ? `${l.employee.firstName} ${l.employee.lastName}` : 'Unknown',
          type: 'Leave',
          details: `${l.leaveType} - ${l.totalDays} day${l.totalDays > 1 ? 's' : ''}`,
          urgency: l.totalDays >= 5 ? 'high' : l.totalDays >= 3 ? 'normal' : 'low'
        })))
      }

    } catch (error) {
      console.log('Dashboard API error')
    }

    setLoading(false)
    setRefreshing(false)
  }

  const getTimeAgo = (dateString) => {
    const now = new Date()
    const date = new Date(dateString)
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
  }

  const statCards = [
    {
      title: 'Total Employees',
      value: stats.employees.totalEmployees,
      subtitle: `${stats.employees.newJoins} new this month`,
      change: '+8%',
      isPositive: true,
      icon: HiOutlineUsers,
      color: 'bg-blue-500',
      bgLight: 'bg-blue-50',
      link: '/employees'
    },
    {
      title: 'Present Today',
      value: stats.attendance.present,
      subtitle: `${stats.attendance.totalEmployees > 0 ? Math.round((stats.attendance.present / stats.attendance.totalEmployees) * 100) : 0}% attendance`,
      change: `${stats.attendance.late} late`,
      isPositive: stats.attendance.late < 15,
      icon: HiOutlineClipboardCheck,
      color: 'bg-green-500',
      bgLight: 'bg-green-50',
      link: '/attendance'
    },
    {
      title: 'Pending Leaves',
      value: stats.leaves.pendingCount,
      subtitle: `${stats.leaves.approvedToday} approved today`,
      change: 'Needs review',
      isPositive: false,
      icon: HiOutlineCalendar,
      color: 'bg-orange-500',
      bgLight: 'bg-orange-50',
      link: '/leave'
    },
    {
      title: 'Monthly Payroll',
      value: `₹${(stats.payroll.totalCost / 100000).toFixed(1)}L`,
      subtitle: `${stats.payroll.processed} processed`,
      change: stats.payroll.pending > 0 ? `${stats.payroll.pending} pending` : 'All done',
      isPositive: stats.payroll.pending === 0,
      icon: HiOutlineCurrencyRupee,
      color: 'bg-purple-500',
      bgLight: 'bg-purple-50',
      link: '/payroll'
    }
  ]

  const quickActions = [
    { icon: HiOutlineUsers, label: 'Add Employee', link: '/employees', color: 'text-blue-600 bg-blue-50' },
    { icon: HiOutlineClipboardCheck, label: 'Mark Attendance', link: '/attendance', color: 'text-green-600 bg-green-50' },
    { icon: HiOutlineCalendar, label: 'Apply Leave', link: '/leave', color: 'text-orange-600 bg-orange-50' },
    { icon: HiOutlineCurrencyRupee, label: 'Run Payroll', link: '/payroll', color: 'text-purple-600 bg-purple-50' },
    { icon: HiOutlineChartBar, label: 'View Reports', link: '/reports', color: 'text-pink-600 bg-pink-50' },
    { icon: HiOutlineDocumentText, label: 'Generate Payslips', link: '/payroll', color: 'text-indigo-600 bg-indigo-50' },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="text-gray-500 mt-4">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-primary-600 via-primary-500 to-blue-500 rounded-2xl p-6 text-white relative overflow-hidden">
        {/* Background decorations */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-1/4 w-32 h-32 bg-white/10 rounded-full translate-y-1/2"></div>
        
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-5">
            <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-sm">
              <img src="/vanwa.png" alt="Vanavya" className="w-14 h-14 object-contain" />
            </div>
            <div>
              <p className="text-primary-100 text-sm">Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'},</p>
              <h1 className="text-3xl font-bold mt-1">{user?.name || 'User'}!</h1>
              <p className="text-primary-100 mt-1">Here's what's happening in your organization today.</p>
            </div>
          </div>
          <div className="text-right hidden md:block">
            <p className="text-primary-100 text-sm">Today's Date</p>
            <p className="text-2xl font-bold">{new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
            <p className="text-primary-100">{new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric' })}</p>
          </div>
        </div>
        
        {/* Quick stats in banner */}
        
      </div>

      {/* Stats cards - Detailed view */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <Link key={index} to={stat.link} className="card hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-500">{stat.title}</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stat.value}</p>
                <p className="text-xs text-gray-400 mt-1">{stat.subtitle}</p>
                <div className={`flex items-center gap-1 mt-3 text-sm ${stat.isPositive ? 'text-green-600' : 'text-orange-600'}`}>
                  {stat.isPositive ? <HiOutlineArrowUp className="w-4 h-4" /> : <HiOutlineExclamationCircle className="w-4 h-4" />}
                  <span className="font-medium">{stat.change}</span>
                </div>
              </div>
              <div className={`${stat.color} p-4 rounded-2xl group-hover:scale-110 transition-transform shadow-lg`}>
                <stat.icon className="w-7 h-7 text-white" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800">Quick Actions</h3>
          <button 
            onClick={fetchDashboardData}
            disabled={refreshing}
            className="text-sm text-primary-600 hover:underline flex items-center gap-1"
          >
            <HiOutlineRefresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((action, index) => (
            <Link
              key={index}
              to={action.link}
              className={`flex flex-col items-center gap-3 p-4 rounded-xl ${action.color} hover:scale-105 transition-all duration-200 shadow-sm hover:shadow-md`}
            >
              <action.icon className="w-7 h-7" />
              <span className="text-xs font-semibold text-center">{action.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance trend */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Weekly Attendance Trend</h3>
            <span className="text-xs text-gray-500">Last 6 days</span>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={attendanceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" stroke="#9ca3af" fontSize={12} />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
              />
              <Legend />
              <Bar dataKey="present" name="Present" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="late" name="Late" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="absent" name="Absent" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Department distribution */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Department Distribution</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={departmentData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={3}
                dataKey="employees"
              >
                {departmentData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${value} employees`} />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {departmentData.map((item, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                <span className="text-xs text-gray-600">{item.name} ({item.employees})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Today's summary, Pending approvals, and Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's attendance summary */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Today's Attendance</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-green-50 p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <HiOutlineCheckCircle className="w-8 h-8 text-green-600" />
                <div>
                  <p className="text-2xl font-bold text-green-700">{stats.attendance.present}</p>
                  <p className="text-xs text-green-600">Present</p>
                </div>
              </div>
            </div>
            <div className="bg-red-50 p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <HiOutlineUserGroup className="w-8 h-8 text-red-600" />
                <div>
                  <p className="text-2xl font-bold text-red-700">{stats.attendance.absent}</p>
                  <p className="text-xs text-red-600">Absent</p>
                </div>
              </div>
            </div>
            <div className="bg-yellow-50 p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <HiOutlineClock className="w-8 h-8 text-yellow-600" />
                <div>
                  <p className="text-2xl font-bold text-yellow-700">{stats.attendance.late}</p>
                  <p className="text-xs text-yellow-600">Late</p>
                </div>
              </div>
            </div>
            <div className="bg-blue-50 p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <HiOutlineCalendar className="w-8 h-8 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold text-blue-700">{stats.attendance.onLeave}</p>
                  <p className="text-xs text-blue-600">On Leave</p>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 p-3 bg-purple-50 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HiOutlineBriefcase className="w-5 h-5 text-purple-600" />
              <span className="text-sm text-purple-700">Work from Home</span>
            </div>
            <span className="text-lg font-bold text-purple-700">{stats.attendance.wfh}</span>
          </div>
        </div>

        {/* Pending Approvals */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Pending Approvals</h3>
            <span className="px-2 py-1 text-xs font-medium bg-orange-100 text-orange-600 rounded-full">
              {pendingApprovals.length} pending
            </span>
          </div>
          <div className="space-y-3">
            {pendingApprovals.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <div>
                  <p className="text-sm font-medium text-gray-800">{item.employee}</p>
                  <p className="text-xs text-gray-500">{item.type}: {item.details}</p>
                </div>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  item.urgency === 'high' ? 'bg-red-100 text-red-600' :
                  item.urgency === 'normal' ? 'bg-yellow-100 text-yellow-600' :
                  'bg-green-100 text-green-600'
                }`}>
                  {item.urgency}
                </span>
              </div>
            ))}
          </div>
          <Link to="/leave" className="mt-4 text-sm text-primary-600 hover:underline flex items-center gap-1">
            View all approvals <span>→</span>
          </Link>
        </div>

        {/* Recent activity */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Recent Activity</h3>
            <HiOutlineBell className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-start gap-3 pb-3 border-b border-gray-100 last:border-0">
                <div className={`w-2 h-2 rounded-full mt-2 ${
                  activity.status === 'success' ? 'bg-green-500' :
                  activity.status === 'warning' ? 'bg-yellow-500' :
                  activity.status === 'pending' ? 'bg-orange-500' : 'bg-blue-500'
                }`}></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800">
                    <span className="font-medium">{activity.user}</span> {activity.action}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming Events */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Upcoming Events & Holidays</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {upcomingEvents.map((event) => (
            <div key={event.id} className={`p-4 rounded-xl ${
              event.type === 'holiday' ? 'bg-red-50 border border-red-100' :
              event.type === 'birthday' ? 'bg-pink-50 border border-pink-100' :
              event.type === 'anniversary' ? 'bg-blue-50 border border-blue-100' :
              'bg-purple-50 border border-purple-100'
            }`}>
              <p className={`text-xs font-medium uppercase ${
                event.type === 'holiday' ? 'text-red-600' :
                event.type === 'birthday' ? 'text-pink-600' :
                event.type === 'anniversary' ? 'text-blue-600' :
                'text-purple-600'
              }`}>{event.type}</p>
              <p className="text-sm font-semibold text-gray-800 mt-1">{event.title}</p>
              <p className="text-xs text-gray-500 mt-1">{event.date}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
