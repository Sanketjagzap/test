import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import { 
  HiOutlineUsers, HiOutlineClipboardCheck, HiOutlineCalendar,
  HiOutlineClock, HiOutlineCheckCircle, HiOutlineXCircle,
  HiOutlineExclamation, HiOutlineHome, HiOutlineTrendingUp,
  HiOutlineChevronRight
} from 'react-icons/hi'

export default function ManagerDashboard() {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [clockingIn, setClockingIn] = useState(false)
  const [clockingOut, setClockingOut] = useState(false)

  useEffect(() => {
    fetchDashboard()
  }, [])

  const fetchDashboard = async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/manager/dashboard')
      setDashboard(data)
      setError(null)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }

  const handleClockIn = async () => {
    try {
      setClockingIn(true)
      await api.post('/employee-self/clock-in')
      await fetchDashboard()
    } catch (err) {
      alert(err.response?.data?.message || 'Clock in failed')
    } finally {
      setClockingIn(false)
    }
  }

  const handleClockOut = async () => {
    try {
      setClockingOut(true)
      await api.post('/employee-self/clock-out')
      await fetchDashboard()
    } catch (err) {
      alert(err.response?.data?.message || 'Clock out failed')
    } finally {
      setClockingOut(false)
    }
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
        <h3 className="text-lg font-semibold text-red-800 mb-2">Error</h3>
        <p className="text-red-600">{error}</p>
        <button onClick={fetchDashboard} className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
          Retry
        </button>
      </div>
    )
  }

  const emp = dashboard?.employee
  const teamSummary = dashboard?.teamAttendanceSummary
  const hasClockIn = dashboard?.todayAttendance?.checkIn
  const hasClockOut = dashboard?.todayAttendance?.checkOut

  return (
    <div className="space-y-6">
      {/* Profile not linked warning */}
      {dashboard?.notLinked && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-5 flex items-start gap-4">
          <HiOutlineExclamation className="w-6 h-6 text-yellow-500 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-yellow-800">Profile Not Linked</h3>
            <p className="text-sm text-yellow-700 mt-1">
              Your manager account is not linked to an employee profile. Ask the admin to create an employee record with your email <strong>{emp?.email}</strong> or link your account manually. Some features like clock in/out, self-service pages won't work until linked.
            </p>
          </div>
        </div>
      )}

      {/* Welcome + Clock Section */}
      <div className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-500 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Welcome back, {emp?.firstName}! 👋</h1>
            <p className="text-indigo-100 mt-1">{emp?.designation} • {emp?.department?.name}</p>
            <p className="text-indigo-200 text-sm mt-1">
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!hasClockIn ? (
              <button onClick={handleClockIn} disabled={clockingIn}
                className="px-6 py-3 bg-white text-indigo-600 font-semibold rounded-xl hover:bg-indigo-50 transition-colors shadow-lg disabled:opacity-50">
                {clockingIn ? 'Clocking In...' : '🕐 Clock In'}
              </button>
            ) : !hasClockOut ? (
              <div className="flex items-center gap-3">
                <span className="px-4 py-2 bg-white/20 rounded-lg text-sm">
                  In: {new Date(dashboard.todayAttendance.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </span>
                <button onClick={handleClockOut} disabled={clockingOut}
                  className="px-6 py-3 bg-white text-red-600 font-semibold rounded-xl hover:bg-red-50 transition-colors shadow-lg disabled:opacity-50">
                  {clockingOut ? 'Clocking Out...' : '🕐 Clock Out'}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="px-4 py-2 bg-white/20 rounded-lg text-sm">
                  {new Date(dashboard.todayAttendance.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} - {new Date(dashboard.todayAttendance.checkOut).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="px-4 py-2 bg-green-500/20 text-green-100 rounded-lg text-sm font-medium">
                  ✅ {dashboard.todayAttendance.workHours}h worked
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Team Stats Cards */}
      <div>
        <h2 className="text-lg font-semibold text-gray-800 mb-3">Team Overview — Today</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
                <HiOutlineUsers className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{teamSummary?.totalTeam || 0}</p>
                <p className="text-xs text-gray-500">Total Team</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                <HiOutlineCheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-green-600">{teamSummary?.present || 0}</p>
                <p className="text-xs text-gray-500">Present</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                <HiOutlineXCircle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-red-600">{teamSummary?.absent || 0}</p>
                <p className="text-xs text-gray-500">Absent</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center">
                <HiOutlineClock className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-yellow-600">{teamSummary?.late || 0}</p>
                <p className="text-xs text-gray-500">Late</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                <HiOutlineCalendar className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-purple-600">{teamSummary?.onLeave || 0}</p>
                <p className="text-xs text-gray-500">On Leave</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                <HiOutlineHome className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-600">{teamSummary?.wfh || 0}</p>
                <p className="text-xs text-gray-500">WFH</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Two Column: Pending Leaves + Own Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Leave Approvals */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-800">Pending Leave Requests</h3>
              {dashboard?.pendingLeaveCount > 0 && (
                <span className="px-2 py-0.5 text-xs font-bold bg-red-100 text-red-600 rounded-full">
                  {dashboard.pendingLeaveCount}
                </span>
              )}
            </div>
            <Link to="/manager/leave-approvals" className="text-sm text-primary-600 hover:underline flex items-center gap-1">
              View All <HiOutlineChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="p-4 space-y-3">
            {dashboard?.pendingLeaves?.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <HiOutlineCheckCircle className="w-10 h-10 mx-auto mb-2" />
                <p className="text-sm">No pending leave requests</p>
              </div>
            ) : (
              dashboard?.pendingLeaves?.map(leave => (
                <div key={leave._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center">
                      <span className="text-sm font-bold text-white">
                        {leave.employee?.firstName?.charAt(0)}{leave.employee?.lastName?.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {leave.employee?.firstName} {leave.employee?.lastName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {leave.leaveType} • {leave.totalDays} day{leave.totalDays > 1 ? 's' : ''} • {new Date(leave.fromDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-700 rounded-lg">Pending</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* My Stats */}
        <div className="space-y-4">
          {/* Own Month Attendance */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold text-gray-800 mb-4">My Attendance This Month</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-green-50 rounded-xl">
                <p className="text-2xl font-bold text-green-600">{dashboard?.ownAttendanceSummary?.present || 0}</p>
                <p className="text-xs text-gray-500 mt-1">Present</p>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-xl">
                <p className="text-2xl font-bold text-red-600">{dashboard?.ownAttendanceSummary?.absent || 0}</p>
                <p className="text-xs text-gray-500 mt-1">Absent</p>
              </div>
              <div className="text-center p-3 bg-yellow-50 rounded-xl">
                <p className="text-2xl font-bold text-yellow-600">{dashboard?.ownAttendanceSummary?.late || 0}</p>
                <p className="text-xs text-gray-500 mt-1">Late</p>
              </div>
              <div className="text-center p-3 bg-blue-50 rounded-xl">
                <p className="text-2xl font-bold text-blue-600">{dashboard?.ownAttendanceSummary?.totalWorkHours || 0}</p>
                <p className="text-xs text-gray-500 mt-1">Hours Worked</p>
              </div>
            </div>
          </div>

          {/* Leave Balance */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold text-gray-800 mb-4">My Leave Balance</h3>
            <div className="grid grid-cols-2 gap-3">
              {dashboard?.leaveBalance && Object.entries(dashboard.leaveBalance).map(([type, balance]) => (
                <div key={type} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <span className="text-sm text-gray-600 capitalize">{type}</span>
                  <span className="text-sm font-bold text-gray-800">{balance}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Team Attendance Today */}
      {dashboard?.teamAttendanceToday?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800">Team Attendance Today</h3>
            <Link to="/manager/team-attendance" className="text-sm text-primary-600 hover:underline flex items-center gap-1">
              View Full <HiOutlineChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Employee</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Clock In</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Clock Out</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Work Hours</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {dashboard.teamAttendanceToday.map(att => (
                  <tr key={att._id} className="hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg flex items-center justify-center">
                          <span className="text-xs font-bold text-white">
                            {att.employee?.firstName?.charAt(0)}{att.employee?.lastName?.charAt(0)}
                          </span>
                        </div>
                        <span className="text-sm font-medium text-gray-800">
                          {att.employee?.firstName} {att.employee?.lastName}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-sm text-gray-600">
                      {att.checkIn ? new Date(att.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-5 py-3 text-sm text-gray-600">
                      {att.checkOut ? new Date(att.checkOut).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-1 text-xs font-medium rounded-lg ${
                        att.status === 'present' ? 'bg-green-100 text-green-700' :
                        att.status === 'late' ? 'bg-yellow-100 text-yellow-700' :
                        att.status === 'absent' ? 'bg-red-100 text-red-700' :
                        att.status === 'on-leave' ? 'bg-purple-100 text-purple-700' :
                        att.status === 'wfh' ? 'bg-blue-100 text-blue-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {att.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-sm text-gray-600">{att.workHours || '-'}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link to="/manager/my-team" className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow group">
          <HiOutlineUsers className="w-8 h-8 text-indigo-500 mb-3 group-hover:scale-110 transition-transform" />
          <h4 className="font-semibold text-gray-800">My Team</h4>
          <p className="text-xs text-gray-500 mt-1">{dashboard?.teamMemberCount || 0} members</p>
        </Link>
        <Link to="/manager/team-attendance" className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow group">
          <HiOutlineClipboardCheck className="w-8 h-8 text-green-500 mb-3 group-hover:scale-110 transition-transform" />
          <h4 className="font-semibold text-gray-800">Team Attendance</h4>
          <p className="text-xs text-gray-500 mt-1">Monthly view</p>
        </Link>
        <Link to="/manager/leave-approvals" className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow group relative">
          <HiOutlineCalendar className="w-8 h-8 text-purple-500 mb-3 group-hover:scale-110 transition-transform" />
          <h4 className="font-semibold text-gray-800">Leave Approvals</h4>
          <p className="text-xs text-gray-500 mt-1">{dashboard?.pendingLeaveCount || 0} pending</p>
          {dashboard?.pendingLeaveCount > 0 && (
            <span className="absolute top-3 right-3 w-6 h-6 text-xs font-bold bg-red-500 text-white rounded-full flex items-center justify-center">
              {dashboard.pendingLeaveCount}
            </span>
          )}
        </Link>
        <Link to="/my-profile" className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow group">
          <HiOutlineTrendingUp className="w-8 h-8 text-blue-500 mb-3 group-hover:scale-110 transition-transform" />
          <h4 className="font-semibold text-gray-800">My Profile</h4>
          <p className="text-xs text-gray-500 mt-1">View details</p>
        </Link>
      </div>
    </div>
  )
}
