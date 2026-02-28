import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import { 
  HiOutlineClipboardCheck, HiOutlineClock, HiOutlineCalendar,
  HiOutlineUserCircle, HiOutlineDownload, HiOutlineRefresh
} from 'react-icons/hi'

export default function Attendance() {
  const [todayStats, setTodayStats] = useState({ present: 0, absent: 0, late: 0, onLeave: 0, totalEmployees: 0 })
  const [attendanceRecords, setAttendanceRecords] = useState([])
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('today') // today, monthly

  useEffect(() => {
    fetchAttendanceData()
  }, [selectedDate])

  const fetchAttendanceData = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/attendance/today')
      setTodayStats(data)
      setAttendanceRecords(data.records || [])
    } catch (error) {
      setTodayStats({ totalEmployees: 0, present: 0, late: 0, absent: 0, onLeave: 0, wfh: 0 })
      setAttendanceRecords([])
    }
    setLoading(false)
  }

  const handleClockIn = async (employeeId) => {
    try {
      await api.post('/attendance/clock-in', { employeeId })
      toast.success('Clock in successful')
      fetchAttendanceData()
    } catch (error) {
      // Error handled by interceptor
    }
  }

  const handleClockOut = async (employeeId) => {
    try {
      await api.post('/attendance/clock-out', { employeeId })
      toast.success('Clock out successful')
      fetchAttendanceData()
    } catch (error) {
      // Error handled by interceptor
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      'present': 'badge-success',
      'late': 'badge-warning',
      'absent': 'badge-danger',
      'on-leave': 'badge-info',
      'wfh': 'badge-info',
      'half-day': 'badge-warning'
    }
    return badges[status] || 'badge-gray'
  }

  const formatTime = (dateStr) => {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }

  const statCards = [
    { label: 'Present', value: todayStats.present, color: 'bg-green-500', bgLight: 'bg-green-50', textColor: 'text-green-700' },
    { label: 'Late', value: todayStats.late, color: 'bg-yellow-500', bgLight: 'bg-yellow-50', textColor: 'text-yellow-700' },
    { label: 'Absent', value: todayStats.absent, color: 'bg-red-500', bgLight: 'bg-red-50', textColor: 'text-red-700' },
    { label: 'On Leave', value: todayStats.onLeave, color: 'bg-blue-500', bgLight: 'bg-blue-50', textColor: 'text-blue-700' },
  ]

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Attendance</h1>
          <p className="text-gray-500">Track and manage employee attendance</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="input w-auto"
          />
          <button onClick={fetchAttendanceData} className="btn btn-secondary">
            <HiOutlineRefresh className="w-5 h-5" />
          </button>
          <button className="btn btn-primary">
            <HiOutlineDownload className="w-5 h-5" />
            Export
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <div key={index} className={`${stat.bgLight} rounded-xl p-4`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${stat.textColor}`}>{stat.label}</p>
                <p className={`text-3xl font-bold ${stat.textColor}`}>{stat.value}</p>
              </div>
              <div className={`w-12 h-12 ${stat.color} rounded-full flex items-center justify-center`}>
                <HiOutlineClipboardCheck className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="mt-2">
              <div className="w-full bg-white/50 rounded-full h-2">
                <div 
                  className={`${stat.color} h-2 rounded-full`} 
                  style={{ width: `${(stat.value / todayStats.totalEmployees) * 100}%` }}
                ></div>
              </div>
              <p className="text-xs mt-1 text-gray-600">{Math.round((stat.value / todayStats.totalEmployees) * 100)}% of total</p>
            </div>
          </div>
        ))}
      </div>

      {/* Attendance table */}
      <div className="card p-0">
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">Today's Attendance - {new Date(selectedDate).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</h3>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Work Hours</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {attendanceRecords.map((record) => (
                  <tr key={record._id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                          <HiOutlineUserCircle className="w-6 h-6 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{record.employee.firstName} {record.employee.lastName}</p>
                          <p className="text-xs text-gray-500">{record.employee.employeeCode}</p>
                        </div>
                      </div>
                    </td>
                    <td>{record.employee.department?.name || '-'}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <HiOutlineClock className="w-4 h-4 text-gray-400" />
                        <span className={record.lateMinutes > 0 ? 'text-orange-600' : ''}>{formatTime(record.checkIn)}</span>
                        {record.lateMinutes > 0 && <span className="text-xs text-orange-500">+{record.lateMinutes}min</span>}
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <HiOutlineClock className="w-4 h-4 text-gray-400" />
                        {formatTime(record.checkOut)}
                      </div>
                    </td>
                    <td>
                      <span className={record.workHours >= 9 ? 'text-green-600 font-medium' : 'text-gray-600'}>
                        {record.workHours > 0 ? `${record.workHours.toFixed(1)}h` : '-'}
                      </span>
                    </td>
                    <td><span className={`badge ${getStatusBadge(record.status)}`}>{record.status}</span></td>
                    <td>
                      <div className="flex items-center gap-2">
                        {!record.checkIn && record.status !== 'on-leave' && (
                          <button 
                            onClick={() => handleClockIn(record.employee._id)} 
                            className="btn btn-success py-1 px-3 text-sm"
                          >
                            Clock In
                          </button>
                        )}
                        {record.checkIn && !record.checkOut && (
                          <button 
                            onClick={() => handleClockOut(record.employee._id)} 
                            className="btn btn-danger py-1 px-3 text-sm"
                          >
                            Clock Out
                          </button>
                        )}
                      </div>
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
