import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import {
  HiOutlineUsers, HiOutlineClipboardCheck, HiOutlineCalendar,
  HiOutlineCurrencyRupee, HiOutlineArrowUp, HiOutlineArrowDown,
  HiOutlineClock, HiOutlineUserGroup, HiOutlineOfficeBuilding,
  HiOutlineDocumentText, HiOutlineChartBar, HiOutlineRefresh,
  HiOutlineExclamationCircle, HiOutlineCheckCircle, HiOutlineBell,
  HiOutlineCake, HiOutlineBriefcase
} from 'react-icons/hi'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

export default function HRDashboard() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [data, setData] = useState({
    stats: {
      totalEmployees: 0, activeEmployees: 0, probation: 0, onNotice: 0,
      newJoins: 0, todayAttendance: 0, lateToday: 0,
      pendingLeaves: 0, approvedToday: 0, departmentCount: 0
    },
    departmentStats: [],
    recentJoins: [],
    upcomingBirthdays: []
  })

  useEffect(() => { fetchDashboard() }, [])

  const fetchDashboard = async () => {
    setRefreshing(true)
    try {
      const { data: res } = await api.get('/hr/dashboard')
      setData(res)
    } catch (error) {
      console.log('HR Dashboard error')
    }
    setLoading(false)
    setRefreshing(false)
  }

  const statCards = [
    { label: 'Total Employees', value: data.stats.totalEmployees, icon: HiOutlineUsers, color: 'bg-blue-500', link: '/hr/employees' },
    { label: 'Active', value: data.stats.activeEmployees, icon: HiOutlineCheckCircle, color: 'bg-emerald-500', link: '/hr/employees' },
    { label: 'Probation', value: data.stats.probation, icon: HiOutlineClock, color: 'bg-amber-500', link: '/hr/employees' },
    { label: 'On Notice', value: data.stats.onNotice, icon: HiOutlineExclamationCircle, color: 'bg-red-500', link: '/hr/employees' },
    { label: 'New Joins (Month)', value: data.stats.newJoins, icon: HiOutlineBriefcase, color: 'bg-violet-500', link: '/hr/employees' },
    { label: 'Today Present', value: data.stats.todayAttendance, icon: HiOutlineClipboardCheck, color: 'bg-teal-500', link: '/hr/attendance' },
    { label: 'Late Today', value: data.stats.lateToday, icon: HiOutlineClock, color: 'bg-orange-500', link: '/hr/attendance' },
    { label: 'Pending Leaves', value: data.stats.pendingLeaves, icon: HiOutlineCalendar, color: 'bg-pink-500', link: '/hr/leaves' },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">HR Dashboard</h1>
          <p className="text-gray-500 mt-1">Welcome back, {user?.name}! Here's your HR overview.</p>
        </div>
        <button onClick={fetchDashboard} disabled={refreshing} className="btn btn-secondary flex items-center gap-2">
          <HiOutlineRefresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, idx) => (
          <Link key={idx} to={card.link} className="card hover:shadow-lg transition-shadow p-5 flex items-center gap-4">
            <div className={`${card.color} p-3 rounded-xl text-white`}>
              <card.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-gray-500">{card.label}</p>
              <p className="text-2xl font-bold text-gray-800">{card.value}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department-wise Employees */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <HiOutlineOfficeBuilding className="w-5 h-5 text-primary-600" />
            Department Distribution
          </h3>
          {data.departmentStats.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={data.departmentStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="count"
                  nameKey="name"
                  label={({ name, count }) => `${name}: ${count}`}
                >
                  {data.departmentStats.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-10">No department data available</p>
          )}
        </div>

        {/* Department Bar Chart */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <HiOutlineChartBar className="w-5 h-5 text-primary-600" />
            Employee Count by Department
          </h3>
          {data.departmentStats.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.departmentStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-10">No data available</p>
          )}
        </div>
      </div>

      {/* Recent Joins + Birthdays */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Joins */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800 flex items-center gap-2">
              <HiOutlineUserGroup className="w-5 h-5 text-primary-600" />
              Recent Joins
            </h3>
            <Link to="/hr/employees" className="text-sm text-primary-600 hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {data.recentJoins.length > 0 ? data.recentJoins.map((emp, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                  <span className="text-primary-700 font-semibold text-sm">{emp.firstName[0]}{emp.lastName[0]}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-800 text-sm">{emp.firstName} {emp.lastName}</p>
                  <p className="text-xs text-gray-500">{emp.designation} • {emp.department?.name}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">{new Date(emp.joiningDate).toLocaleDateString('en-IN')}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${emp.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>{emp.status}</span>
                </div>
              </div>
            )) : (
              <p className="text-gray-400 text-center py-6">No recent joins</p>
            )}
          </div>
        </div>

        {/* Upcoming Birthdays */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <HiOutlineCake className="w-5 h-5 text-pink-500" />
            Birthdays This Month
          </h3>
          <div className="space-y-3">
            {data.upcomingBirthdays.length > 0 ? data.upcomingBirthdays.map((emp, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 bg-pink-50 rounded-xl">
                <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center">
                  <HiOutlineCake className="w-5 h-5 text-pink-500" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-800 text-sm">{emp.firstName} {emp.lastName}</p>
                  <p className="text-xs text-gray-500">{emp.designation} • {emp.department?.name}</p>
                </div>
                <p className="text-sm font-medium text-pink-600">
                  {new Date(emp.dateOfBirth).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </p>
              </div>
            )) : (
              <p className="text-gray-400 text-center py-6">No birthdays this month</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-800 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Add Employee', icon: HiOutlineUsers, path: '/hr/employees', color: 'text-blue-600 bg-blue-50 hover:bg-blue-100' },
            { label: 'Mark Attendance', icon: HiOutlineClipboardCheck, path: '/hr/attendance', color: 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100' },
            { label: 'Leave Requests', icon: HiOutlineCalendar, path: '/hr/leaves', color: 'text-amber-600 bg-amber-50 hover:bg-amber-100' },
            { label: 'Payroll', icon: HiOutlineCurrencyRupee, path: '/hr/payroll', color: 'text-violet-600 bg-violet-50 hover:bg-violet-100' },
            { label: 'Departments', icon: HiOutlineOfficeBuilding, path: '/hr/departments', color: 'text-pink-600 bg-pink-50 hover:bg-pink-100' },
            { label: 'Reports', icon: HiOutlineChartBar, path: '/hr/reports', color: 'text-teal-600 bg-teal-50 hover:bg-teal-100' },
          ].map((action, idx) => (
            <Link key={idx} to={action.path} className={`flex flex-col items-center gap-2 p-4 rounded-xl transition-colors ${action.color}`}>
              <action.icon className="w-6 h-6" />
              <span className="text-xs font-medium">{action.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
