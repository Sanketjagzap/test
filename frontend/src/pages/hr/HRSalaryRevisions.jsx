import { useState, useEffect } from 'react'
import api from '../../utils/api'

const statusColors = {
  'pending': 'bg-yellow-100 text-yellow-800',
  'approved': 'bg-green-100 text-green-800',
  'rejected': 'bg-red-100 text-red-800',
  'implemented': 'bg-blue-100 text-blue-800'
}

export default function HRSalaryRevisions() {
  const [revisions, setRevisions] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState('all')

  const [form, setForm] = useState({
    employee: '', revisionType: 'annual', newCTC: '', effectiveDate: '',
    reason: '', remarks: ''
  })

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [revRes, empRes] = await Promise.all([
        api.get('/salary-revisions'),
        api.get('/employees')
      ])
      setRevisions(revRes.data.data || [])
      setEmployees(empRes.data.employees || empRes.data || [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEmployeeSelect = (empId) => {
    const emp = employees.find(e => e._id === empId)
    setForm({ ...form, employee: empId, newCTC: emp?.salary?.ctc || '' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/salary-revisions', {
        employee: form.employee,
        revisionType: form.revisionType,
        newCTC: Number(form.newCTC),
        effectiveDate: form.effectiveDate,
        reason: form.reason,
        remarks: form.remarks
      })
      setShowForm(false)
      setForm({ employee: '', revisionType: 'annual', newCTC: '', effectiveDate: '', reason: '', remarks: '' })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating revision')
    }
  }

  const handleApprove = async (id) => {
    try {
      await api.post(`/salary-revisions/${id}/approve`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error approving')
    }
  }

  const handleReject = async (id) => {
    const reason = prompt('Rejection reason:')
    if (!reason) return
    try {
      await api.post(`/salary-revisions/${id}/reject`, { reason })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error rejecting')
    }
  }

  const handleImplement = async (id) => {
    if (!window.confirm('Implement this salary revision? This will update employee salary records.')) return
    try {
      await api.post(`/salary-revisions/${id}/implement`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error implementing')
    }
  }

  const filtered = filter === 'all' ? revisions : revisions.filter(r => r.status === filter)

  const formatCurrency = (amount) => {
    if (!amount) return '-'
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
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
          <h2 className="text-3xl font-bold text-gray-900">Salary Revisions</h2>
          <p className="text-gray-500 mt-1">Manage salary revisions, increments and adjustments</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">
          + New Revision
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Total Revisions</p>
          <p className="text-2xl font-bold text-gray-900">{revisions.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Pending</p>
          <p className="text-2xl font-bold text-yellow-600">{revisions.filter(r => r.status === 'pending').length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Approved</p>
          <p className="text-2xl font-bold text-green-600">{revisions.filter(r => r.status === 'approved').length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Implemented</p>
          <p className="text-2xl font-bold text-blue-600">{revisions.filter(r => r.status === 'implemented').length}</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {['all', 'pending', 'approved', 'rejected', 'implemented'].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize ${filter === s ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
            {s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Employee</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Current CTC</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">New CTC</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Increment</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Effective Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(rev => {
                const emp = rev.employee
                const oldCTC = rev.previousCTC || rev.currentCTC || 0
                const newCTC = rev.newCTC || rev.revisedCTC || 0
                const increment = oldCTC > 0 ? (((newCTC - oldCTC) / oldCTC) * 100).toFixed(1) : '-'
                return (
                  <tr key={rev._id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium">{emp?.firstName} {emp?.lastName}</div>
                      <div className="text-gray-500 text-xs">{emp?.employeeId} - {emp?.designation}</div>
                    </td>
                    <td className="px-4 py-3 capitalize">{rev.revisionType || rev.type || '-'}</td>
                    <td className="px-4 py-3">{formatCurrency(oldCTC)}</td>
                    <td className="px-4 py-3 font-medium">{formatCurrency(newCTC)}</td>
                    <td className="px-4 py-3">
                      {increment !== '-' && <span className={`text-sm font-medium ${Number(increment) >= 0 ? 'text-green-600' : 'text-red-600'}`}>{increment}%</span>}
                    </td>
                    <td className="px-4 py-3">{rev.effectiveDate ? new Date(rev.effectiveDate).toLocaleDateString() : '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[rev.status]}`}>{rev.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {rev.status === 'pending' && (
                          <>
                            <button onClick={() => handleApprove(rev._id)} className="px-2 py-1 text-green-600 border border-green-200 rounded text-xs hover:bg-green-50">Approve</button>
                            <button onClick={() => handleReject(rev._id)} className="px-2 py-1 text-red-600 border border-red-200 rounded text-xs hover:bg-red-50">Reject</button>
                          </>
                        )}
                        {rev.status === 'approved' && (
                          <button onClick={() => handleImplement(rev._id)} className="px-2 py-1 text-blue-600 border border-blue-200 rounded text-xs hover:bg-blue-50">Implement</button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr><td colSpan="8" className="text-center py-8 text-gray-500">No salary revisions found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">New Salary Revision</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                <select required value={form.employee} onChange={(e) => handleEmployeeSelect(e.target.value)} className="w-full border rounded-lg px-3 py-2">
                  <option value="">Select Employee</option>
                  {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName} - {emp.designation}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Revision Type</label>
                <select value={form.revisionType} onChange={(e) => setForm({ ...form, revisionType: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                  <option value="annual">Annual Increment</option>
                  <option value="promotion">Promotion</option>
                  <option value="performance">Performance Based</option>
                  <option value="market-adjustment">Market Adjustment</option>
                  <option value="correction">Correction</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">New CTC (Annual)</label>
                  <input type="number" required min="0" value={form.newCTC} onChange={(e) => setForm({ ...form, newCTC: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Effective Date</label>
                  <input type="date" required value={form.effectiveDate} onChange={(e) => setForm({ ...form, effectiveDate: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
                <textarea required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" placeholder="Reason for salary revision" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Remarks (Optional)</label>
                <textarea value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Create Revision</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
