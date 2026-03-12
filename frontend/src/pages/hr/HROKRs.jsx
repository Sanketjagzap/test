import { useState, useEffect } from 'react'
import api from '../../utils/api'

const statusColors = {
  'draft': 'bg-gray-100 text-gray-800',
  'active': 'bg-blue-100 text-blue-800',
  'completed': 'bg-green-100 text-green-800',
  'cancelled': 'bg-red-100 text-red-800'
}

export default function HROKRs() {
  const [okrs, setOkrs] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [selectedOKR, setSelectedOKR] = useState(null)
  const [filter, setFilter] = useState('all')

  const [form, setForm] = useState({
    employee: '', objective: '', period: 'Q1', startDate: '', endDate: '',
    keyResults: [{ title: '', target: 100, unit: '%' }]
  })

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [oRes, eRes] = await Promise.all([
        api.get('/okr'),
        api.get('/employees')
      ])
      setOkrs(oRes.data.okrs || [])
      setEmployees(eRes.data.employees || eRes.data || [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/okr', {
        ...form,
        keyResults: form.keyResults.map(kr => ({ ...kr, target: Number(kr.target) }))
      })
      setShowForm(false)
      setForm({ employee: '', objective: '', period: 'Q1', startDate: '', endDate: '', keyResults: [{ title: '', target: 100, unit: '%' }] })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating OKR')
    }
  }

  const handleActivate = async (id) => {
    try {
      await api.put(`/okr/${id}/activate`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error activating')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this OKR?')) return
    try {
      await api.delete(`/okr/${id}`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error deleting')
    }
  }

  const handleUpdateKR = async (okrId, krIndex, currentValue) => {
    const val = prompt('Enter current progress value:', currentValue || '0')
    if (val === null) return
    try {
      await api.put(`/okr/${okrId}/key-results/${krIndex}`, { currentValue: Number(val) })
      fetchData()
      if (selectedOKR?._id === okrId) viewDetail(okrId)
    } catch (error) {
      alert(error.response?.data?.message || 'Error updating')
    }
  }

  const handleReview = async (okrId) => {
    const rating = prompt('Enter review rating (1-5):')
    if (!rating) return
    const comments = prompt('Review comments:')
    try {
      await api.put(`/okr/${okrId}/review`, { rating: Number(rating), comments })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error reviewing')
    }
  }

  const viewDetail = async (id) => {
    try {
      const { data } = await api.get(`/okr/${id}`)
      setSelectedOKR(data)
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const addKR = () => setForm({ ...form, keyResults: [...form.keyResults, { title: '', target: 100, unit: '%' }] })
  const removeKR = (i) => setForm({ ...form, keyResults: form.keyResults.filter((_, idx) => idx !== i) })
  const updateKR = (i, field, value) => {
    const krs = [...form.keyResults]
    krs[i] = { ...krs[i], [field]: value }
    setForm({ ...form, keyResults: krs })
  }

  const filtered = filter === 'all' ? okrs : okrs.filter(o => o.overallStatus === filter)

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">OKR Management</h2>
          <p className="text-gray-500 mt-1">Objectives & Key Results tracking for organizational alignment</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">+ New OKR</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total OKRs', val: okrs.length, c: 'text-gray-900' },
          { label: 'Active', val: okrs.filter(o => o.overallStatus === 'active').length, c: 'text-blue-600' },
          { label: 'Completed', val: okrs.filter(o => o.overallStatus === 'completed').length, c: 'text-green-600' },
          { label: 'Avg Achievement', val: okrs.length ? `${(okrs.reduce((s, o) => s + (o.overallAchievement || 0), 0) / okrs.length).toFixed(0)}%` : '0%', c: 'text-primary-600' }
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl shadow-sm border p-4">
            <p className="text-sm text-gray-500">{s.label}</p>
            <p className={`text-2xl font-bold ${s.c}`}>{s.val}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        {['all', 'draft', 'active', 'completed'].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize ${filter === s ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{s}</button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.map(okr => (
          <div key={okr._id} className="bg-white rounded-xl shadow-sm border p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-lg font-semibold">{okr.objective}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[okr.overallStatus]}`}>{okr.overallStatus}</span>
                </div>
                <p className="text-sm text-gray-500">
                  {okr.employee?.firstName} {okr.employee?.lastName} • {okr.period} • {okr.startDate ? new Date(okr.startDate).toLocaleDateString() : ''} - {okr.endDate ? new Date(okr.endDate).toLocaleDateString() : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-2xl font-bold text-primary-600">{(okr.overallAchievement || 0).toFixed(0)}%</p>
                  <p className="text-xs text-gray-500">Achievement</p>
                </div>
                <div className="flex gap-1">
                  {okr.overallStatus === 'draft' && <button onClick={() => handleActivate(okr._id)} className="px-2 py-1 text-blue-600 border border-blue-200 rounded text-xs hover:bg-blue-50">Activate</button>}
                  <button onClick={() => viewDetail(okr._id)} className="px-2 py-1 text-primary-600 border border-primary-200 rounded text-xs hover:bg-primary-50">Detail</button>
                  <button onClick={() => handleReview(okr._id)} className="px-2 py-1 text-purple-600 border border-purple-200 rounded text-xs hover:bg-purple-50">Review</button>
                  <button onClick={() => handleDelete(okr._id)} className="px-2 py-1 text-red-600 border border-red-200 rounded text-xs hover:bg-red-50">Delete</button>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              {(okr.keyResults || []).map((kr, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs bg-gray-100 px-2 py-0.5 rounded w-8 text-center">{i + 1}</span>
                  <span className="text-sm flex-1">{kr.title}</span>
                  <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-primary-500 rounded-full" style={{ width: `${Math.min(100, ((kr.currentValue || 0) / (kr.targetValue || 1)) * 100)}%` }} />
                  </div>
                  <span className="text-xs text-gray-500 w-20 text-right">{kr.currentValue || 0}/{kr.targetValue}{kr.unit}</span>
                </div>
              ))}
            </div>
            {okr.review?.rating && <p className="text-sm text-purple-600 mt-2">Review: {okr.review.rating}/5 {okr.review.comments ? `- ${okr.review.comments}` : ''}</p>}
          </div>
        ))}
        {filtered.length === 0 && <p className="text-gray-500 text-center py-12">No OKRs found</p>}
      </div>

      {/* Detail Modal */}
      {selectedOKR && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">{selectedOKR.objective}</h3>
              <button onClick={() => setSelectedOKR(null)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">Employee</p><p className="font-medium">{selectedOKR.employee?.firstName} {selectedOKR.employee?.lastName}</p></div>
                <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">Period</p><p className="font-medium">{selectedOKR.period}</p></div>
                <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">Achievement</p><p className="font-medium text-primary-600">{(selectedOKR.overallAchievement || 0).toFixed(1)}%</p></div>
              </div>
              <h4 className="font-semibold">Key Results</h4>
              {(selectedOKR.keyResults || []).map((kr, i) => (
                <div key={i} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{kr.title}</span>
                    <button onClick={() => handleUpdateKR(selectedOKR._id, i, kr.currentValue)} className="px-2 py-1 text-primary-600 border border-primary-200 rounded text-xs hover:bg-primary-50">Update Progress</button>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-3 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${Math.min(100, ((kr.currentValue || 0) / (kr.targetValue || 1)) * 100)}%` }} />
                    </div>
                    <span className="text-sm font-medium">{kr.currentValue || 0}/{kr.targetValue}{kr.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">New OKR</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                <select required value={form.employee} onChange={e => setForm({ ...form, employee: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                  <option value="">Select Employee</option>
                  {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName} - {emp.designation}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Objective</label>
                <textarea required value={form.objective} onChange={e => setForm({ ...form, objective: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Period</label>
                  <select value={form.period} onChange={e => setForm({ ...form, period: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    {['Q1', 'Q2', 'Q3', 'Q4', 'H1', 'H2', 'Annual'].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                  <input type="date" required value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                  <input type="date" required value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700">Key Results</label>
                  <button type="button" onClick={addKR} className="text-xs text-primary-600 hover:text-primary-700">+ Add KR</button>
                </div>
                {form.keyResults.map((kr, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input type="text" required placeholder="Key result..." value={kr.title} onChange={e => updateKR(i, 'title', e.target.value)} className="flex-1 border rounded-lg px-3 py-2 text-sm" />
                    <input type="number" required min="1" value={kr.target} onChange={e => updateKR(i, 'target', e.target.value)} className="w-20 border rounded-lg px-2 py-2 text-sm" />
                    <select value={kr.unit} onChange={e => updateKR(i, 'unit', e.target.value)} className="w-16 border rounded-lg px-1 py-2 text-sm">
                      <option value="%">%</option>
                      <option value="#">#</option>
                      <option value="₹">₹</option>
                    </select>
                    {form.keyResults.length > 1 && <button type="button" onClick={() => removeKR(i)} className="text-red-500 text-sm px-1">✕</button>}
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Create OKR</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
