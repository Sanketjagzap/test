import { useState, useEffect } from 'react'
import api from '../../utils/api'
import {
  HiOutlineClipboardCheck, HiOutlineChevronLeft, HiOutlineChevronRight,
  HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineClock,
  HiOutlineCalendar, HiOutlineHome, HiOutlineExclamation, HiOutlineUsers
} from 'react-icons/hi'

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export default function TeamAttendance() {
  const [records, setRecords] = useState([])
  const [teamMembers, setTeamMembers] = useState([])
  const [summary, setSummary] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [viewMode, setViewMode] = useState('date') // 'date' or 'month'
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [teamSummary, setTeamSummary] = useState(null)

  useEffect(() => {
    fetchAttendance()
  }, [viewMode, selectedDate, selectedMonth, selectedYear])

  const fetchAttendance = async () => {
    try {
      setLoading(true)
      let params = {}
      if (viewMode === 'date') {
        params.date = selectedDate
      } else {
        params.month = selectedMonth
        params.year = selectedYear
      }
      const { data } = await api.get('/manager/team-attendance', { params })
      setRecords(data.records || [])
      setTeamMembers(data.teamMembers || [])
      setSummary(data.summary || {})
      setError(null)

      // Also fetch team summary for month view
      if (viewMode === 'month') {
        try {
          const { data: summaryData } = await api.get('/manager/team-summary', {
            params: { month: selectedMonth, year: selectedYear }
          })
          setTeamSummary(summaryData)
        } catch (e) {
          setTeamSummary(null)
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance')
    } finally {
      setLoading(false)
    }
  }

  const navigateDate = (direction) => {
    const d = new Date(selectedDate)
    d.setDate(d.getDate() + direction)
    setSelectedDate(d.toISOString().split('T')[0])
  }

  const navigateMonth = (direction) => {
    let m = selectedMonth + direction
    let y = selectedYear
    if (m < 1) { m = 12; y-- }
    if (m > 12) { m = 1; y++ }
    setSelectedMonth(m)
    setSelectedYear(y)
  }

  const getStatusBadge = (status) => {
    const statusMap = {
      present: { label: 'Present', color: 'bg-green-100 text-green-700' },
      late: { label: 'Late', color: 'bg-yellow-100 text-yellow-700' },
      absent: { label: 'Absent', color: 'bg-red-100 text-red-700' },
      'on-leave': { label: 'On Leave', color: 'bg-purple-100 text-purple-700' },
      wfh: { label: 'WFH', color: 'bg-blue-100 text-blue-700' },
      'half-day': { label: 'Half Day', color: 'bg-orange-100 text-orange-700' }
    }
    return statusMap[status] || { label: status, color: 'bg-gray-100 text-gray-700' }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
        <HiOutlineExclamation className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <p className="text-red-600">{error}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Team Attendance</h1>
          <p className="text-gray-500">{teamMembers.length} team members</p>
        </div>
        <div className="flex items-center gap-3">
          {/* View mode toggle */}
          <div className="flex bg-gray-100 rounded-xl p-1">
            <button
              onClick={() => setViewMode('date')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${viewMode === 'date' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Daily
            </button>
            <button
              onClick={() => setViewMode('month')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${viewMode === 'month' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Monthly
            </button>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <div className="flex items-center justify-between">
          <button onClick={() => viewMode === 'date' ? navigateDate(-1) : navigateMonth(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <HiOutlineChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          {viewMode === 'date' ? (
            <div className="text-center">
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="text-lg font-semibold text-gray-800 border-0 focus:outline-none text-center cursor-pointer"
              />
            </div>
          ) : (
            <div className="text-center">
              <p className="text-lg font-semibold text-gray-800">
                {months[selectedMonth - 1]} {selectedYear}
              </p>
            </div>
          )}
          <button onClick={() => viewMode === 'date' ? navigateDate(1) : navigateMonth(1)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <HiOutlineChevronRight className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-center">
          <p className="text-xl font-bold text-gray-800">{summary.totalRecords || 0}</p>
          <p className="text-xs text-gray-500">Total Records</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-center">
          <p className="text-xl font-bold text-green-600">{summary.present || 0}</p>
          <p className="text-xs text-gray-500">Present</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-center">
          <p className="text-xl font-bold text-red-600">{summary.absent || 0}</p>
          <p className="text-xs text-gray-500">Absent</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-center">
          <p className="text-xl font-bold text-yellow-600">{summary.late || 0}</p>
          <p className="text-xs text-gray-500">Late</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-center">
          <p className="text-xl font-bold text-purple-600">{summary.onLeave || 0}</p>
          <p className="text-xs text-gray-500">On Leave</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-center">
          <p className="text-xl font-bold text-blue-600">{summary.wfh || 0}</p>
          <p className="text-xs text-gray-500">WFH</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-center">
          <p className="text-xl font-bold text-orange-600">{summary.halfDay || 0}</p>
          <p className="text-xs text-gray-500">Half Day</p>
        </div>
      </div>

      {/* Monthly Team Summary */}
      {viewMode === 'month' && teamSummary?.memberSummaries && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800 flex items-center gap-2">
              <HiOutlineUsers className="w-5 h-5 text-indigo-500" />
              Member-wise Summary — {months[selectedMonth - 1]} {selectedYear}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Employee</th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-green-600 uppercase">Present</th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-red-600 uppercase">Absent</th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-yellow-600 uppercase">Late</th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-purple-600 uppercase">Leave</th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-blue-600 uppercase">WFH</th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500 uppercase">Hours</th>
                  <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500 uppercase">OT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {teamSummary.memberSummaries.map(ms => (
                  <tr key={ms.employee._id} className="hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg flex items-center justify-center">
                          <span className="text-xs font-bold text-white">
                            {ms.employee.firstName?.charAt(0)}{ms.employee.lastName?.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-800">{ms.employee.firstName} {ms.employee.lastName}</p>
                          <p className="text-xs text-gray-400">{ms.employee.employeeCode}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-center px-3 py-3 text-sm font-medium text-green-600">{ms.present}</td>
                    <td className="text-center px-3 py-3 text-sm font-medium text-red-600">{ms.absent}</td>
                    <td className="text-center px-3 py-3 text-sm font-medium text-yellow-600">{ms.late}</td>
                    <td className="text-center px-3 py-3 text-sm font-medium text-purple-600">{ms.onLeave}</td>
                    <td className="text-center px-3 py-3 text-sm font-medium text-blue-600">{ms.wfh}</td>
                    <td className="text-center px-3 py-3 text-sm text-gray-600">{ms.totalWorkHours}h</td>
                    <td className="text-center px-3 py-3 text-sm text-gray-600">{ms.totalOvertime}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Attendance Records Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800 flex items-center gap-2">
            <HiOutlineClipboardCheck className="w-5 h-5 text-green-500" />
            {viewMode === 'date' ? 'Daily' : 'Monthly'} Attendance Records
          </h3>
        </div>
        {records.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <HiOutlineClipboardCheck className="w-12 h-12 mx-auto mb-3" />
            <p>No attendance records found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Employee</th>
                  {viewMode === 'month' && (
                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Date</th>
                  )}
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Clock In</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Clock Out</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Work Hours</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Late (min)</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">OT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {records.map(att => {
                  const badge = getStatusBadge(att.status)
                  return (
                    <tr key={att._id} className="hover:bg-gray-50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg flex items-center justify-center">
                            <span className="text-xs font-bold text-white">
                              {att.employee?.firstName?.charAt(0)}{att.employee?.lastName?.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-800">{att.employee?.firstName} {att.employee?.lastName}</p>
                            <p className="text-xs text-gray-400">{att.employee?.employeeCode}</p>
                          </div>
                        </div>
                      </td>
                      {viewMode === 'month' && (
                        <td className="px-5 py-3 text-sm text-gray-600">
                          {new Date(att.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', weekday: 'short' })}
                        </td>
                      )}
                      <td className="px-5 py-3 text-sm text-gray-600">
                        {att.checkIn ? new Date(att.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-'}
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-600">
                        {att.checkOut ? new Date(att.checkOut).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-'}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-1 text-xs font-medium rounded-lg ${badge.color}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-600">{att.workHours || '-'}h</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{att.lateMinutes || '-'}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{att.overtime || '-'}h</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
