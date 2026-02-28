import { useState, useEffect } from 'react'
import api from '../../utils/api'
import {
  HiOutlineCalendar, HiOutlineCheckCircle, HiOutlineXCircle,
  HiOutlineClock, HiOutlineExclamation, HiOutlineCheck,
  HiOutlineX, HiOutlineFilter, HiOutlineEye
} from 'react-icons/hi'

export default function LeaveApprovals() {
  const [leaves, setLeaves] = useState([])
  const [pendingCount, setPendingCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeFilter, setActiveFilter] = useState('pending')
  const [actionLoading, setActionLoading] = useState(null)
  const [rejectModal, setRejectModal] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [detailModal, setDetailModal] = useState(null)

  useEffect(() => {
    fetchLeaves()
  }, [activeFilter])

  const fetchLeaves = async () => {
    try {
      setLoading(true)
      const params = activeFilter !== 'all' ? { status: activeFilter } : {}
      const { data } = await api.get('/manager/team-leaves', { params })
      setLeaves(data.leaves || [])
      setPendingCount(data.pendingCount || 0)
      setError(null)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load leave requests')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (leaveId) => {
    try {
      setActionLoading(leaveId)
      await api.put(`/manager/team-leaves/${leaveId}/approve`)
      await fetchLeaves()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve leave')
    } finally {
      setActionLoading(null)
    }
  }

  const handleReject = async () => {
    if (!rejectModal) return
    try {
      setActionLoading(rejectModal)
      await api.put(`/manager/team-leaves/${rejectModal}/reject`, { reason: rejectReason })
      setRejectModal(null)
      setRejectReason('')
      await fetchLeaves()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject leave')
    } finally {
      setActionLoading(null)
    }
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending': return { label: 'Pending', color: 'bg-yellow-100 text-yellow-700', icon: HiOutlineClock }
      case 'approved': return { label: 'Approved', color: 'bg-green-100 text-green-700', icon: HiOutlineCheckCircle }
      case 'rejected': return { label: 'Rejected', color: 'bg-red-100 text-red-700', icon: HiOutlineXCircle }
      case 'cancelled': return { label: 'Cancelled', color: 'bg-gray-100 text-gray-700', icon: HiOutlineXCircle }
      default: return { label: status, color: 'bg-gray-100 text-gray-700', icon: HiOutlineClock }
    }
  }

  const getLeaveTypeBadge = (type) => {
    const types = {
      casual: 'bg-blue-50 text-blue-700',
      sick: 'bg-red-50 text-red-700',
      earned: 'bg-green-50 text-green-700',
      unpaid: 'bg-gray-50 text-gray-700',
      maternity: 'bg-pink-50 text-pink-700',
      paternity: 'bg-indigo-50 text-indigo-700',
      'comp-off': 'bg-purple-50 text-purple-700'
    }
    return types[type] || 'bg-gray-50 text-gray-700'
  }

  const filters = [
    { key: 'pending', label: 'Pending', count: pendingCount },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Rejected' },
    { key: 'all', label: 'All' }
  ]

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
          <h1 className="text-2xl font-bold text-gray-800">Leave Approvals</h1>
          <p className="text-gray-500">
            {pendingCount > 0 ? `${pendingCount} pending request${pendingCount > 1 ? 's' : ''} need your attention` : 'No pending requests'}
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {filters.map(f => (
          <button
            key={f.key}
            onClick={() => setActiveFilter(f.key)}
            className={`px-4 py-2 text-sm font-medium rounded-xl transition-colors flex items-center gap-2 ${
              activeFilter === f.key
                ? 'bg-primary-600 text-white shadow-md'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {f.label}
            {f.count > 0 && (
              <span className={`px-1.5 py-0.5 text-xs font-bold rounded-full ${
                activeFilter === f.key ? 'bg-white/20 text-white' : 'bg-red-100 text-red-600'
              }`}>
                {f.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Leave Requests */}
      {leaves.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <HiOutlineCalendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No {activeFilter !== 'all' ? activeFilter : ''} leave requests</p>
        </div>
      ) : (
        <div className="space-y-4">
          {leaves.map(leave => {
            const statusBadge = getStatusBadge(leave.status)
            const StatusIcon = statusBadge.icon
            const isProcessing = actionLoading === leave._id

            return (
              <div key={leave._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                <div className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    {/* Employee Info */}
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
                        <span className="text-lg font-bold text-white">
                          {leave.employee?.firstName?.charAt(0)}{leave.employee?.lastName?.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-800 text-lg">
                          {leave.employee?.firstName} {leave.employee?.lastName}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {leave.employee?.designation} • {leave.employee?.department?.name} • {leave.employee?.employeeCode}
                        </p>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 ${statusBadge.color}`}>
                        <StatusIcon className="w-3.5 h-3.5" />
                        {statusBadge.label}
                      </span>
                    </div>
                  </div>

                  {/* Leave Details */}
                  <div className="mt-4 ml-16 grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Leave Type</p>
                      <span className={`px-2.5 py-1 text-xs font-medium rounded-lg capitalize ${getLeaveTypeBadge(leave.leaveType)}`}>
                        {leave.leaveType}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Duration</p>
                      <p className="text-sm font-medium text-gray-800">
                        {leave.totalDays} day{leave.totalDays > 1 ? 's' : ''}
                        {leave.isHalfDay && <span className="text-xs text-gray-500 ml-1">({leave.halfDayType})</span>}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">From</p>
                      <p className="text-sm font-medium text-gray-800">
                        {new Date(leave.fromDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">To</p>
                      <p className="text-sm font-medium text-gray-800">
                        {new Date(leave.toDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                  </div>

                  {/* Reason */}
                  <div className="mt-3 ml-16">
                    <p className="text-xs text-gray-500 mb-1">Reason</p>
                    <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">{leave.reason}</p>
                  </div>

                  {/* Rejection Reason */}
                  {leave.status === 'rejected' && leave.rejectionReason && (
                    <div className="mt-3 ml-16">
                      <p className="text-xs text-red-500 mb-1">Rejection Reason</p>
                      <p className="text-sm text-red-700 bg-red-50 rounded-lg p-3">{leave.rejectionReason}</p>
                    </div>
                  )}

                  {/* Approved by */}
                  {leave.approvedBy && (
                    <div className="mt-3 ml-16 text-xs text-gray-400">
                      {leave.status === 'approved' ? 'Approved' : 'Processed'} by {leave.approvedBy.name}
                      {leave.approvalDate && (
                        <> on {new Date(leave.approvalDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</>
                      )}
                    </div>
                  )}

                  {/* Applied date */}
                  <div className="mt-2 ml-16 text-xs text-gray-400">
                    Applied: {new Date(leave.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>

                  {/* Action Buttons */}
                  {leave.status === 'pending' && (
                    <div className="mt-4 ml-16 flex items-center gap-3">
                      <button
                        onClick={() => handleApprove(leave._id)}
                        disabled={isProcessing}
                        className="flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors font-medium text-sm disabled:opacity-50 shadow-sm"
                      >
                        <HiOutlineCheck className="w-4 h-4" />
                        {isProcessing ? 'Processing...' : 'Approve'}
                      </button>
                      <button
                        onClick={() => { setRejectModal(leave._id); setRejectReason('') }}
                        disabled={isProcessing}
                        className="flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-medium text-sm disabled:opacity-50 shadow-sm"
                      >
                        <HiOutlineX className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800">Reject Leave Request</h3>
              <p className="text-sm text-gray-500 mt-1">Provide a reason for rejection</p>
            </div>
            <div className="p-6">
              <textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="Enter rejection reason..."
                rows={3}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
              />
            </div>
            <div className="p-4 bg-gray-50 flex items-center justify-end gap-3">
              <button
                onClick={() => { setRejectModal(null); setRejectReason('') }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading === rejectModal}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {actionLoading === rejectModal ? 'Rejecting...' : 'Reject Leave'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
