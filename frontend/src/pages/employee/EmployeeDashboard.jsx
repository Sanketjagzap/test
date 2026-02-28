import { useState, useEffect } from 'react'
import api from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import {
  HiOutlineClipboardCheck, HiOutlineCalendar,
  HiOutlineCurrencyRupee, HiOutlineClock, HiOutlineCheckCircle,
  HiOutlineXCircle, HiOutlinePlay, HiOutlineStop,
  HiOutlineIdentification, HiOutlineDocumentText
} from 'react-icons/hi'

export default function EmployeeDashboard() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [dashboard, setDashboard] = useState(null)
  const [clockingIn, setClockingIn] = useState(false)
  const [clockingOut, setClockingOut] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    fetchDashboard()
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const fetchDashboard = async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/employee-self/dashboard')
      setDashboard(data)
    } catch (error) {
      console.error('Failed to fetch dashboard')
    } finally {
      setLoading(false)
    }
  }

  const handleClockIn = async () => {
    try {
      setClockingIn(true)
      await api.post('/employee-self/clock-in')
      toast.success('Clocked in successfully!')
      fetchDashboard()
    } catch (error) {
      // Error handled by interceptor
    } finally {
      setClockingIn(false)
    }
  }

  const handleClockOut = async () => {
    try {
      setClockingOut(true)
      await api.post('/employee-self/clock-out')
      toast.success('Clocked out successfully!')
      fetchDashboard()
    } catch (error) {
      // Error handled by interceptor
    } finally {
      setClockingOut(false)
    }
  }

  const formatTime = (dateStr) => {
    if (!dateStr) return '--:--'
    return new Date(dateStr).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-700'
      case 'pending': return 'bg-yellow-100 text-yellow-700'
      case 'rejected': return 'bg-red-100 text-red-700'
      case 'cancelled': return 'bg-gray-100 text-gray-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!dashboard) {
    return (
      <div className="text-center py-12">
        <HiOutlineIdentification className="w-16 h-16 mx-auto text-gray-300 mb-4" />
        <h2 className="text-xl font-semibold text-gray-600">Profile Not Linked</h2>
        <p className="text-gray-500 mt-2">Your employee profile is not linked to your account. Please contact HR.</p>
      </div>
    )
  }

  const emp = dashboard?.employee
  const todayAtt = dashboard?.todayAttendance
  const attSummary = dashboard?.attendanceSummary
  const leaveBalance = dashboard?.leaveBalance
  const recentLeaves = dashboard?.recentLeaves || []
  const latestPayslip = dashboard?.latestPayslip

  const isClockedIn = todayAtt?.checkIn && !todayAtt?.checkOut
  const isClockedOut = todayAtt?.checkOut

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-500 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center text-2xl font-bold">
              {emp?.firstName?.charAt(0)}{emp?.lastName?.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold">Welcome, {emp?.firstName}! 👋</h1>
              <p className="text-primary-100 mt-1">{emp?.designation} • {emp?.department?.name}</p>
              <p className="text-primary-200 text-sm">{emp?.employeeCode}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold font-mono">
              {currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </p>
            <p className="text-primary-200 text-sm">
              {currentTime.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
        </div>
      </div>

      {/* Clock In/Out Card */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <HiOutlineClock className="w-5 h-5 text-primary-600" />
          Today's Attendance
        </h2>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-8">
            <div>
              <p className="text-sm text-gray-500">Clock In</p>
              <p className="text-xl font-bold text-gray-800">{formatTime(todayAtt?.checkIn)}</p>
            </div>
            <div className="h-10 w-px bg-gray-200"></div>
            <div>
              <p className="text-sm text-gray-500">Clock Out</p>
              <p className="text-xl font-bold text-gray-800">{formatTime(todayAtt?.checkOut)}</p>
            </div>
            <div className="h-10 w-px bg-gray-200"></div>
            <div>
              <p className="text-sm text-gray-500">Work Hours</p>
              <p className="text-xl font-bold text-gray-800">{todayAtt?.workHours ? `${todayAtt.workHours} hrs` : '--'}</p>
            </div>
            {todayAtt?.status && (
              <>
                <div className="h-10 w-px bg-gray-200"></div>
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${
                    todayAtt.status === 'present' ? 'bg-green-100 text-green-700' :
                    todayAtt.status === 'late' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {todayAtt.status}
                  </span>
                </div>
              </>
            )}
          </div>
          <div className="flex gap-3">
            {!todayAtt?.checkIn && (
              <button
                onClick={handleClockIn}
                disabled={clockingIn}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50 shadow-md"
              >
                <HiOutlinePlay className="w-5 h-5" />
                {clockingIn ? 'Clocking In...' : 'Clock In'}
              </button>
            )}
            {isClockedIn && (
              <button
                onClick={handleClockOut}
                disabled={clockingOut}
                className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 shadow-md"
              >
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

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Attendance This Month */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
              <HiOutlineClipboardCheck className="w-5 h-5 text-blue-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-800">{attSummary?.present || 0} days</p>
          <p className="text-sm text-gray-500 mt-1">Present this month</p>
          <div className="flex items-center gap-3 mt-2 text-xs">
            <span className="text-yellow-600">{attSummary?.late || 0} late</span>
            <span className="text-red-600">{attSummary?.absent || 0} absent</span>
          </div>
        </div>

        {/* Work Hours */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
              <HiOutlineClock className="w-5 h-5 text-green-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-800">{attSummary?.totalWorkHours || 0} hrs</p>
          <p className="text-sm text-gray-500 mt-1">Total work hours</p>
          <p className="text-xs text-gray-400 mt-2">This month</p>
        </div>

        {/* Pending Leaves */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center">
              <HiOutlineCalendar className="w-5 h-5 text-yellow-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-800">{dashboard?.pendingLeaves || 0}</p>
          <p className="text-sm text-gray-500 mt-1">Pending leave requests</p>
          <div className="flex items-center gap-3 mt-2 text-xs">
            <span className="text-green-600">{leaveBalance?.casual || 0} CL</span>
            <span className="text-blue-600">{leaveBalance?.sick || 0} SL</span>
            <span className="text-purple-600">{leaveBalance?.earned || 0} EL</span>
          </div>
        </div>

        {/* Latest Salary */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
              <HiOutlineCurrencyRupee className="w-5 h-5 text-purple-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-800">
            {latestPayslip ? `₹${(latestPayslip.netSalary || 0).toLocaleString('en-IN')}` : 'N/A'}
          </p>
          <p className="text-sm text-gray-500 mt-1">Latest salary</p>
          {latestPayslip && (
            <p className="text-xs text-gray-400 mt-2">
              {months[latestPayslip.month - 1]} {latestPayslip.year}
            </p>
          )}
        </div>
      </div>

      {/* Leave Balance & Recent Leaves */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leave Balance */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <HiOutlineCalendar className="w-5 h-5 text-primary-600" />
            Leave Balance
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50 rounded-xl p-4">
              <p className="text-sm text-blue-600 font-medium">Casual Leave</p>
              <p className="text-3xl font-bold text-blue-700 mt-1">{leaveBalance?.casual || 0}</p>
              <p className="text-xs text-blue-400 mt-1">of 12 remaining</p>
            </div>
            <div className="bg-green-50 rounded-xl p-4">
              <p className="text-sm text-green-600 font-medium">Sick Leave</p>
              <p className="text-3xl font-bold text-green-700 mt-1">{leaveBalance?.sick || 0}</p>
              <p className="text-xs text-green-400 mt-1">of 12 remaining</p>
            </div>
            <div className="bg-purple-50 rounded-xl p-4">
              <p className="text-sm text-purple-600 font-medium">Earned Leave</p>
              <p className="text-3xl font-bold text-purple-700 mt-1">{leaveBalance?.earned || 0}</p>
              <p className="text-xs text-purple-400 mt-1">of 15 remaining</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-sm text-gray-600 font-medium">Unpaid Leave</p>
              <p className="text-3xl font-bold text-gray-700 mt-1">{leaveBalance?.unpaid || 0}</p>
              <p className="text-xs text-gray-400 mt-1">taken</p>
            </div>
          </div>
        </div>

        {/* Recent Leaves */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <HiOutlineDocumentText className="w-5 h-5 text-primary-600" />
            Recent Leave Requests
          </h2>
          {recentLeaves.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <HiOutlineCalendar className="w-10 h-10 mx-auto mb-2 text-gray-300" />
              <p className="text-sm">No leave requests yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentLeaves.map((leave) => (
                <div key={leave._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div>
                    <p className="font-medium text-gray-800 capitalize">{leave.leaveType} Leave</p>
                    <p className="text-xs text-gray-500">
                      {new Date(leave.fromDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} - {new Date(leave.toDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">{leave.totalDays}d</span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(leave.status)}`}>
                      {leave.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
