import { useState, useEffect } from 'react'
import api from '../../utils/api'
import {
  HiOutlineCalendar, HiOutlineCheckCircle, HiOutlineXCircle,
  HiOutlineClock, HiOutlineCheck, HiOutlineX, HiOutlineFilter,
  HiOutlineOfficeBuilding, HiOutlinePencilAlt, HiOutlineEye,
  HiOutlineHome
} from 'react-icons/hi'
import toast from 'react-hot-toast'

export default function Approvals() {
  const [requests, setRequests] = useState([])
  const [pendingCount, setPendingCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState('pending')
  const [typeFilter, setTypeFilter] = useState('all')
  const [actionLoading, setActionLoading] = useState(null)
  const [rejectModal, setRejectModal] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [detailModal, setDetailModal] = useState(null)

  useEffect(() => {
    fetchRequests()
  }, [activeFilter, typeFilter])

  const fetchRequests = async () => {
    try {
      setLoading(true)
      const params = {}
      if (activeFilter !== 'all') params.status = activeFilter
      if (typeFilter !== 'all') params.requestType = typeFilter
      const { data } = await api.get('/manager/team-requests', { params })
      setRequests(data.requests || [])
      setPendingCount(data.pendingCount || 0)
    } catch {
      toast.error('Failed to load requests')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (id) => {
    try {
      setActionLoading(id)
      await api.put(`/manager/team-requests/${id}/approve`)
      toast.success('Request approved')
      await fetchRequests()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve')
    } finally {
      setActionLoading(null)
    }
  }

  const handleReject = async () => {
    if (!rejectModal) return
    try {
      setActionLoading(rejectModal)
      await api.put(`/manager/team-requests/${rejectModal}/reject`, { reason: rejectReason })
      toast.success('Request rejected')
      setRejectModal(null)
      setRejectReason('')
      await fetchRequests()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject')
    } finally {
      setActionLoading(null)
    }
  }

  const statusBadge = (status) => {
    const map = {
      pending: 'badge-warning',
      approved: 'badge-success',
      rejected: 'badge-danger'
    }
    return <span className={`badge ${map[status] || 'badge-info'}`}>{status}</span>
  }

  const typeBadge = (type) => {
    return type === 'wfh'
      ? <span className="badge badge-info">WFH</span>
      : <span className="badge badge-purple">Correction</span>
  }

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
  const formatDateTime = (d) => d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'

  const filters = [
    { key: 'pending', label: 'Pending', icon: HiOutlineClock },
    { key: 'approved', label: 'Approved', icon: HiOutlineCheckCircle },
    { key: 'rejected', label: 'Rejected', icon: HiOutlineXCircle },
    { key: 'all', label: 'All', icon: HiOutlineFilter }
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">WFH & Correction Approvals</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Manage WFH requests and attendance corrections from your team
          </p>
        </div>
        {pendingCount > 0 && (
          <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-700 rounded-lg px-4 py-2">
            <span className="text-yellow-700 dark:text-yellow-300 font-semibold">{pendingCount} pending</span>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {filters.map(f => (
          <button key={f.key} onClick={() => setActiveFilter(f.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
              ${activeFilter === f.key
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}>
            <f.icon className="w-4 h-4" />
            {f.label}
            {f.key === 'pending' && pendingCount > 0 && (
              <span className="bg-white/20 text-xs px-1.5 py-0.5 rounded-full">{pendingCount}</span>
            )}
          </button>
        ))}
        <div className="ml-auto">
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
            className="input text-sm py-2">
            <option value="all">All Types</option>
            <option value="wfh">WFH Only</option>
            <option value="attendance-correction">Corrections Only</option>
          </select>
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
        </div>
      ) : requests.length === 0 ? (
        <div className="card p-12 text-center">
          <HiOutlineCheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">No Requests</h3>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            {activeFilter === 'pending' ? 'All caught up! No pending requests.' : 'No requests found with this filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map(req => (
            <div key={req._id} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                {/* Employee Info */}
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 font-semibold text-sm">
                    {req.employee?.firstName?.[0]}{req.employee?.lastName?.[0]}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-medium text-gray-900 dark:text-white truncate">
                      {req.employee?.firstName} {req.employee?.lastName}
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {req.employee?.employeeCode} • {req.employee?.designation}
                    </p>
                  </div>
                </div>

                {/* Type + Dates */}
                <div className="flex items-center gap-3 flex-1">
                  {typeBadge(req.requestType)}
                  <div className="text-sm">
                    {req.requestType === 'wfh' ? (
                      <span className="text-gray-700 dark:text-gray-300">
                        {formatDate(req.fromDate)} – {formatDate(req.toDate)} ({req.totalDays || 1} day{(req.totalDays || 1) > 1 ? 's' : ''})
                      </span>
                    ) : (
                      <span className="text-gray-700 dark:text-gray-300">
                        {formatDate(req.correctionDate)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Reason */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                    {req.requestType === 'wfh' ? req.wfhReason : req.correctionReason}
                  </p>
                </div>

                {/* Status + Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {statusBadge(req.status)}
                  <button onClick={() => setDetailModal(req)}
                    className="p-2 text-gray-500 hover:text-primary-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
                    <HiOutlineEye className="w-5 h-5" />
                  </button>
                  {req.status === 'pending' && (
                    <>
                      <button onClick={() => handleApprove(req._id)}
                        disabled={actionLoading === req._id}
                        className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg disabled:opacity-50">
                        <HiOutlineCheck className="w-5 h-5" />
                      </button>
                      <button onClick={() => { setRejectModal(req._id); setRejectReason('') }}
                        disabled={actionLoading === req._id}
                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg disabled:opacity-50">
                        <HiOutlineX className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Correction Details (if correction type) */}
              {req.requestType === 'attendance-correction' && (
                <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-gray-500">Original In:</span>
                    <span className="ml-1 text-gray-700 dark:text-gray-300">{formatDateTime(req.originalCheckIn)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Original Out:</span>
                    <span className="ml-1 text-gray-700 dark:text-gray-300">{formatDateTime(req.originalCheckOut)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Corrected In:</span>
                    <span className="ml-1 font-medium text-primary-600">{formatDateTime(req.correctedCheckIn)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Corrected Out:</span>
                    <span className="ml-1 font-medium text-primary-600">{formatDateTime(req.correctedCheckOut)}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md mx-4 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Reject Request</h3>
            <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)}
              className="input w-full h-24" placeholder="Reason for rejection..." />
            <div className="flex justify-end gap-3 mt-4">
              <button onClick={() => { setRejectModal(null); setRejectReason('') }}
                className="btn bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200">
                Cancel
              </button>
              <button onClick={handleReject} disabled={!rejectReason.trim() || actionLoading}
                className="btn btn-primary bg-red-600 hover:bg-red-700 disabled:opacity-50">
                {actionLoading ? 'Rejecting...' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-lg mx-4 p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Request Details</h3>
              <button onClick={() => setDetailModal(null)} className="text-gray-500 hover:text-gray-700">
                <HiOutlineX className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 font-semibold">
                  {detailModal.employee?.firstName?.[0]}{detailModal.employee?.lastName?.[0]}
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white">
                    {detailModal.employee?.firstName} {detailModal.employee?.lastName}
                  </h4>
                  <p className="text-sm text-gray-500">{detailModal.employee?.employeeCode} • {detailModal.employee?.designation}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500 block">Type</span>
                  {typeBadge(detailModal.requestType)}
                </div>
                <div>
                  <span className="text-gray-500 block">Status</span>
                  {statusBadge(detailModal.status)}
                </div>
                {detailModal.requestType === 'wfh' && (
                  <>
                    <div>
                      <span className="text-gray-500 block">From</span>
                      <span className="text-gray-900 dark:text-white">{formatDate(detailModal.fromDate)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">To</span>
                      <span className="text-gray-900 dark:text-white">{formatDate(detailModal.toDate)}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-gray-500 block">Reason</span>
                      <span className="text-gray-900 dark:text-white">{detailModal.wfhReason || '-'}</span>
                    </div>
                  </>
                )}
                {detailModal.requestType === 'attendance-correction' && (
                  <>
                    <div className="col-span-2">
                      <span className="text-gray-500 block">Correction Date</span>
                      <span className="text-gray-900 dark:text-white">{formatDate(detailModal.correctionDate)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Original Check-in</span>
                      <span className="text-gray-900 dark:text-white">{formatDateTime(detailModal.originalCheckIn)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Original Check-out</span>
                      <span className="text-gray-900 dark:text-white">{formatDateTime(detailModal.originalCheckOut)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Corrected Check-in</span>
                      <span className="font-medium text-primary-600">{formatDateTime(detailModal.correctedCheckIn)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Corrected Check-out</span>
                      <span className="font-medium text-primary-600">{formatDateTime(detailModal.correctedCheckOut)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Corrected Status</span>
                      <span className="text-gray-900 dark:text-white capitalize">{detailModal.correctedStatus || '-'}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-gray-500 block">Reason</span>
                      <span className="text-gray-900 dark:text-white">{detailModal.correctionReason || '-'}</span>
                    </div>
                  </>
                )}
                {detailModal.status !== 'pending' && (
                  <>
                    <div>
                      <span className="text-gray-500 block">Decided On</span>
                      <span className="text-gray-900 dark:text-white">{formatDate(detailModal.approvalDate)}</span>
                    </div>
                    {detailModal.approvalRemarks && (
                      <div className="col-span-2">
                        <span className="text-gray-500 block">Remarks</span>
                        <span className="text-gray-900 dark:text-white">{detailModal.approvalRemarks}</span>
                      </div>
                    )}
                  </>
                )}
                <div>
                  <span className="text-gray-500 block">Requested On</span>
                  <span className="text-gray-900 dark:text-white">{formatDate(detailModal.createdAt)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              {detailModal.status === 'pending' && (
                <>
                  <button onClick={() => { handleApprove(detailModal._id); setDetailModal(null) }}
                    className="btn btn-primary bg-green-600 hover:bg-green-700">
                    <HiOutlineCheck className="w-4 h-4 mr-1" /> Approve
                  </button>
                  <button onClick={() => { setRejectModal(detailModal._id); setRejectReason(''); setDetailModal(null) }}
                    className="btn bg-red-100 text-red-700 hover:bg-red-200">
                    <HiOutlineX className="w-4 h-4 mr-1" /> Reject
                  </button>
                </>
              )}
              <button onClick={() => setDetailModal(null)} className="btn bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
