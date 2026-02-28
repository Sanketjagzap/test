import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import {
  HiOutlineClipboardCheck, HiOutlineClock, HiOutlineCalendar,
  HiOutlinePlay, HiOutlineStop, HiOutlineCheckCircle,
  HiOutlineChevronLeft, HiOutlineChevronRight
} from 'react-icons/hi'

export default function MyAttendance() {
  const [loading, setLoading] = useState(true)
  const [records, setRecords] = useState([])
  const [summary, setSummary] = useState(null)
  const [todayAttendance, setTodayAttendance] = useState(null)
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [clockingIn, setClockingIn] = useState(false)
  const [clockingOut, setClockingOut] = useState(false)

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  useEffect(() => {
    fetchAttendance()
  }, [month, year])

  useEffect(() => {
    fetchTodayStatus()
  }, [])

  const fetchTodayStatus = async () => {
    try {
      const { data } = await api.get('/employee-self/dashboard')
      setTodayAttendance(data.todayAttendance)
    } catch (error) {
      console.error('Failed to fetch today status')
    }
  }

  const fetchAttendance = async () => {
    try {
      setLoading(true)
      const { data } = await api.get(`/employee-self/attendance?month=${month}&year=${year}`)
      setRecords(data.records || [])
      setSummary(data.summary || null)
    } catch (error) {
      console.error('Failed to fetch attendance')
    } finally {
      setLoading(false)
    }
  }

  const handleClockIn = async () => {
    try {
      setClockingIn(true)
      const { data } = await api.post('/employee-self/clock-in')
      toast.success('Clocked in successfully!')
      setTodayAttendance(data)
      fetchAttendance()
    } catch (error) {
      // Error handled by interceptor
    } finally {
      setClockingIn(false)
    }
  }

  const handleClockOut = async () => {
    try {
      setClockingOut(true)
      const { data } = await api.post('/employee-self/clock-out')
      toast.success('Clocked out successfully!')
      setTodayAttendance(data)
      fetchAttendance()
    } catch (error) {
      // Error handled by interceptor
    } finally {
      setClockingOut(false)
    }
  }

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }

  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear(y => y + 1) }
    else setMonth(m => m + 1)
  }

  const formatTime = (dateStr) => {
    if (!dateStr) return '--:--'
    return new Date(dateStr).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }

  const getStatusBadge = (status) => {
    const styles = {
      'present': 'bg-green-100 text-green-700',
      'late': 'bg-yellow-100 text-yellow-700',
      'absent': 'bg-red-100 text-red-700',
      'half-day': 'bg-orange-100 text-orange-700',
      'on-leave': 'bg-blue-100 text-blue-700',
      'wfh': 'bg-purple-100 text-purple-700'
    }
    return styles[status] || 'bg-gray-100 text-gray-700'
  }

  const isClockedIn = todayAttendance?.checkIn && !todayAttendance?.checkOut
  const isClockedOut = todayAttendance?.checkOut

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Attendance</h1>
          <p className="text-gray-500 mt-1">Track your daily attendance and work hours</p>
        </div>
      </div>

      {/* Clock In/Out Card */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <HiOutlineClock className="w-5 h-5 text-primary-600" />
          Today's Punch
        </h2>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-8">
            <div>
              <p className="text-sm text-gray-500">Clock In</p>
              <p className="text-xl font-bold text-gray-800">{formatTime(todayAttendance?.checkIn)}</p>
            </div>
            <div className="h-10 w-px bg-gray-200"></div>
            <div>
              <p className="text-sm text-gray-500">Clock Out</p>
              <p className="text-xl font-bold text-gray-800">{formatTime(todayAttendance?.checkOut)}</p>
            </div>
            <div className="h-10 w-px bg-gray-200"></div>
            <div>
              <p className="text-sm text-gray-500">Work Hours</p>
              <p className="text-xl font-bold text-gray-800">{todayAttendance?.workHours ? `${todayAttendance.workHours} hrs` : '--'}</p>
            </div>
          </div>
          <div className="flex gap-3">
            {!todayAttendance?.checkIn && (
              <button onClick={handleClockIn} disabled={clockingIn}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50 shadow-md">
                <HiOutlinePlay className="w-5 h-5" />
                {clockingIn ? 'Clocking In...' : 'Clock In'}
              </button>
            )}
            {isClockedIn && (
              <button onClick={handleClockOut} disabled={clockingOut}
                className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 shadow-md">
                <HiOutlineStop className="w-5 h-5" />
                {clockingOut ? 'Clocking Out...' : 'Clock Out'}
              </button>
            )}
            {isClockedOut && (
              <span className="flex items-center gap-2 px-6 py-3 bg-gray-100 text-gray-600 rounded-xl">
                <HiOutlineCheckCircle className="w-5 h-5 text-green-600" />
                Day Completed
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Monthly Summary */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          <SummaryCard label="Present" value={summary.present} color="green" />
          <SummaryCard label="Absent" value={summary.absent} color="red" />
          <SummaryCard label="Late" value={summary.late} color="yellow" />
          <SummaryCard label="Half Day" value={summary.halfDay} color="orange" />
          <SummaryCard label="On Leave" value={summary.onLeave} color="blue" />
          <SummaryCard label="WFH" value={summary.wfh} color="purple" />
          <SummaryCard label="Work Hours" value={`${summary.totalWorkHours}h`} color="indigo" />
        </div>
      )}

      {/* Month Navigation & Attendance Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <HiOutlineCalendar className="w-5 h-5 text-primary-600" />
            Attendance History
          </h2>
          <div className="flex items-center gap-3">
            <button onClick={prevMonth} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <HiOutlineChevronLeft className="w-5 h-5 text-gray-600" />
            </button>
            <span className="font-medium text-gray-800 min-w-[140px] text-center">
              {months[month - 1]} {year}
            </span>
            <button onClick={nextMonth} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <HiOutlineChevronRight className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : records.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <HiOutlineClipboardCheck className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No attendance records for this month</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Date</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Day</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Clock In</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Clock Out</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Work Hours</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Overtime</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {records.map((record) => (
                  <tr key={record._id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-4 text-sm font-medium text-gray-800">
                      {new Date(record.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {new Date(record.date).toLocaleDateString('en-IN', { weekday: 'short' })}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">{formatTime(record.checkIn)}</td>
                    <td className="py-3 px-4 text-sm text-gray-600">{formatTime(record.checkOut)}</td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-800">
                      {record.workHours ? `${record.workHours} hrs` : '--'}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {record.overtime ? `${record.overtime} hrs` : '--'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getStatusBadge(record.status)}`}>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function SummaryCard({ label, value, color }) {
  const colorClasses = {
    green: 'bg-green-50 text-green-700',
    red: 'bg-red-50 text-red-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    orange: 'bg-orange-50 text-orange-700',
    blue: 'bg-blue-50 text-blue-700',
    purple: 'bg-purple-50 text-purple-700',
    indigo: 'bg-indigo-50 text-indigo-700'
  }
  return (
    <div className={`rounded-xl p-3 text-center ${colorClasses[color]}`}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs font-medium mt-1">{label}</p>
    </div>
  )
}
