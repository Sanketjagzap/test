import { useState, useEffect } from 'react'
import api from '../../utils/api'
import {
  HiOutlineUsers, HiOutlineClipboardCheck, HiOutlineCalendar,
  HiOutlineCurrencyRupee, HiOutlineRefresh, HiOutlineDownload
} from 'react-icons/hi'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

const reportTypes = [
  { id: 'headcount', name: 'Headcount', icon: HiOutlineUsers, color: 'text-blue-600 bg-blue-50 border-blue-200' },
  { id: 'attendance', name: 'Attendance', icon: HiOutlineClipboardCheck, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  { id: 'leave', name: 'Leave', icon: HiOutlineCalendar, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  { id: 'payroll', name: 'Payroll', icon: HiOutlineCurrencyRupee, color: 'text-violet-600 bg-violet-50 border-violet-200' },
]

export default function HRReports() {
  const [activeReport, setActiveReport] = useState('headcount')
  const [reportData, setReportData] = useState({ summary: {}, data: [] })
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  })

  useEffect(() => { fetchReport() }, [activeReport, filters])

  const fetchReport = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filters.month) params.append('month', filters.month)
      if (filters.year) params.append('year', filters.year)
      const { data } = await api.get(`/hr/reports/${activeReport}?${params.toString()}`)
      setReportData(data)
    } catch (error) {
      setReportData({ summary: {}, data: [] })
    }
    setLoading(false)
  }

  const formatCurrency = (amount) => `₹${(amount || 0).toLocaleString('en-IN')}`

  const renderSummaryCards = () => {
    const s = reportData.summary || {}
    switch (activeReport) {
      case 'headcount':
        return (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="card p-4 border-l-4 border-blue-500"><p className="text-xs text-gray-500">Total</p><p className="text-2xl font-bold">{s.total || 0}</p></div>
            <div className="card p-4 border-l-4 border-green-500"><p className="text-xs text-gray-500">Active</p><p className="text-2xl font-bold text-green-600">{s.active || 0}</p></div>
            <div className="card p-4 border-l-4 border-amber-500"><p className="text-xs text-gray-500">Probation</p><p className="text-2xl font-bold text-amber-600">{s.probation || 0}</p></div>
            <div className="card p-4 border-l-4 border-orange-500"><p className="text-xs text-gray-500">On Notice</p><p className="text-2xl font-bold text-orange-600">{s.onNotice || 0}</p></div>
            <div className="card p-4 border-l-4 border-red-500"><p className="text-xs text-gray-500">Exited</p><p className="text-2xl font-bold text-red-600">{s.exited || 0}</p></div>
          </div>
        )
      case 'attendance':
        return (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="card p-4 border-l-4 border-blue-500"><p className="text-xs text-gray-500">Total Records</p><p className="text-2xl font-bold">{s.total || 0}</p></div>
            <div className="card p-4 border-l-4 border-green-500"><p className="text-xs text-gray-500">Present Days</p><p className="text-2xl font-bold text-green-600">{s.presentDays || 0}</p></div>
            <div className="card p-4 border-l-4 border-amber-500"><p className="text-xs text-gray-500">Late Days</p><p className="text-2xl font-bold text-amber-600">{s.lateDays || 0}</p></div>
            <div className="card p-4 border-l-4 border-red-500"><p className="text-xs text-gray-500">Absent Days</p><p className="text-2xl font-bold text-red-600">{s.absentDays || 0}</p></div>
          </div>
        )
      case 'leave':
        return (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="card p-4 border-l-4 border-blue-500"><p className="text-xs text-gray-500">Total</p><p className="text-2xl font-bold">{s.totalLeaves || 0}</p></div>
            <div className="card p-4 border-l-4 border-green-500"><p className="text-xs text-gray-500">Approved</p><p className="text-2xl font-bold text-green-600">{s.approved || 0}</p></div>
            <div className="card p-4 border-l-4 border-red-500"><p className="text-xs text-gray-500">Rejected</p><p className="text-2xl font-bold text-red-600">{s.rejected || 0}</p></div>
            <div className="card p-4 border-l-4 border-amber-500"><p className="text-xs text-gray-500">Pending</p><p className="text-2xl font-bold text-amber-600">{s.pending || 0}</p></div>
          </div>
        )
      case 'payroll':
        return (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="card p-4 border-l-4 border-blue-500"><p className="text-xs text-gray-500">Employees</p><p className="text-2xl font-bold">{s.employeeCount || 0}</p></div>
            <div className="card p-4 border-l-4 border-green-500"><p className="text-xs text-gray-500">Total Gross</p><p className="text-2xl font-bold text-green-600">{formatCurrency(s.totalGross)}</p></div>
            <div className="card p-4 border-l-4 border-red-500"><p className="text-xs text-gray-500">Total Deductions</p><p className="text-2xl font-bold text-red-600">{formatCurrency(s.totalDeductions)}</p></div>
            <div className="card p-4 border-l-4 border-violet-500"><p className="text-xs text-gray-500">Net Payable</p><p className="text-2xl font-bold text-violet-600">{formatCurrency(s.totalNet)}</p></div>
          </div>
        )
      default:
        return null
    }
  }

  const renderChart = () => {
    const chartData = reportData.data || []
    if (chartData.length === 0) return <p className="text-center text-gray-400 py-10">No data available for chart</p>

    if (activeReport === 'headcount') {
      return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <h4 className="font-semibold text-gray-800 mb-4">Department Distribution</h4>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2} dataKey="count" nameKey="name" label={({ name, count }) => `${name}: ${count}`}>
                  {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="card p-6">
            <h4 className="font-semibold text-gray-800 mb-4">Headcount by Department</h4>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )
    }

    if (activeReport === 'attendance') {
      return (
        <div className="card p-6">
          <h4 className="font-semibold text-gray-800 mb-4">Daily Attendance Breakdown</h4>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="present" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="late" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="absent" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )
    }

    if (activeReport === 'leave') {
      return (
        <div className="card p-6">
          <h4 className="font-semibold text-gray-800 mb-4">Leave Distribution by Type</h4>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2} dataKey="count" nameKey="_id" label={({ _id, count }) => `${_id}: ${count}`}>
                {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )
    }

    if (activeReport === 'payroll') {
      return (
        <div className="card p-6">
          <h4 className="font-semibold text-gray-800 mb-4">Department-wise Salary Distribution</h4>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Legend />
              <Bar dataKey="gross" fill="#10b981" name="Gross" radius={[4, 4, 0, 0]} />
              <Bar dataKey="net" fill="#3b82f6" name="Net" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )
    }

    return null
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">HR Reports</h1>
          <p className="text-gray-500 mt-1">View and analyze HR metrics</p>
        </div>
        <button onClick={fetchReport} className="btn btn-secondary flex items-center gap-2">
          <HiOutlineRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Report Type Tabs */}
      <div className="flex flex-wrap gap-3">
        {reportTypes.map((type) => (
          <button
            key={type.id}
            onClick={() => setActiveReport(type.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all text-sm font-medium ${
              activeReport === type.id
                ? `${type.color} border-current shadow-sm`
                : 'text-gray-500 bg-white border-gray-200 hover:bg-gray-50'
            }`}
          >
            <type.icon className="w-4 h-4" />
            {type.name}
          </button>
        ))}
      </div>

      {/* Filters for attendance/payroll */}
      {(activeReport === 'attendance' || activeReport === 'payroll') && (
        <div className="card p-4 flex items-center gap-4">
          <select value={filters.month} onChange={(e) => setFilters({ ...filters, month: parseInt(e.target.value) })} className="input w-auto">
            {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
              <option key={i + 1} value={i + 1}>{m}</option>
            ))}
          </select>
          <select value={filters.year} onChange={(e) => setFilters({ ...filters, year: parseInt(e.target.value) })} className="input w-auto">
            {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          {renderSummaryCards()}

          {/* Charts */}
          {renderChart()}

          {/* Data Table */}
          {reportData.data?.length > 0 && (
            <div className="card overflow-hidden">
              <div className="p-4 border-b bg-gray-50">
                <h4 className="font-semibold text-gray-800">Detailed Data</h4>
              </div>
              <div className="table-container">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      {Object.keys(reportData.data[0]).filter(k => k !== '_id').map(key => (
                        <th key={key} className="text-left p-3 text-sm font-semibold text-gray-600 capitalize">{key.replace(/([A-Z])/g, ' $1')}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.data.map((row, idx) => (
                      <tr key={idx} className="border-b hover:bg-gray-50">
                        {Object.entries(row).filter(([k]) => k !== '_id').map(([key, value], i) => (
                          <td key={i} className="p-3 text-sm text-gray-700">
                            {typeof value === 'number' && (key.toLowerCase().includes('gross') || key.toLowerCase().includes('net') || key.toLowerCase().includes('salary'))
                              ? formatCurrency(value)
                              : String(value)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
