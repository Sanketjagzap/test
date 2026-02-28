import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import {
  HiOutlineClipboardCheck, HiOutlineClock, HiOutlineCalendar,
  HiOutlineUserCircle, HiOutlineRefresh, HiOutlineDownload,
  HiOutlineUsers, HiOutlineExclamationCircle
} from 'react-icons/hi'

export default function HRAttendance() {
  const [records, setRecords] = useState([])
  const [stats, setStats] = useState({ totalEmployees: 0, present: 0, late: 0, absent: 0, onLeave: 0 })
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(true)
  const [departments, setDepartments] = useState([])
  const [deptFilter, setDeptFilter] = useState('')

  useEffect(() => { fetchAttendance(); fetchDepartments() }, [selectedDate, deptFilter])

  const fetchAttendance = async () => {
    try {
      const { data } = await api.get(`/hr/attendance?date=${selectedDate}&department=${deptFilter}`)
      setRecords(data.records || [])
      setStats(data.stats || { totalEmployees: 0, present: 0, late: 0, absent: 0, onLeave: 0 })
    } catch (error) {
      setRecords([])
    }
    setLoading(false)
  }

  const fetchDepartments = async () => {
    try {
      const { data } = await api.get('/hr/departments')
      setDepartments(data || [])
    } catch (error) {}
  }

  const getStatusBadge = (status) => {
    const badges = {
      'present': 'bg-green-100 text-green-700',
      'late': 'bg-amber-100 text-amber-700',
      'absent': 'bg-red-100 text-red-700',
      'half-day': 'bg-orange-100 text-orange-700',
      'wfh': 'bg-blue-100 text-blue-700',
      'on-leave': 'bg-violet-100 text-violet-700'
    }
    return badges[status] || 'bg-gray-100 text-gray-600'
  }

  const formatTime = (dateStr) => {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }

  const statCards = [
    { label: 'Total Employees', value: stats.totalEmployees, icon: HiOutlineUsers, color: 'bg-blue-500' },
    { label: 'Present', value: stats.present, icon: HiOutlineClipboardCheck, color: 'bg-emerald-500' },
    { label: 'Late', value: stats.late, icon: HiOutlineClock, color: 'bg-amber-500' },
    { label: 'Absent', value: stats.absent, icon: HiOutlineExclamationCircle, color: 'bg-red-500' },
    { label: 'On Leave', value: stats.onLeave, icon: HiOutlineCalendar, color: 'bg-violet-500' },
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Attendance Management</h1>
          <p className="text-gray-500 mt-1">Track and manage employee attendance</p>
        </div>
        <button onClick={fetchAttendance} className="btn btn-secondary flex items-center gap-2">
          <HiOutlineRefresh className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {statCards.map((card, idx) => (
          <div key={idx} className="card p-4 flex items-center gap-3">
            <div className={`${card.color} p-2.5 rounded-xl text-white`}>
              <card.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-gray-500">{card.label}</p>
              <p className="text-xl font-bold text-gray-800">{card.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-col sm:flex-row gap-4">
        <div className="flex items-center gap-2 flex-1">
          <HiOutlineCalendar className="w-5 h-5 text-gray-400" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="input"
          />
        </div>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="input w-auto">
          <option value="">All Departments</option>
          {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
        </select>
      </div>

      {/* Attendance Table */}
      <div className="card overflow-hidden">
        <div className="table-container">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Employee</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Department</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Clock In</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Clock Out</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Working Hours</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody>
              {records.length > 0 ? records.map((record) => {
                const workMs = record.clockIn && record.clockOut ? new Date(record.clockOut) - new Date(record.clockIn) : 0
                const workHrs = workMs > 0 ? `${Math.floor(workMs / 3600000)}h ${Math.floor((workMs % 3600000) / 60000)}m` : '-'
                return (
                  <tr key={record._id} className="border-b hover:bg-gray-50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center">
                          <span className="text-primary-700 font-semibold text-xs">{record.employee?.firstName?.[0]}{record.employee?.lastName?.[0]}</span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-800 text-sm">{record.employee?.firstName} {record.employee?.lastName}</p>
                          <p className="text-xs text-gray-500">{record.employee?.employeeCode}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-gray-600">{record.employee?.department?.name || '-'}</td>
                    <td className="p-4 text-sm text-gray-600 font-medium">{formatTime(record.clockIn)}</td>
                    <td className="p-4 text-sm text-gray-600 font-medium">{formatTime(record.clockOut)}</td>
                    <td className="p-4 text-sm font-semibold text-gray-800">{workHrs}</td>
                    <td className="p-4">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${getStatusBadge(record.status)}`}>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                )
              }) : (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-400">No attendance records for this date</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
