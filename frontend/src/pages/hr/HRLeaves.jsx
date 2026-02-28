import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import Modal from '../../components/Modal'
import {
  HiOutlineCheck, HiOutlineX, HiOutlineCalendar, HiOutlineFilter,
  HiOutlineUserCircle, HiOutlineClock, HiOutlineExclamationCircle
} from 'react-icons/hi'

export default function HRLeaves() {
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [pendingCount, setPendingCount] = useState(0)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedLeave, setSelectedLeave] = useState(null)
  const [remarks, setRemarks] = useState('')
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0, total: 0 })

  useEffect(() => { fetchLeaves() }, [statusFilter])

  const fetchLeaves = async () => {
    try {
      const { data } = await api.get(`/hr/leaves?status=${statusFilter}`)
      setLeaves(data.leaves || [])
      setPendingCount(data.pendingCount || 0)
      
      // Calculate stats
      const all = data.leaves || []
      setStats({
        pending: all.filter(l => l.status === 'pending').length,
        approved: all.filter(l => l.status === 'approved').length,
        rejected: all.filter(l => l.status === 'rejected').length,
        total: all.length
      })
    } catch (error) {
      setLeaves([])
    }
    setLoading(false)
  }

  const handleAction = async (id, action) => {
    try {
      await api.put(`/hr/leaves/${id}/action`, { action, remarks })
      toast.success(`Leave ${action} successfully`)
      setRemarks('')
      setShowDetailModal(false)
      fetchLeaves()
    } catch (error) {}
  }

  const getStatusBadge = (status) => {
    const badges = {
      'pending': 'bg-amber-100 text-amber-700',
      'approved': 'bg-green-100 text-green-700',
      'rejected': 'bg-red-100 text-red-700',
      'cancelled': 'bg-gray-100 text-gray-600'
    }
    return badges[status] || 'bg-gray-100 text-gray-600'
  }

  const getLeaveTypeBadge = (type) => {
    const badges = {
      'casual': 'bg-blue-100 text-blue-700',
      'sick': 'bg-red-100 text-red-700',
      'earned': 'bg-violet-100 text-violet-700',
      'unpaid': 'bg-gray-100 text-gray-700'
    }
    return badges[type] || 'bg-gray-100 text-gray-600'
  }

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
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Leave Management</h1>
        <p className="text-gray-500 mt-1">Review and manage employee leave requests</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="card p-4 border-l-4 border-amber-500">
          <p className="text-sm text-gray-500">Pending</p>
          <p className="text-2xl font-bold text-amber-600">{stats.pending}</p>
        </div>
        <div className="card p-4 border-l-4 border-green-500">
          <p className="text-sm text-gray-500">Approved</p>
          <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
        </div>
        <div className="card p-4 border-l-4 border-red-500">
          <p className="text-sm text-gray-500">Rejected</p>
          <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
        </div>
        <div className="card p-4 border-l-4 border-blue-500">
          <p className="text-sm text-gray-500">Total</p>
          <p className="text-2xl font-bold text-blue-600">{stats.total}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex items-center gap-4">
        <HiOutlineFilter className="w-5 h-5 text-gray-400" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-auto">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        {pendingCount > 0 && (
          <span className="ml-auto text-sm text-amber-600 font-medium flex items-center gap-1">
            <HiOutlineExclamationCircle className="w-4 h-4" />
            {pendingCount} awaiting action
          </span>
        )}
      </div>

      {/* Leave Table */}
      <div className="card overflow-hidden">
        <div className="table-container">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Employee</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Leave Type</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">From</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">To</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Days</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Status</th>
                <th className="text-right p-4 text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {leaves.length > 0 ? leaves.map((leave) => (
                <tr key={leave._id} className="border-b hover:bg-gray-50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center">
                        <span className="text-primary-700 font-semibold text-xs">
                          {leave.employee?.firstName?.[0]}{leave.employee?.lastName?.[0]}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-800 text-sm">{leave.employee?.firstName} {leave.employee?.lastName}</p>
                        <p className="text-xs text-gray-500">{leave.employee?.employeeCode} • {leave.employee?.department?.name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${getLeaveTypeBadge(leave.leaveType)}`}>
                      {leave.leaveType}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-600">{new Date(leave.fromDate).toLocaleDateString('en-IN')}</td>
                  <td className="p-4 text-sm text-gray-600">{new Date(leave.toDate).toLocaleDateString('en-IN')}</td>
                  <td className="p-4 text-sm font-semibold text-gray-800">{leave.totalDays}</td>
                  <td className="p-4">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${getStatusBadge(leave.status)}`}>
                      {leave.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      {leave.status === 'pending' && (
                        <>
                          <button onClick={() => handleAction(leave._id, 'approved')} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors" title="Approve">
                            <HiOutlineCheck className="w-4 h-4" />
                          </button>
                          <button onClick={() => { setSelectedLeave(leave); setShowDetailModal(true) }} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Reject">
                            <HiOutlineX className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button onClick={() => { setSelectedLeave(leave); setShowDetailModal(true) }} className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors" title="Details">
                        <HiOutlineCalendar className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-gray-400">No leave requests found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail/Reject Modal */}
      <Modal isOpen={showDetailModal} onClose={() => { setShowDetailModal(false); setRemarks('') }} title="Leave Details">
        {selectedLeave && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                <span className="text-primary-700 font-bold">{selectedLeave.employee?.firstName?.[0]}{selectedLeave.employee?.lastName?.[0]}</span>
              </div>
              <div>
                <p className="font-semibold text-gray-800">{selectedLeave.employee?.firstName} {selectedLeave.employee?.lastName}</p>
                <p className="text-sm text-gray-500">{selectedLeave.employee?.designation} • {selectedLeave.employee?.department?.name}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs text-gray-500">Leave Type</p><p className="font-medium capitalize">{selectedLeave.leaveType}</p></div>
              <div><p className="text-xs text-gray-500">Total Days</p><p className="font-medium">{selectedLeave.totalDays}</p></div>
              <div><p className="text-xs text-gray-500">From</p><p className="font-medium">{new Date(selectedLeave.fromDate).toLocaleDateString('en-IN')}</p></div>
              <div><p className="text-xs text-gray-500">To</p><p className="font-medium">{new Date(selectedLeave.toDate).toLocaleDateString('en-IN')}</p></div>
              <div className="col-span-2"><p className="text-xs text-gray-500">Reason</p><p className="font-medium">{selectedLeave.reason || 'Not specified'}</p></div>
              <div><p className="text-xs text-gray-500">Status</p><span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${getStatusBadge(selectedLeave.status)}`}>{selectedLeave.status}</span></div>
            </div>

            {selectedLeave.status === 'pending' && (
              <>
                <div>
                  <label className="input-label">Remarks (optional)</label>
                  <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} className="input" rows={3} placeholder="Add remarks..." />
                </div>
                <div className="flex justify-end gap-3">
                  <button onClick={() => handleAction(selectedLeave._id, 'rejected')} className="btn bg-red-600 text-white hover:bg-red-700 flex items-center gap-2">
                    <HiOutlineX className="w-4 h-4" /> Reject
                  </button>
                  <button onClick={() => handleAction(selectedLeave._id, 'approved')} className="btn btn-primary flex items-center gap-2">
                    <HiOutlineCheck className="w-4 h-4" /> Approve
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
