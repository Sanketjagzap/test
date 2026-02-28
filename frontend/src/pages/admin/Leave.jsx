import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import Modal from '../../components/Modal'
import { 
  HiOutlinePlus, HiOutlineCheck, HiOutlineX, HiOutlineUserCircle,
  HiOutlineCalendar, HiOutlineFilter
} from 'react-icons/hi'

export default function Leave() {
  const [leaves, setLeaves] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({
    employee: '', leaveType: 'casual', fromDate: '', toDate: '', reason: '', isHalfDay: false
  })
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0 })

  useEffect(() => {
    fetchLeaves()
    fetchEmployees()
  }, [statusFilter])

  const fetchLeaves = async () => {
    try {
      const { data } = await api.get(`/leaves?status=${statusFilter}`)
      setLeaves(data || [])
      calculateStats(data || [])
    } catch (error) {
      setLeaves([])
      calculateStats([])
    }
    setLoading(false)
  }

  const fetchEmployees = async () => {
    try {
      const { data } = await api.get('/employees')
      setEmployees(data.employees || data || [])
    } catch (error) {
      setEmployees([])
    }
  }

  const calculateStats = (data) => {
    setStats({
      pending: data.filter(l => l.status === 'pending').length,
      approved: data.filter(l => l.status === 'approved').length,
      rejected: data.filter(l => l.status === 'rejected').length
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/leaves', formData)
      toast.success('Leave request submitted')
      setShowModal(false)
      setFormData({ employee: '', leaveType: 'casual', fromDate: '', toDate: '', reason: '', isHalfDay: false })
      fetchLeaves()
    } catch (error) {
      // Error handled by interceptor
    }
  }

  const handleApprove = async (id, status) => {
    try {
      await api.put(`/leaves/${id}/approve`, { status })
      toast.success(`Leave ${status}`)
      fetchLeaves()
    } catch (error) {
      // Error handled by interceptor
    }
  }

  const getStatusBadge = (status) => {
    const badges = { 'pending': 'badge-warning', 'approved': 'badge-success', 'rejected': 'badge-danger', 'cancelled': 'badge-gray' }
    return badges[status] || 'badge-gray'
  }

  const getLeaveTypeBadge = (type) => {
    const colors = { 'casual': 'bg-blue-100 text-blue-700', 'sick': 'bg-red-100 text-red-700', 'earned': 'bg-green-100 text-green-700', 'unpaid': 'bg-gray-100 text-gray-700' }
    return colors[type] || 'bg-gray-100 text-gray-700'
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Leave Management</h1>
          <p className="text-gray-500">Manage leave requests and approvals</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          <HiOutlinePlus className="w-5 h-5" />
          Apply Leave
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card bg-yellow-50 border-yellow-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-yellow-600">Pending</p>
              <p className="text-3xl font-bold text-yellow-700">{stats.pending}</p>
            </div>
            <div className="p-3 bg-yellow-500 rounded-xl">
              <HiOutlineCalendar className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
        <div className="card bg-green-50 border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-600">Approved</p>
              <p className="text-3xl font-bold text-green-700">{stats.approved}</p>
            </div>
            <div className="p-3 bg-green-500 rounded-xl">
              <HiOutlineCheck className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
        <div className="card bg-red-50 border-red-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-red-600">Rejected</p>
              <p className="text-3xl font-bold text-red-700">{stats.rejected}</p>
            </div>
            <div className="p-3 bg-red-500 rounded-xl">
              <HiOutlineX className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="card">
        <div className="flex items-center gap-4">
          <HiOutlineFilter className="w-5 h-5 text-gray-400" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-auto">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Leave requests table */}
      <div className="card p-0">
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
                  <th>Leave Type</th>
                  <th>Duration</th>
                  <th>Days</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leaves.map((leave) => (
                  <tr key={leave._id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                          <HiOutlineUserCircle className="w-6 h-6 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{leave.employee.firstName} {leave.employee.lastName}</p>
                          <p className="text-xs text-gray-500">{leave.employee.department?.name}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getLeaveTypeBadge(leave.leaveType)}`}>
                        {leave.leaveType.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <p className="text-sm">{new Date(leave.fromDate).toLocaleDateString('en-IN')}</p>
                      <p className="text-xs text-gray-500">to {new Date(leave.toDate).toLocaleDateString('en-IN')}</p>
                    </td>
                    <td><span className="font-medium">{leave.totalDays}</span></td>
                    <td>
                      <p className="text-sm max-w-[200px] truncate" title={leave.reason}>{leave.reason}</p>
                    </td>
                    <td><span className={`badge ${getStatusBadge(leave.status)}`}>{leave.status}</span></td>
                    <td>
                      {leave.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <button onClick={() => handleApprove(leave._id, 'approved')} className="p-2 hover:bg-green-100 rounded-lg" title="Approve">
                            <HiOutlineCheck className="w-5 h-5 text-green-600" />
                          </button>
                          <button onClick={() => handleApprove(leave._id, 'rejected')} className="p-2 hover:bg-red-100 rounded-lg" title="Reject">
                            <HiOutlineX className="w-5 h-5 text-red-600" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Apply Leave Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Apply for Leave">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="input-label">Employee *</label>
            <select value={formData.employee} onChange={(e) => setFormData({ ...formData, employee: e.target.value })} className="input" required>
              <option value="">Select Employee</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="input-label">Leave Type *</label>
            <select value={formData.leaveType} onChange={(e) => setFormData({ ...formData, leaveType: e.target.value })} className="input">
              <option value="casual">Casual Leave</option>
              <option value="sick">Sick Leave</option>
              <option value="earned">Earned Leave</option>
              <option value="unpaid">Unpaid Leave</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">From Date *</label>
              <input type="date" value={formData.fromDate} onChange={(e) => setFormData({ ...formData, fromDate: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="input-label">To Date *</label>
              <input type="date" value={formData.toDate} onChange={(e) => setFormData({ ...formData, toDate: e.target.value })} className="input" required />
            </div>
          </div>
          <div>
            <label className="input-label">Reason *</label>
            <textarea value={formData.reason} onChange={(e) => setFormData({ ...formData, reason: e.target.value })} className="input" rows="3" required></textarea>
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="halfDay" checked={formData.isHalfDay} onChange={(e) => setFormData({ ...formData, isHalfDay: e.target.checked })} className="w-4 h-4 text-primary-600 rounded" />
            <label htmlFor="halfDay" className="text-sm text-gray-700">Half Day Leave</label>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
            <button type="submit" className="btn btn-primary">Submit Request</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
