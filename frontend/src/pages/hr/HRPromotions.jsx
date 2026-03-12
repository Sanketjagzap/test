import { useState, useEffect } from 'react'
import api from '../../utils/api'

const statusColors = {
  'draft': 'bg-gray-100 text-gray-800',
  'pending': 'bg-yellow-100 text-yellow-800',
  'approved': 'bg-green-100 text-green-800',
  'rejected': 'bg-red-100 text-red-800',
  'on-hold': 'bg-blue-100 text-blue-800'
}

const typeLabels = {
  'promotion': 'Promotion',
  'lateral-transfer': 'Lateral Transfer',
  'demotion': 'Demotion',
  'role-change': 'Role Change'
}

export default function HRPromotions() {
  const [promotions, setPromotions] = useState([])
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [selectedPromo, setSelectedPromo] = useState(null)

  const [form, setForm] = useState({
    employee: '', type: 'promotion', currentDesignation: '', proposedDesignation: '',
    currentDepartment: '', proposedDepartment: '', currentGrade: '', proposedGrade: '',
    currentCTC: '', proposedCTC: '', reason: '', performanceRating: 3,
    yearsInCurrentRole: '', achievements: '', effectiveDate: '', notes: ''
  })

  useEffect(() => { fetchData() }, [statusFilter])

  const fetchData = async () => {
    try {
      const params = {}
      if (statusFilter) params.status = statusFilter
      const [promoRes, empRes, deptRes] = await Promise.all([
        api.get('/promotions', { params }),
        api.get('/employees'),
        api.get('/departments')
      ])
      setPromotions(promoRes.data.promotions || [])
      setEmployees(empRes.data.employees || empRes.data || [])
      setDepartments(deptRes.data.departments || deptRes.data || [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEmployeeSelect = (empId) => {
    const emp = employees.find(e => e._id === empId)
    if (emp) {
      setForm({
        ...form, employee: empId,
        currentDesignation: emp.designation || '',
        currentDepartment: emp.department?._id || emp.department || '',
        currentCTC: emp.salary?.ctc || emp.ctc || ''
      })
    } else {
      setForm({ ...form, employee: empId })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const payload = { ...form }
      if (payload.currentCTC) payload.currentCTC = Number(payload.currentCTC)
      if (payload.proposedCTC) payload.proposedCTC = Number(payload.proposedCTC)
      if (payload.yearsInCurrentRole) payload.yearsInCurrentRole = Number(payload.yearsInCurrentRole)

      await api.post('/promotions', payload)
      setShowForm(false)
      setForm({ employee: '', type: 'promotion', currentDesignation: '', proposedDesignation: '', currentDepartment: '', proposedDepartment: '', currentGrade: '', proposedGrade: '', currentCTC: '', proposedCTC: '', reason: '', performanceRating: 3, yearsInCurrentRole: '', achievements: '', effectiveDate: '', notes: '' })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating request')
    }
  }

  const handleApprove = async (id) => {
    const comments = prompt('Approval comments (optional):')
    try {
      await api.put(`/promotions/${id}/approve`, { comments })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error approving')
    }
  }

  const handleReject = async (id) => {
    const reason = prompt('Rejection reason:')
    if (!reason) return
    try {
      await api.put(`/promotions/${id}/reject`, { reason })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error rejecting')
    }
  }

  const handleImplement = async (id) => {
    if (!window.confirm('Implement this promotion? Employee details and salary will be updated.')) return
    try {
      const { data } = await api.put(`/promotions/${id}/implement`)
      alert(data.message || 'Promotion implemented')
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error implementing')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this promotion request?')) return
    try {
      await api.delete(`/promotions/${id}`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error deleting')
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  )

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Promotions & Transfers</h2>
          <p className="text-gray-500 mt-1">Manage promotions, transfers, and career progressions</p>
        </div>
        <div className="flex gap-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-4 py-2 border rounded-lg">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">
            + New Request
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {[
          { label: 'Total', count: promotions.length, color: 'bg-blue-500' },
          { label: 'Pending', count: promotions.filter(p => p.approvalStatus === 'pending').length, color: 'bg-yellow-500' },
          { label: 'Approved', count: promotions.filter(p => p.approvalStatus === 'approved').length, color: 'bg-green-500' },
          { label: 'Implemented', count: promotions.filter(p => p.implemented).length, color: 'bg-purple-500' },
          { label: 'Rejected', count: promotions.filter(p => p.approvalStatus === 'rejected').length, color: 'bg-red-500' },
        ].map(card => (
          <div key={card.label} className="bg-white rounded-xl shadow-sm border p-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 ${card.color} rounded-lg flex items-center justify-center`}>
                <span className="text-white font-bold text-lg">{card.count}</span>
              </div>
              <span className="text-gray-600 font-medium">{card.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* List */}
      <div className="space-y-4">
        {promotions.map(promo => (
          <div key={promo._id} className="bg-white rounded-xl shadow-sm border p-5">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-semibold">{promo.employee?.firstName} {promo.employee?.lastName}</h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[promo.approvalStatus]}`}>{promo.approvalStatus}</span>
                  <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">{typeLabels[promo.type]}</span>
                  {promo.implemented && <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-medium">Implemented</span>}
                </div>
                <div className="flex flex-wrap gap-6 text-sm text-gray-600">
                  <div>
                    <span className="text-gray-400">From:</span> {promo.currentDesignation}
                    {promo.currentDepartment?.name && ` (${promo.currentDepartment.name})`}
                  </div>
                  <div className="text-primary-600 font-medium">→</div>
                  <div>
                    <span className="text-gray-400">To:</span> {promo.proposedDesignation}
                    {promo.proposedDepartment?.name && ` (${promo.proposedDepartment.name})`}
                  </div>
                </div>
                {(promo.currentCTC || promo.proposedCTC) && (
                  <div className="flex gap-6 text-sm mt-2">
                    {promo.currentCTC && <span className="text-gray-500">Current CTC: ₹{promo.currentCTC?.toLocaleString()}</span>}
                    {promo.proposedCTC && <span className="text-gray-500">Proposed CTC: ₹{promo.proposedCTC?.toLocaleString()}</span>}
                    {promo.incrementPercentage && <span className="text-green-600 font-medium">+{promo.incrementPercentage}%</span>}
                  </div>
                )}
                <p className="text-sm text-gray-500 mt-1">Effective: {promo.effectiveDate ? new Date(promo.effectiveDate).toLocaleDateString() : '-'}</p>
                {promo.reason && <p className="text-sm text-gray-600 mt-2 bg-gray-50 rounded-lg p-2">{promo.reason}</p>}
              </div>
              <div className="flex gap-2 ml-4">
                {promo.approvalStatus === 'pending' && (
                  <>
                    <button onClick={() => handleApprove(promo._id)} className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">Approve</button>
                    <button onClick={() => handleReject(promo._id)} className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700">Reject</button>
                  </>
                )}
                {promo.approvalStatus === 'approved' && !promo.implemented && (
                  <button onClick={() => handleImplement(promo._id)} className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700">Implement</button>
                )}
                {!promo.implemented && promo.approvalStatus !== 'approved' && (
                  <button onClick={() => handleDelete(promo._id)} className="px-3 py-1.5 text-red-600 border border-red-200 rounded-lg text-sm hover:bg-red-50">Delete</button>
                )}
              </div>
            </div>
          </div>
        ))}
        {promotions.length === 0 && <p className="text-gray-500 text-center py-12">No promotion requests found</p>}
      </div>

      {/* Create Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">New Promotion / Transfer Request</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                  <select required value={form.employee} onChange={(e) => handleEmployeeSelect(e.target.value)} className="w-full border rounded-lg px-3 py-2">
                    <option value="">Select Employee</option>
                    {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName} ({emp.employeeId})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    <option value="promotion">Promotion</option>
                    <option value="lateral-transfer">Lateral Transfer</option>
                    <option value="role-change">Role Change</option>
                    <option value="demotion">Demotion</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current Designation</label>
                  <input type="text" value={form.currentDesignation} onChange={(e) => setForm({ ...form, currentDesignation: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Proposed Designation</label>
                  <input type="text" required value={form.proposedDesignation} onChange={(e) => setForm({ ...form, proposedDesignation: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current Department</label>
                  <select value={form.currentDepartment} onChange={(e) => setForm({ ...form, currentDepartment: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    <option value="">Select</option>
                    {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Proposed Department</label>
                  <select value={form.proposedDepartment} onChange={(e) => setForm({ ...form, proposedDepartment: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    <option value="">Same Department</option>
                    {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current CTC (₹)</label>
                  <input type="number" value={form.currentCTC} onChange={(e) => setForm({ ...form, currentCTC: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Proposed CTC (₹)</label>
                  <input type="number" value={form.proposedCTC} onChange={(e) => setForm({ ...form, proposedCTC: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Effective Date</label>
                  <input type="date" required value={form.effectiveDate} onChange={(e) => setForm({ ...form, effectiveDate: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Performance Rating (1-5)</label>
                  <input type="number" min="1" max="5" value={form.performanceRating} onChange={(e) => setForm({ ...form, performanceRating: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason / Justification</label>
                <textarea required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="3" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Achievements</label>
                <textarea value={form.achievements} onChange={(e) => setForm({ ...form, achievements: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Submit Request</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
