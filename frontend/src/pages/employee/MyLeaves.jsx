import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import {
  HiOutlineCalendar, HiOutlinePlus, HiOutlineX,
  HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineClock,
  HiOutlineExclamationCircle
} from 'react-icons/hi'

export default function MyLeaves() {
  const [loading, setLoading] = useState(true)
  const [leaves, setLeaves] = useState([])
  const [leaveBalance, setLeaveBalance] = useState(null)
  const [showApplyModal, setShowApplyModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [filter, setFilter] = useState('all')
  const [formData, setFormData] = useState({
    leaveType: 'casual',
    fromDate: '',
    toDate: '',
    reason: '',
    isHalfDay: false,
    halfDayType: 'first-half'
  })

  useEffect(() => {
    fetchData()
  }, [filter])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [leavesRes, balanceRes] = await Promise.all([
        api.get(`/employee-self/leaves${filter !== 'all' ? `?status=${filter}` : ''}`),
        api.get('/employee-self/leave-balance')
      ])
      setLeaves(leavesRes.data || [])
      setLeaveBalance(balanceRes.data?.leaveBalance || null)
    } catch (error) {
      console.error('Failed to fetch leaves')
    } finally {
      setLoading(false)
    }
  }

  const handleApply = async (e) => {
    e.preventDefault()
    if (!formData.fromDate || !formData.toDate || !formData.reason) {
      toast.error('Please fill all required fields')
      return
    }

    try {
      setSubmitting(true)
      await api.post('/employee-self/leaves', formData)
      toast.success('Leave applied successfully!')
      setShowApplyModal(false)
      setFormData({ leaveType: 'casual', fromDate: '', toDate: '', reason: '', isHalfDay: false, halfDayType: 'first-half' })
      fetchData()
    } catch (error) {
      // Error handled by interceptor
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = async (id) => {
    if (!confirm('Are you sure you want to cancel this leave?')) return
    try {
      await api.put(`/employee-self/leaves/${id}/cancel`)
      toast.success('Leave cancelled successfully')
      fetchData()
    } catch (error) {
      // Error handled by interceptor
    }
  }

  const getStatusBadge = (status) => {
    const styles = {
      'approved': 'bg-green-100 text-green-700',
      'pending': 'bg-yellow-100 text-yellow-700',
      'rejected': 'bg-red-100 text-red-700',
      'cancelled': 'bg-gray-100 text-gray-700'
    }
    return styles[status] || 'bg-gray-100 text-gray-700'
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'approved': return <HiOutlineCheckCircle className="w-4 h-4 text-green-600" />
      case 'pending': return <HiOutlineClock className="w-4 h-4 text-yellow-600" />
      case 'rejected': return <HiOutlineXCircle className="w-4 h-4 text-red-600" />
      default: return <HiOutlineExclamationCircle className="w-4 h-4 text-gray-600" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Leaves</h1>
          <p className="text-gray-500 mt-1">Manage your leave requests</p>
        </div>
        <button
          onClick={() => setShowApplyModal(true)}
          className="flex items-center gap-2 px-5 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors shadow-md"
        >
          <HiOutlinePlus className="w-5 h-5" />
          Apply Leave
        </button>
      </div>

      {/* Leave Balance Cards */}
      {leaveBalance && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 rounded-2xl p-4 text-center border border-blue-100">
            <p className="text-3xl font-bold text-blue-700">{leaveBalance.casual || 0}</p>
            <p className="text-sm text-blue-600 font-medium mt-1">Casual Leave</p>
          </div>
          <div className="bg-green-50 rounded-2xl p-4 text-center border border-green-100">
            <p className="text-3xl font-bold text-green-700">{leaveBalance.sick || 0}</p>
            <p className="text-sm text-green-600 font-medium mt-1">Sick Leave</p>
          </div>
          <div className="bg-purple-50 rounded-2xl p-4 text-center border border-purple-100">
            <p className="text-3xl font-bold text-purple-700">{leaveBalance.earned || 0}</p>
            <p className="text-sm text-purple-600 font-medium mt-1">Earned Leave</p>
          </div>
          <div className="bg-gray-50 rounded-2xl p-4 text-center border border-gray-200">
            <p className="text-3xl font-bold text-gray-700">{leaveBalance.unpaid || 0}</p>
            <p className="text-sm text-gray-600 font-medium mt-1">Unpaid Leave</p>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'pending', 'approved', 'rejected', 'cancelled'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
              filter === f ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Leave List */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : leaves.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <HiOutlineCalendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No leave requests found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {leaves.map((leave) => (
              <div key={leave._id} className="p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(leave.status)}
                      <span className="font-semibold text-gray-800 capitalize">{leave.leaveType} Leave</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusBadge(leave.status)}`}>
                        {leave.status}
                      </span>
                      {leave.isHalfDay && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
                          Half Day
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                      <span>
                        {new Date(leave.fromDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        {' → '}
                        {new Date(leave.toDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                      <span className="font-medium text-gray-700">{leave.totalDays} day{leave.totalDays > 1 ? 's' : ''}</span>
                    </div>
                    <p className="text-sm text-gray-600 mt-2">{leave.reason}</p>
                    {leave.rejectionReason && (
                      <p className="text-sm text-red-600 mt-1">Reason: {leave.rejectionReason}</p>
                    )}
                    {leave.approvedBy && (
                      <p className="text-xs text-gray-400 mt-1">
                        {leave.status === 'approved' ? 'Approved' : 'Processed'} by: {leave.approvedBy.name}
                      </p>
                    )}
                  </div>
                  {(leave.status === 'pending' || leave.status === 'approved') && (
                    <button
                      onClick={() => handleCancel(leave._id)}
                      className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg text-sm font-medium transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Apply Leave Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">Apply for Leave</h2>
              <button onClick={() => setShowApplyModal(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <HiOutlineX className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleApply} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Leave Type *</label>
                <select
                  value={formData.leaveType}
                  onChange={(e) => setFormData({ ...formData, leaveType: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="casual">Casual Leave ({leaveBalance?.casual || 0} remaining)</option>
                  <option value="sick">Sick Leave ({leaveBalance?.sick || 0} remaining)</option>
                  <option value="earned">Earned Leave ({leaveBalance?.earned || 0} remaining)</option>
                  <option value="unpaid">Unpaid Leave</option>
                </select>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="halfDay"
                  checked={formData.isHalfDay}
                  onChange={(e) => setFormData({ ...formData, isHalfDay: e.target.checked })}
                  className="w-4 h-4 text-primary-600 rounded"
                />
                <label htmlFor="halfDay" className="text-sm text-gray-700">Half Day</label>
                {formData.isHalfDay && (
                  <select
                    value={formData.halfDayType}
                    onChange={(e) => setFormData({ ...formData, halfDayType: e.target.value })}
                    className="ml-auto px-3 py-1 border border-gray-200 rounded-lg text-sm"
                  >
                    <option value="first-half">First Half</option>
                    <option value="second-half">Second Half</option>
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">From Date *</label>
                  <input
                    type="date"
                    value={formData.fromDate}
                    onChange={(e) => setFormData({ ...formData, fromDate: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">To Date *</label>
                  <input
                    type="date"
                    value={formData.toDate}
                    onChange={(e) => setFormData({ ...formData, toDate: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
                <textarea
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  rows={3}
                  placeholder="Enter reason for leave..."
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                  required
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors font-medium disabled:opacity-50"
                >
                  {submitting ? 'Applying...' : 'Apply Leave'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
