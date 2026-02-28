import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import Modal from '../../components/Modal'
import {
  HiOutlineCheck, HiOutlineX, HiOutlineFilter,
  HiOutlineHome, HiOutlineClipboardCheck, HiOutlineDocumentText
} from 'react-icons/hi'

const typeLabels = { wfh: 'WFH', 'attendance-correction': 'Attendance Correction', document: 'Document' }
const typeColors = { wfh: 'bg-blue-100 text-blue-700', 'attendance-correction': 'bg-amber-100 text-amber-700', document: 'bg-violet-100 text-violet-700' }
const statusBadge = { pending: 'badge-warning', approved: 'badge-success', rejected: 'badge-danger' }

const docTypeLabels = {
  'experience-letter': 'Experience Letter', 'employment-certificate': 'Employment Certificate',
  'salary-certificate': 'Salary Certificate', 'bonafide-letter': 'Bonafide Letter',
  'noc': 'NOC', 'other': 'Other'
}

export default function HRRequests() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [showActionModal, setShowActionModal] = useState(false)
  const [selectedReq, setSelectedReq] = useState(null)
  const [actionType, setActionType] = useState('')
  const [adminRemarks, setAdminRemarks] = useState('')
  const [pendingCount, setPendingCount] = useState(0)

  useEffect(() => { fetchRequests() }, [filterType, filterStatus])

  const fetchRequests = async () => {
    try {
      let url = '/hr/requests?'
      if (filterType) url += `type=${filterType}&`
      if (filterStatus) url += `status=${filterStatus}&`
      const { data } = await api.get(url)
      setRequests(data.requests || [])
      setPendingCount(data.pendingCount || 0)
    } catch { setRequests([]) }
    setLoading(false)
  }

  const openAction = (req, action) => {
    setSelectedReq(req); setActionType(action); setAdminRemarks(''); setShowActionModal(true)
  }

  const handleAction = async () => {
    try {
      await api.put(`/hr/requests/${selectedReq._id}/action`, { action: actionType, adminRemarks })
      toast.success(`Request ${actionType}`)
      setShowActionModal(false); fetchRequests()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed')
    }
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
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Employee Requests</h1>
        <p className="text-gray-500 mt-1">Manage WFH, Attendance Correction & Document requests</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-gray-800">{requests.length}</p>
          <p className="text-xs text-gray-500">Total Requests</p>
        </div>
        <div className="card p-4 text-center border-l-4 border-yellow-400">
          <p className="text-2xl font-bold text-yellow-600">{pendingCount}</p>
          <p className="text-xs text-gray-500">Pending</p>
        </div>
        <div className="card p-4 text-center border-l-4 border-green-400">
          <p className="text-2xl font-bold text-green-600">{requests.filter(r => r.status === 'approved').length}</p>
          <p className="text-xs text-gray-500">Approved</p>
        </div>
        <div className="card p-4 text-center border-l-4 border-red-400">
          <p className="text-2xl font-bold text-red-600">{requests.filter(r => r.status === 'rejected').length}</p>
          <p className="text-xs text-gray-500">Rejected</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-col sm:flex-row gap-4">
        <select value={filterType} onChange={e => setFilterType(e.target.value)} className="input w-auto">
          <option value="">All Types</option>
          <option value="wfh">WFH</option>
          <option value="attendance-correction">Attendance Correction</option>
          <option value="document">Document</option>
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input w-auto">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="table-container">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Employee</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Type</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Details</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Date</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Status</th>
                <th className="text-right p-4 text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.length > 0 ? requests.map(req => (
                <tr key={req._id} className="border-b hover:bg-gray-50">
                  <td className="p-4">
                    <p className="font-medium text-gray-800 text-sm">
                      {req.employee?.firstName} {req.employee?.lastName}
                    </p>
                    <p className="text-xs text-gray-500">{req.employee?.employeeCode}</p>
                  </td>
                  <td className="p-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[req.type]}`}>
                      {typeLabels[req.type]}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-600 max-w-xs">
                    {req.type === 'wfh' && (
                      <span>{new Date(req.wfhDate).toLocaleDateString('en-IN')}
                        {req.wfhEndDate && req.wfhEndDate !== req.wfhDate && ` — ${new Date(req.wfhEndDate).toLocaleDateString('en-IN')}`}
                        {req.wfhReason && <span className="block text-xs text-gray-400 truncate">{req.wfhReason}</span>}
                      </span>
                    )}
                    {req.type === 'attendance-correction' && (
                      <span>{new Date(req.correctionDate).toLocaleDateString('en-IN')} |
                        {req.correctClockIn && ` In: ${req.correctClockIn}`}
                        {req.correctClockOut && ` Out: ${req.correctClockOut}`}
                      </span>
                    )}
                    {req.type === 'document' && (
                      <span>{docTypeLabels[req.documentType] || req.documentType}</span>
                    )}
                  </td>
                  <td className="p-4 text-sm text-gray-500">{new Date(req.createdAt).toLocaleDateString('en-IN')}</td>
                  <td className="p-4"><span className={`${statusBadge[req.status]}`}>{req.status}</span></td>
                  <td className="p-4">
                    {req.status === 'pending' ? (
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openAction(req, 'approved')}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg" title="Approve">
                          <HiOutlineCheck className="w-4 h-4" />
                        </button>
                        <button onClick={() => openAction(req, 'rejected')}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Reject">
                          <HiOutlineX className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400 text-right block">
                        {req.processedAt && new Date(req.processedAt).toLocaleDateString('en-IN')}
                      </span>
                    )}
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-400">No requests found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Modal */}
      <Modal isOpen={showActionModal} onClose={() => setShowActionModal(false)}
        title={`${actionType === 'approved' ? 'Approve' : 'Reject'} Request`} size="sm">
        <div className="space-y-4">
          {selectedReq && (
            <div className="bg-gray-50 p-3 rounded-lg text-sm">
              <p><span className="font-medium">Employee:</span> {selectedReq.employee?.firstName} {selectedReq.employee?.lastName}</p>
              <p><span className="font-medium">Type:</span> {typeLabels[selectedReq.type]}</p>
            </div>
          )}
          <div>
            <label className="input-label">Remarks (optional)</label>
            <textarea value={adminRemarks} onChange={e => setAdminRemarks(e.target.value)}
              className="input" rows="3" placeholder="Add remarks for employee..." />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowActionModal(false)} className="btn btn-secondary">Cancel</button>
            <button onClick={handleAction}
              className={`btn ${actionType === 'approved' ? 'btn-primary' : 'bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-xl'}`}>
              {actionType === 'approved' ? 'Approve' : 'Reject'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
