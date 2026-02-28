import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import {
  HiOutlineCurrencyRupee, HiOutlineCheck, HiOutlineX,
  HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineClock,
  HiOutlineExclamation, HiOutlineChartBar, HiOutlineFilter,
  HiOutlineCash
} from 'react-icons/hi'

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

const PIE_COLORS = ['#3B82F6', '#F59E0B', '#10B981', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#6366F1', '#84CC16', '#F97316']

export default function HRExpenses() {
  const [claims, setClaims] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState('all')
  const [actionLoading, setActionLoading] = useState(null)
  const [rejectModal, setRejectModal] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [activeTab, setActiveTab] = useState('claims') // 'claims' | 'reports'
  const [reports, setReports] = useState(null)
  const [reportPeriod, setReportPeriod] = useState('month')

  useEffect(() => {
    fetchClaims()
  }, [activeFilter])

  useEffect(() => {
    if (activeTab === 'reports') fetchReports()
  }, [activeTab, reportPeriod])

  const fetchClaims = async () => {
    try {
      setLoading(true)
      const params = activeFilter !== 'all' ? `?status=${activeFilter}` : ''
      const { data } = await api.get(`/expenses/all-claims${params}`)
      setClaims(data.claims || [])
      setStats(data.stats || {})
    } catch (err) {
      console.error('Failed to load claims')
    } finally {
      setLoading(false)
    }
  }

  const fetchReports = async () => {
    try {
      const { data } = await api.get(`/expenses/reports?period=${reportPeriod}`)
      setReports(data)
    } catch (err) {
      console.error('Failed to load reports')
    }
  }

  const handleApprove = async (claimId) => {
    try {
      setActionLoading(claimId)
      await api.put(`/expenses/all-claims/${claimId}/approve`, { remarks: '' })
      toast.success('Claim approved by HR')
      await fetchClaims()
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
      await api.put(`/expenses/all-claims/${rejectModal}/reject`, { reason: rejectReason })
      toast.success('Claim rejected')
      setRejectModal(null)
      setRejectReason('')
      await fetchClaims()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject')
    } finally {
      setActionLoading(null)
    }
  }

  const handleMarkPaid = async (claimId) => {
    try {
      setActionLoading(claimId)
      await api.put(`/expenses/all-claims/${claimId}/mark-paid`, {})
      toast.success('Claim marked as paid')
      await fetchClaims()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to mark as paid')
    } finally {
      setActionLoading(null)
    }
  }

  const getStatusBadge = (status) => {
    const map = {
      'pending': { label: 'Pending (Manager)', color: 'bg-yellow-100 text-yellow-700' },
      'manager-approved': { label: 'Manager Approved', color: 'bg-blue-100 text-blue-700' },
      'hr-approved': { label: 'HR Approved', color: 'bg-green-100 text-green-700' },
      'rejected': { label: 'Rejected', color: 'bg-red-100 text-red-700' },
      'paid': { label: 'Paid', color: 'bg-emerald-100 text-emerald-700' },
    }
    return map[status] || { label: status, color: 'bg-gray-100 text-gray-700' }
  }

  const statusFilters = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'manager-approved', label: 'Manager Approved', count: stats.managerApproved },
    { key: 'hr-approved', label: 'HR Approved' },
    { key: 'rejected', label: 'Rejected' },
    { key: 'paid', label: 'Paid' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Expense Management</h1>
          <p className="text-gray-500">Manage all employee expense claims and reimbursements</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('claims')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeTab === 'claims' ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            Claims
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors flex items-center gap-2 ${
              activeTab === 'reports' ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <HiOutlineChartBar className="w-4 h-4" />
            Reports
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-blue-50 rounded-2xl p-4 text-center border border-blue-100">
          <p className="text-xl font-bold text-blue-700">₹{(stats.totalAmount || 0).toLocaleString('en-IN')}</p>
          <p className="text-xs text-blue-600 font-medium mt-1">Total ({stats.total || 0})</p>
        </div>
        <div className="bg-yellow-50 rounded-2xl p-4 text-center border border-yellow-100">
          <p className="text-xl font-bold text-yellow-700">₹{(stats.pendingAmount || 0).toLocaleString('en-IN')}</p>
          <p className="text-xs text-yellow-600 font-medium mt-1">Pending ({stats.pending || 0})</p>
        </div>
        <div className="bg-indigo-50 rounded-2xl p-4 text-center border border-indigo-100">
          <p className="text-xl font-bold text-indigo-700">₹{(stats.managerApprovedAmount || 0).toLocaleString('en-IN')}</p>
          <p className="text-xs text-indigo-600 font-medium mt-1">Awaiting HR ({stats.managerApproved || 0})</p>
        </div>
        <div className="bg-green-50 rounded-2xl p-4 text-center border border-green-100">
          <p className="text-xl font-bold text-green-700">₹{(stats.hrApprovedAmount || 0).toLocaleString('en-IN')}</p>
          <p className="text-xs text-green-600 font-medium mt-1">Approved ({stats.hrApproved || 0})</p>
        </div>
        <div className="bg-emerald-50 rounded-2xl p-4 text-center border border-emerald-100">
          <p className="text-xl font-bold text-emerald-700">₹{(stats.paidAmount || 0).toLocaleString('en-IN')}</p>
          <p className="text-xs text-emerald-600 font-medium mt-1">Paid ({stats.paid || 0})</p>
        </div>
      </div>

      {/* Claims Tab */}
      {activeTab === 'claims' && (
        <>
          {/* Filter Tabs */}
          <div className="flex gap-2 flex-wrap">
            {statusFilters.map(f => (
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
                  }`}>{f.count}</span>
                )}
              </button>
            ))}
          </div>

          {/* Claims List */}
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : claims.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
              <HiOutlineCurrencyRupee className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No expense claims found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {claims.map(claim => {
                const badge = getStatusBadge(claim.status)
                const isProcessing = actionLoading === claim._id

                return (
                  <div key={claim._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
                            <span className="text-lg font-bold text-white">
                              {claim.employee?.firstName?.charAt(0)}{claim.employee?.lastName?.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-800 text-lg">
                              {claim.employee?.firstName} {claim.employee?.lastName}
                            </h3>
                            <p className="text-sm text-gray-500">
                              {claim.employee?.designation} • {claim.employee?.department?.name} • {claim.employee?.employeeCode}
                            </p>
                          </div>
                        </div>
                        <span className={`px-3 py-1.5 text-xs font-medium rounded-lg ${badge.color}`}>
                          {badge.label}
                        </span>
                      </div>

                      <div className="mt-4 ml-16 grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Claim</p>
                          <p className="text-sm font-medium text-gray-800">{claim.title}</p>
                          <span className="text-xs text-gray-400">{claim.claimNumber}</span>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Type</p>
                          <span className={`px-2.5 py-1 text-xs font-medium rounded-lg capitalize ${claimTypeColors[claim.claimType] || 'bg-gray-100 text-gray-600'}`}>
                            {claim.claimType}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Amount</p>
                          <p className="text-lg font-bold text-gray-800">₹{claim.amount.toLocaleString('en-IN')}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Bill Date</p>
                          <p className="text-sm font-medium text-gray-800">
                            {new Date(claim.billDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Manager</p>
                          <p className={`text-sm font-medium capitalize ${
                            claim.managerApproval?.status === 'approved' ? 'text-green-600' :
                            claim.managerApproval?.status === 'rejected' ? 'text-red-600' : 'text-yellow-600'
                          }`}>
                            {claim.managerApproval?.status || 'Pending'}
                          </p>
                        </div>
                      </div>

                      {claim.description && (
                        <div className="mt-3 ml-16">
                          <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">{claim.description}</p>
                        </div>
                      )}

                      {claim.rejectionReason && (
                        <div className="mt-3 ml-16 bg-red-50 rounded-lg p-3 border border-red-100">
                          <p className="text-sm text-red-700">Rejected: {claim.rejectionReason}</p>
                        </div>
                      )}

                      <div className="mt-2 ml-16 text-xs text-gray-400">
                        Submitted: {new Date(claim.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>

                      {/* Action Buttons */}
                      {(claim.status === 'manager-approved' || claim.status === 'pending') && (
                        <div className="mt-4 ml-16 flex items-center gap-3">
                          <button
                            onClick={() => handleApprove(claim._id)}
                            disabled={isProcessing}
                            className="flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors font-medium text-sm disabled:opacity-50 shadow-sm"
                          >
                            <HiOutlineCheck className="w-4 h-4" />
                            {isProcessing ? 'Processing...' : 'Approve'}
                          </button>
                          <button
                            onClick={() => { setRejectModal(claim._id); setRejectReason('') }}
                            disabled={isProcessing}
                            className="flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-medium text-sm disabled:opacity-50 shadow-sm"
                          >
                            <HiOutlineX className="w-4 h-4" />
                            Reject
                          </button>
                        </div>
                      )}

                      {claim.status === 'hr-approved' && (
                        <div className="mt-4 ml-16">
                          <button
                            onClick={() => handleMarkPaid(claim._id)}
                            disabled={isProcessing}
                            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors font-medium text-sm disabled:opacity-50 shadow-sm"
                          >
                            <HiOutlineCash className="w-4 h-4" />
                            {isProcessing ? 'Processing...' : 'Mark as Paid'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* Reports Tab */}
      {activeTab === 'reports' && reports && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-gray-700">Period:</label>
            <select
              value={reportPeriod}
              onChange={(e) => setReportPeriod(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="month">This Month</option>
              <option value="quarter">This Quarter</option>
              <option value="year">This Year</option>
            </select>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 text-center">
              <p className="text-3xl font-bold text-primary-600">{reports.totalClaims}</p>
              <p className="text-sm text-gray-500 mt-1">Total Claims</p>
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 text-center">
              <p className="text-3xl font-bold text-primary-600">₹{(reports.totalAmount || 0).toLocaleString('en-IN')}</p>
              <p className="text-sm text-gray-500 mt-1">Total Amount</p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* By Type Pie */}
            {reports.byType?.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">By Expense Type</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={reports.byType} dataKey="amount" nameKey="type" cx="50%" cy="50%" outerRadius={100} label={({ type, amount }) => `${type}: ₹${amount.toLocaleString('en-IN')}`}>
                      {reports.byType.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => `₹${v.toLocaleString('en-IN')}`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Monthly Trend Bar */}
            {reports.monthlyTrend?.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Monthly Trend</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={reports.monthlyTrend}>
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(v) => `₹${v.toLocaleString('en-IN')}`} />
                    <Bar dataKey="amount" fill="#3B82F6" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* By Department */}
            {reports.byDepartment?.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">By Department</h3>
                <div className="space-y-3">
                  {reports.byDepartment.map((d, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <span className="font-medium text-gray-700">{d.department}</span>
                      <div className="text-right">
                        <p className="font-bold text-gray-800">₹{d.amount.toLocaleString('en-IN')}</p>
                        <p className="text-xs text-gray-500">{d.count} claims</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* By Status */}
            {reports.byStatus?.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">By Status</h3>
                <div className="space-y-3">
                  {reports.byStatus.map((s, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <span className="font-medium text-gray-700 capitalize">{s.status}</span>
                      <div className="text-right">
                        <p className="font-bold text-gray-800">₹{s.amount.toLocaleString('en-IN')}</p>
                        <p className="text-xs text-gray-500">{s.count} claims</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800">Reject Expense Claim</h3>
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
                {actionLoading === rejectModal ? 'Rejecting...' : 'Reject Claim'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
