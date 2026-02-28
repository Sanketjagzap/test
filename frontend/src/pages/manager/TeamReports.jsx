import { useState, useEffect } from 'react'
import api from '../../utils/api'
import {
  HiOutlineChartBar, HiOutlineCalendar, HiOutlineUserGroup,
  HiOutlineClock, HiOutlineCash, HiOutlineStar,
  HiOutlineChevronLeft, HiOutlineChevronRight,
  HiOutlineDocumentReport, HiOutlineTrendingUp
} from 'react-icons/hi'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, RadarChart, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, Radar
} from 'recharts'
import toast from 'react-hot-toast'

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fullMonths = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316']

export default function TeamReports() {
  const [reportData, setReportData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    fetchReport()
  }, [month, year])

  const fetchReport = async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/manager/team-reports', { params: { month, year } })
      setReportData(data)
    } catch {
      toast.error('Failed to load reports')
    } finally {
      setLoading(false)
    }
  }

  const navigate = (dir) => {
    if (dir === 'prev') {
      if (month === 1) { setMonth(12); setYear(y => y - 1) }
      else setMonth(m => m - 1)
    } else {
      if (month === 12) { setMonth(1); setYear(y => y + 1) }
      else setMonth(m => m + 1)
    }
  }

  const tabs = [
    { key: 'overview', label: 'Overview', icon: HiOutlineChartBar },
    { key: 'attendance', label: 'Attendance', icon: HiOutlineCalendar },
    { key: 'leaves', label: 'Leaves', icon: HiOutlineClock },
    { key: 'expenses', label: 'Expenses', icon: HiOutlineCash },
    { key: 'performance', label: 'Performance', icon: HiOutlineStar }
  ]

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const totals = reportData?.totals || {}
  const memberReports = reportData?.memberReports || []

  // Prepare chart data
  const attendanceChartData = memberReports.map(m => ({
    name: `${m.employee?.firstName?.[0]}. ${m.employee?.lastName}`,
    Present: m.attendance?.present || 0,
    Absent: m.attendance?.absent || 0,
    Late: m.attendance?.late || 0,
    WFH: m.attendance?.wfh || 0
  }))

  const attendancePieData = [
    { name: 'Present', value: totals.totalPresent || 0 },
    { name: 'Absent', value: totals.totalAbsent || 0 },
    { name: 'Late', value: totals.totalLate || 0 },
    { name: 'WFH', value: totals.totalWfh || 0 },
    { name: 'On Leave', value: totals.totalLeaves || 0 }
  ].filter(d => d.value > 0)

  const leaveChartData = memberReports.map(m => ({
    name: `${m.employee?.firstName?.[0]}. ${m.employee?.lastName}`,
    'Leave Days': m.leaves?.totalDays || 0,
    Pending: m.leaves?.pending || 0
  }))

  const expenseChartData = memberReports.filter(m => m.expenses?.totalAmount > 0).map(m => ({
    name: `${m.employee?.firstName?.[0]}. ${m.employee?.lastName}`,
    Amount: m.expenses?.totalAmount || 0,
    Claims: m.expenses?.total || 0
  }))

  const performanceData = memberReports.filter(m => m.performance?.overallRating)

  const getRatingColor = (val) => {
    if (val >= 4) return 'text-green-600'
    if (val >= 3) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getRatingBg = (val) => {
    if (val >= 4) return 'bg-green-500'
    if (val >= 3) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  return (
    <div className="space-y-6">
      {/* Header + Month Nav */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Team Reports</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Comprehensive team analytics and insights</p>
        </div>
        <div className="flex items-center gap-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2">
          <button onClick={() => navigate('prev')} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
            <HiOutlineChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-medium text-gray-900 dark:text-white min-w-[120px] text-center">
            {fullMonths[month - 1]} {year}
          </span>
          <button onClick={() => navigate('next')} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
            <HiOutlineChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {[
          { label: 'Team Size', value: totals.teamSize, icon: HiOutlineUserGroup, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Attendance %', value: `${totals.avgAttendanceRate || 0}%`, icon: HiOutlineCalendar, color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
          { label: 'Avg Hours', value: totals.avgWorkHours || 0, icon: HiOutlineClock, color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20' },
          { label: 'Leave Days', value: totals.totalLeaveDays || 0, icon: HiOutlineCalendar, color: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20' },
          { label: 'Expenses', value: `₹${(totals.totalExpenses || 0).toLocaleString()}`, icon: HiOutlineCash, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20' },
          { label: 'Pending', value: (totals.pendingLeaves || 0) + (totals.pendingExpenses || 0), icon: HiOutlineTrendingUp, color: 'text-red-600 bg-red-50 dark:bg-red-900/20' }
        ].map((card, i) => (
          <div key={i} className="card p-4">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-2 ${card.color}`}>
              <card.icon className="w-5 h-5" />
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{card.label}</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-gray-200 dark:border-gray-700">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all
              ${activeTab === tab.key
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}>
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Attendance Distribution Pie */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card p-5">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Attendance Distribution</h3>
              {attendancePieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={attendancePieData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                      {attendancePieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-gray-500 py-10">No attendance data</p>}
            </div>

            {/* Team Attendance Bar */}
            <div className="card p-5">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Member-wise Attendance</h3>
              {attendanceChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={attendanceChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Present" fill="#10b981" />
                    <Bar dataKey="Absent" fill="#ef4444" />
                    <Bar dataKey="Late" fill="#f59e0b" />
                    <Bar dataKey="WFH" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-gray-500 py-10">No data</p>}
            </div>
          </div>

          {/* Member Summary Table */}
          <div className="card">
            <div className="p-5 border-b border-gray-200 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white">Team Member Summary</h3>
            </div>
            <div className="table-container">
              <table className="min-w-full">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700/50">
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Employee</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Present</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Absent</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Late</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">WFH</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Avg Hrs</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Leaves</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Expenses</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {memberReports.map(m => (
                    <tr key={m.employee?._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 text-xs font-semibold">
                            {m.employee?.firstName?.[0]}{m.employee?.lastName?.[0]}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">{m.employee?.firstName} {m.employee?.lastName}</p>
                            <p className="text-xs text-gray-500">{m.employee?.designation}</p>
                          </div>
                        </div>
                      </td>
                      <td className="text-center px-4 py-3 text-sm text-green-600 font-medium">{m.attendance?.present}</td>
                      <td className="text-center px-4 py-3 text-sm text-red-600 font-medium">{m.attendance?.absent}</td>
                      <td className="text-center px-4 py-3 text-sm text-yellow-600 font-medium">{m.attendance?.late}</td>
                      <td className="text-center px-4 py-3 text-sm text-blue-600 font-medium">{m.attendance?.wfh}</td>
                      <td className="text-center px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{m.attendance?.avgHours}h</td>
                      <td className="text-center px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{m.leaves?.totalDays || 0}d</td>
                      <td className="text-center px-4 py-3 text-sm text-gray-700 dark:text-gray-300">₹{(m.expenses?.totalAmount || 0).toLocaleString()}</td>
                      <td className="text-center px-4 py-3">
                        {m.performance ? (
                          <span className={`text-sm font-bold ${getRatingColor(m.performance.overallRating)}`}>
                            {m.performance.overallRating?.toFixed(1)}
                          </span>
                        ) : <span className="text-xs text-gray-400">-</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="space-y-6">
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Attendance Breakdown by Member</h3>
            {attendanceChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={attendanceChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Present" stackId="a" fill="#10b981" />
                  <Bar dataKey="Absent" stackId="a" fill="#ef4444" />
                  <Bar dataKey="Late" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="WFH" stackId="a" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-center text-gray-500 py-10">No attendance data available</p>}
          </div>

          {/* Detailed cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {memberReports.map(m => (
              <div key={m.employee?._id} className="card p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 text-sm font-semibold">
                    {m.employee?.firstName?.[0]}{m.employee?.lastName?.[0]}
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white text-sm">{m.employee?.firstName} {m.employee?.lastName}</h4>
                    <p className="text-xs text-gray-500">{m.employee?.designation}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">Present:</span><span className="text-green-600 font-medium">{m.attendance?.present}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Absent:</span><span className="text-red-600 font-medium">{m.attendance?.absent}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Late:</span><span className="text-yellow-600 font-medium">{m.attendance?.late}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">WFH:</span><span className="text-blue-600 font-medium">{m.attendance?.wfh}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Total Hrs:</span><span className="font-medium">{m.attendance?.totalHours}h</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Avg Hrs:</span><span className="font-medium">{m.attendance?.avgHours}h</span></div>
                  <div className="flex justify-between col-span-2"><span className="text-gray-500">Overtime:</span><span className="text-purple-600 font-medium">{m.attendance?.overtime}h</span></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'leaves' && (
        <div className="space-y-6">
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Leave Usage by Member</h3>
            {leaveChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={leaveChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Leave Days" fill="#f59e0b" />
                  <Bar dataKey="Pending" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-center text-gray-500 py-10">No leave data</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {memberReports.map(m => (
              <div key={m.employee?._id} className="card p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-900/20 flex items-center justify-center text-orange-600 text-sm font-semibold">
                    {m.employee?.firstName?.[0]}{m.employee?.lastName?.[0]}
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white text-sm">{m.employee?.firstName} {m.employee?.lastName}</h4>
                    <p className="text-xs text-gray-500">{m.employee?.designation}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">Total:</span><span className="font-medium">{m.leaves?.total || 0}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Approved:</span><span className="text-green-600 font-medium">{m.leaves?.approved || 0}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Pending:</span><span className="text-yellow-600 font-medium">{m.leaves?.pending || 0}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Days Used:</span><span className="text-orange-600 font-medium">{m.leaves?.totalDays || 0}</span></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'expenses' && (
        <div className="space-y-6">
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Expense Claims by Member</h3>
            {expenseChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={expenseChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis />
                  <Tooltip formatter={(value, name) => name === 'Amount' ? `₹${value.toLocaleString()}` : value} />
                  <Legend />
                  <Bar dataKey="Amount" fill="#10b981" />
                  <Bar dataKey="Claims" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-center text-gray-500 py-10">No expense data for this period</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {memberReports.filter(m => m.expenses?.total > 0).map(m => (
              <div key={m.employee?._id} className="card p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/20 flex items-center justify-center text-emerald-600 text-sm font-semibold">
                    {m.employee?.firstName?.[0]}{m.employee?.lastName?.[0]}
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white text-sm">{m.employee?.firstName} {m.employee?.lastName}</h4>
                    <p className="text-xs text-gray-500">{m.employee?.designation}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">Claims:</span><span className="font-medium">{m.expenses?.total}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Total:</span><span className="text-emerald-600 font-medium">₹{(m.expenses?.totalAmount || 0).toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Pending:</span><span className="text-yellow-600 font-medium">{m.expenses?.pending}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Approved:</span><span className="text-green-600 font-medium">{m.expenses?.approved}</span></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'performance' && (
        <div className="space-y-6">
          {performanceData.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {performanceData.map(m => (
                  <div key={m.employee?._id} className="card p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold ${getRatingBg(m.performance.overallRating)}`}>
                        {m.performance.overallRating?.toFixed(1)}
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white">{m.employee?.firstName} {m.employee?.lastName}</h4>
                        <p className="text-xs text-gray-500">{m.employee?.designation}</p>
                        <span className={`text-xs ${m.performance.status === 'submitted' ? 'text-green-600' : 'text-yellow-600'}`}>
                          {m.performance.status} • {m.performance.period}
                        </span>
                      </div>
                    </div>
                    {/* Mini rating bar */}
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div className={`h-2 rounded-full ${getRatingBg(m.performance.overallRating)}`}
                        style={{ width: `${(m.performance.overallRating / 5) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="card p-12 text-center">
              <HiOutlineStar className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">No Performance Data</h3>
              <p className="text-gray-500 mt-1">No performance reviews submitted for {year} yet.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
