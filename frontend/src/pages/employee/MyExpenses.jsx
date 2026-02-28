import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import {
  HiOutlineCurrencyRupee, HiOutlinePlus, HiOutlineX,
  HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineClock,
  HiOutlineExclamationCircle, HiOutlineDocumentText,
  HiOutlinePhotograph, HiOutlineEye
} from 'react-icons/hi'

const claimTypes = [
  { value: 'travel', label: 'Travel' },
  { value: 'food', label: 'Food & Meals' },
  { value: 'internet', label: 'Internet' },
  { value: 'phone', label: 'Phone / Mobile' },
  { value: 'medical', label: 'Medical' },
  { value: 'accommodation', label: 'Accommodation' },
  { value: 'transport', label: 'Local Transport' },
  { value: 'office-supplies', label: 'Office Supplies' },
  { value: 'training', label: 'Training / Courses' },
  { value: 'other', label: 'Other' },
]

const claimTypeColors = {
  'travel': 'bg-blue-50 text-blue-700',
  'food': 'bg-orange-50 text-orange-700',
  'internet': 'bg-purple-50 text-purple-700',
  'phone': 'bg-indigo-50 text-indigo-700',
  'medical': 'bg-red-50 text-red-700',
  'accommodation': 'bg-teal-50 text-teal-700',
  'transport': 'bg-cyan-50 text-cyan-700',
  'office-supplies': 'bg-gray-100 text-gray-700',
  'training': 'bg-green-50 text-green-700',
  'other': 'bg-gray-50 text-gray-600'
}

export default function MyExpenses() {
  const [loading, setLoading] = useState(true)
  const [claims, setClaims] = useState([])
  const [stats, setStats] = useState({})
  const [showModal, setShowModal] = useState(false)
  const [viewClaim, setViewClaim] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [filter, setFilter] = useState('all')
  const [formData, setFormData] = useState({
    title: '',
    claimType: 'travel',
    description: '',
    amount: '',
    billDate: '',
    billNumber: '',
  })

  useEffect(() => {
    fetchClaims()
  }, [filter])

  const fetchClaims = async () => {
    try {
      setLoading(true)
      const params = filter !== 'all' ? `?status=${filter}` : ''
      const { data } = await api.get(`/expenses/my-claims${params}`)
      setClaims(data.claims || [])
      setStats(data.stats || {})
    } catch (error) {
      console.error('Failed to fetch claims')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.title || !formData.amount || !formData.billDate) {
      toast.error('Please fill all required fields')
      return
    }
    try {
      setSubmitting(true)
      await api.post('/expenses/my-claims', {
        ...formData,
        amount: parseFloat(formData.amount)
      })
      toast.success('Expense claim submitted successfully!')
      setShowModal(false)
      setFormData({ title: '', claimType: 'travel', description: '', amount: '', billDate: '', billNumber: '' })
      fetchClaims()
    } catch (error) {
      // handled by interceptor
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = async (id) => {
    if (!confirm('Are you sure you want to cancel this claim?')) return
    try {
      await api.put(`/expenses/my-claims/${id}/cancel`)
      toast.success('Claim cancelled')
      fetchClaims()
    } catch (error) {
      // handled by interceptor
    }
  }

  const getStatusBadge = (status) => {
    const styles = {
      'pending': 'bg-yellow-100 text-yellow-700',
      'manager-approved': 'bg-blue-100 text-blue-700',
      'hr-approved': 'bg-green-100 text-green-700',
      'rejected': 'bg-red-100 text-red-700',
      'paid': 'bg-emerald-100 text-emerald-700',
      'draft': 'bg-gray-100 text-gray-600'
    }
    return styles[status] || 'bg-gray-100 text-gray-700'
  }

  const getStatusLabel = (status) => {
    const labels = {
      'pending': 'Pending',
      'manager-approved': 'Manager Approved',
      'hr-approved': 'HR Approved',
      'rejected': 'Rejected',
      'paid': 'Paid',
      'draft': 'Draft'
    }
    return labels[status] || status
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'hr-approved': case 'paid': return <HiOutlineCheckCircle className="w-4 h-4 text-green-600" />
      case 'manager-approved': return <HiOutlineCheckCircle className="w-4 h-4 text-blue-600" />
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
          <h1 className="text-2xl font-bold text-gray-800">My Expenses</h1>
          <p className="text-gray-500 mt-1">Submit and track your expense claims</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-5 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors shadow-md"
        >
          <HiOutlinePlus className="w-5 h-5" />
          New Claim
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-blue-50 rounded-2xl p-4 text-center border border-blue-100">
          <p className="text-2xl font-bold text-blue-700">₹{(stats.totalAmount || 0).toLocaleString('en-IN')}</p>
          <p className="text-sm text-blue-600 font-medium mt-1">Total Claims</p>
        </div>
        <div className="bg-yellow-50 rounded-2xl p-4 text-center border border-yellow-100">
          <p className="text-2xl font-bold text-yellow-700">₹{(stats.pendingAmount || 0).toLocaleString('en-IN')}</p>
          <p className="text-sm text-yellow-600 font-medium mt-1">Pending ({stats.pending || 0})</p>
        </div>
        <div className="bg-green-50 rounded-2xl p-4 text-center border border-green-100">
          <p className="text-2xl font-bold text-green-700">₹{(stats.approvedAmount || 0).toLocaleString('en-IN')}</p>
          <p className="text-sm text-green-600 font-medium mt-1">Approved ({stats.approved || 0})</p>
        </div>
        <div className="bg-emerald-50 rounded-2xl p-4 text-center border border-emerald-100">
          <p className="text-2xl font-bold text-emerald-700">₹{(stats.paidAmount || 0).toLocaleString('en-IN')}</p>
          <p className="text-sm text-emerald-600 font-medium mt-1">Paid ({stats.paid || 0})</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'pending', 'manager-approved', 'hr-approved', 'rejected', 'paid'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
              filter === f ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            {f === 'all' ? 'All' : getStatusLabel(f)}
          </button>
        ))}
      </div>

      {/* Claims List */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : claims.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <HiOutlineCurrencyRupee className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No expense claims found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {claims.map((claim) => (
              <div key={claim._id} className="p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      {getStatusIcon(claim.status)}
                      <span className="font-semibold text-gray-800">{claim.title}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(claim.status)}`}>
                        {getStatusLabel(claim.status)}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${claimTypeColors[claim.claimType] || 'bg-gray-100 text-gray-600'}`}>
                        {claim.claimType}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                      <span className="font-bold text-gray-800 text-lg">₹{claim.amount.toLocaleString('en-IN')}</span>
                      <span>Bill: {new Date(claim.billDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      {claim.billNumber && <span>#{claim.billNumber}</span>}
                      <span className="text-xs text-gray-400">{claim.claimNumber}</span>
                    </div>
                    {claim.description && (
                      <p className="text-sm text-gray-600 mt-2">{claim.description}</p>
                    )}
                    {claim.rejectionReason && (
                      <p className="text-sm text-red-600 mt-1 bg-red-50 rounded-lg px-3 py-2">
                        Reason: {claim.rejectionReason}
                      </p>
                    )}
                    {/* Approval timeline */}
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                      <span>Submitted: {new Date(claim.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                      {claim.managerApproval?.status === 'approved' && (
                        <span className="text-blue-500">✓ Manager</span>
                      )}
                      {claim.hrApproval?.status === 'approved' && (
                        <span className="text-green-500">✓ HR</span>
                      )}
                      {claim.status === 'paid' && (
                        <span className="text-emerald-500">✓ Paid</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setViewClaim(claim)}
                      className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"
                      title="View details"
                    >
                      <HiOutlineEye className="w-5 h-5" />
                    </button>
                    {claim.status === 'pending' && (
                      <button
                        onClick={() => handleCancel(claim._id)}
                        className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg text-sm font-medium transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit Claim Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
              <h2 className="text-xl font-bold text-gray-800">Submit Expense Claim</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <HiOutlineX className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Client meeting travel expense"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Claim Type *</label>
                  <select
                    value={formData.claimType}
                    onChange={(e) => setFormData({ ...formData, claimType: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    {claimTypes.map(ct => (
                      <option key={ct.value} value={ct.value}>{ct.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bill Date *</label>
                  <input
                    type="date"
                    value={formData.billDate}
                    onChange={(e) => setFormData({ ...formData, billDate: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bill / Invoice Number</label>
                  <input
                    type="text"
                    value={formData.billNumber}
                    onChange={(e) => setFormData({ ...formData, billNumber: e.target.value })}
                    placeholder="INV-001"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  placeholder="Describe your expense..."
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors font-medium disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Detail Modal */}
      {viewClaim && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
              <h2 className="text-xl font-bold text-gray-800">Claim Details</h2>
              <button onClick={() => setViewClaim(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <HiOutlineX className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">{viewClaim.claimNumber}</span>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(viewClaim.status)}`}>
                  {getStatusLabel(viewClaim.status)}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-gray-800">{viewClaim.title}</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Type</p>
                  <p className="font-medium capitalize">{viewClaim.claimType}</p>
                </div>
                <div>
                  <p className="text-gray-500">Amount</p>
                  <p className="font-bold text-xl text-gray-800">₹{viewClaim.amount.toLocaleString('en-IN')}</p>
                </div>
                <div>
                  <p className="text-gray-500">Bill Date</p>
                  <p className="font-medium">{new Date(viewClaim.billDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                </div>
                <div>
                  <p className="text-gray-500">Bill Number</p>
                  <p className="font-medium">{viewClaim.billNumber || '-'}</p>
                </div>
              </div>
              {viewClaim.description && (
                <div>
                  <p className="text-sm text-gray-500 mb-1">Description</p>
                  <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">{viewClaim.description}</p>
                </div>
              )}
              {/* Approval Timeline */}
              <div className="border-t border-gray-100 pt-4">
                <p className="text-sm font-medium text-gray-700 mb-3">Approval Status</p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      viewClaim.managerApproval?.status === 'approved' ? 'bg-green-100' :
                      viewClaim.managerApproval?.status === 'rejected' ? 'bg-red-100' : 'bg-yellow-100'
                    }`}>
                      {viewClaim.managerApproval?.status === 'approved' ? 
                        <HiOutlineCheckCircle className="w-5 h-5 text-green-600" /> :
                        viewClaim.managerApproval?.status === 'rejected' ?
                        <HiOutlineXCircle className="w-5 h-5 text-red-600" /> :
                        <HiOutlineClock className="w-5 h-5 text-yellow-600" />
                      }
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700">Manager Approval</p>
                      <p className="text-xs text-gray-500 capitalize">{viewClaim.managerApproval?.status || 'Pending'}</p>
                      {viewClaim.managerApproval?.remarks && (
                        <p className="text-xs text-gray-400 mt-0.5">{viewClaim.managerApproval.remarks}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      viewClaim.hrApproval?.status === 'approved' ? 'bg-green-100' :
                      viewClaim.hrApproval?.status === 'rejected' ? 'bg-red-100' : 'bg-gray-100'
                    }`}>
                      {viewClaim.hrApproval?.status === 'approved' ? 
                        <HiOutlineCheckCircle className="w-5 h-5 text-green-600" /> :
                        viewClaim.hrApproval?.status === 'rejected' ?
                        <HiOutlineXCircle className="w-5 h-5 text-red-600" /> :
                        <HiOutlineClock className="w-5 h-5 text-gray-400" />
                      }
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700">HR Approval</p>
                      <p className="text-xs text-gray-500 capitalize">{viewClaim.hrApproval?.status || 'Pending'}</p>
                      {viewClaim.hrApproval?.remarks && (
                        <p className="text-xs text-gray-400 mt-0.5">{viewClaim.hrApproval.remarks}</p>
                      )}
                    </div>
                  </div>
                  {viewClaim.status === 'paid' && (
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center bg-emerald-100">
                        <HiOutlineCurrencyRupee className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700">Payment</p>
                        <p className="text-xs text-emerald-600">Paid</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              {viewClaim.rejectionReason && (
                <div className="bg-red-50 rounded-lg p-3 border border-red-100">
                  <p className="text-sm font-medium text-red-700">Rejection Reason</p>
                  <p className="text-sm text-red-600 mt-1">{viewClaim.rejectionReason}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
