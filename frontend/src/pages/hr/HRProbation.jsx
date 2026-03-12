import { useState, useEffect } from 'react'
import api from '../../utils/api'

const statusColors = {
  'PENDING': 'bg-yellow-100 text-yellow-800',
  'CONFIRMED': 'bg-green-100 text-green-800',
  'EXTENDED': 'bg-blue-100 text-blue-800',
  'TERMINATED': 'bg-red-100 text-red-800'
}

export default function HRProbation() {
  const [probations, setProbations] = useState([])
  const [upcoming, setUpcoming] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState('ALL')

  const [form, setForm] = useState({
    employee: '', probationStartDate: '', probationEndDate: '',
    mentor: '', reviewCycle: 30, goals: ''
  })

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [pRes, uRes, eRes] = await Promise.all([
        api.get('/probation'),
        api.get('/probation/upcoming/list'),
        api.get('/employees')
      ])
      setProbations(pRes.data.data || pRes.data || [])
      setUpcoming(uRes.data.data || uRes.data || [])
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
      const payload = { ...form, goals: form.goals.split('\n').filter(Boolean) }
      await api.post('/probation', payload)
      setShowForm(false)
      setForm({ employee: '', probationStartDate: '', probationEndDate: '', mentor: '', reviewCycle: 30, goals: '' })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error')
    }
  }

  const handleAction = async (id, action) => {
    try {
      if (action === 'confirm') {
        await api.put(`/probation/${id}/confirm`)
      } else if (action === 'extend') {
        const days = prompt('Extend by how many days?')
        if (!days) return
        await api.put(`/probation/${id}/extend`, { extensionDays: Number(days), reason: 'Performance review extension' })
      } else if (action === 'terminate') {
        const reason = prompt('Termination reason:')
        if (!reason) return
        await api.put(`/probation/${id}/terminate`, { reason })
      }
      fetchData()
      if (selected?._id === id) {
        const res = await api.get(`/probation/${id}`)
        setSelected(res.data.data || res.data)
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error')
    }
  }

  const handleRating = async (id) => {
    const rating = prompt('Enter rating (1-5):')
    if (!rating) return
    const comments = prompt('Comments (optional):') || ''
    try {
      await api.post(`/probation/${id}/rating`, { rating: Number(rating), comments })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error')
    }
  }

  const handleEvaluation = async (id) => {
    const notes = prompt('Evaluation meeting notes:')
    if (!notes) return
    try {
      await api.post(`/probation/${id}/evaluation`, { meetingDate: new Date(), notes, evaluator: 'HR' })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error')
    }
  }

  const viewDetail = async (id) => {
    try {
      const res = await api.get(`/probation/${id}`)
      setSelected(res.data.data || res.data)
    } catch (error) {
      alert('Error loading details')
    }
  }

  const filtered = filter === 'ALL' ? probations : probations.filter(p => p.confirmationStatus === filter)
  const pending = probations.filter(p => p.confirmationStatus === 'PENDING').length

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Probation Management</h2>
          <p className="text-gray-500 mt-1">Track and manage employee probation periods</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">+ Add Probation</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Total</p>
          <p className="text-2xl font-bold">{probations.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Pending</p>
          <p className="text-2xl font-bold text-yellow-600">{pending}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Confirmed</p>
          <p className="text-2xl font-bold text-green-600">{probations.filter(p => p.confirmationStatus === 'CONFIRMED').length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Upcoming Confirmations</p>
          <p className="text-2xl font-bold text-blue-600">{upcoming.length}</p>
        </div>
      </div>

      {upcoming.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
          <h3 className="font-semibold text-orange-800 mb-2">Upcoming Confirmations</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {upcoming.slice(0, 6).map(u => (
              <div key={u._id} className="bg-white rounded-lg p-3 border">
                <p className="font-medium">{u.employee?.firstName} {u.employee?.lastName}</p>
                <p className="text-xs text-gray-500">Ends: {new Date(u.probationEndDate).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-2">
        {['ALL', 'PENDING', 'CONFIRMED', 'EXTENDED', 'TERMINATED'].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${filter === s ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{s}</button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-5 py-3">Employee</th>
              <th className="px-5 py-3">Start</th>
              <th className="px-5 py-3">End</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map(p => (
              <tr key={p._id} className="hover:bg-gray-50">
                <td className="px-5 py-3">
                  <button onClick={() => viewDetail(p._id)} className="text-primary-600 hover:underline font-medium">
                    {p.employee?.firstName} {p.employee?.lastName}
                  </button>
                </td>
                <td className="px-5 py-3 text-sm">{new Date(p.probationStartDate).toLocaleDateString()}</td>
                <td className="px-5 py-3 text-sm">{new Date(p.probationEndDate).toLocaleDateString()}</td>
                <td className="px-5 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[p.confirmationStatus]}`}>{p.confirmationStatus}</span></td>
                <td className="px-5 py-3">
                  <div className="flex gap-1">
                    {p.confirmationStatus === 'PENDING' && <>
                      <button onClick={() => handleAction(p._id, 'confirm')} className="px-2 py-1 text-green-600 border border-green-200 rounded text-xs hover:bg-green-50">Confirm</button>
                      <button onClick={() => handleAction(p._id, 'extend')} className="px-2 py-1 text-blue-600 border border-blue-200 rounded text-xs hover:bg-blue-50">Extend</button>
                      <button onClick={() => handleAction(p._id, 'terminate')} className="px-2 py-1 text-red-600 border border-red-200 rounded text-xs hover:bg-red-50">Terminate</button>
                    </>}
                    <button onClick={() => handleRating(p._id)} className="px-2 py-1 text-purple-600 border border-purple-200 rounded text-xs hover:bg-purple-50">Rate</button>
                    <button onClick={() => handleEvaluation(p._id)} className="px-2 py-1 text-gray-600 border border-gray-200 rounded text-xs hover:bg-gray-50">Evaluate</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="text-gray-500 text-center py-8">No probation records found</p>}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">{selected.employee?.firstName} {selected.employee?.lastName} - Probation</h3>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-sm text-gray-500">Status</p><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[selected.confirmationStatus]}`}>{selected.confirmationStatus}</span></div>
                <div><p className="text-sm text-gray-500">Period</p><p className="font-medium">{new Date(selected.probationStartDate).toLocaleDateString()} - {new Date(selected.probationEndDate).toLocaleDateString()}</p></div>
              </div>
              {selected.performanceRatings?.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Performance Ratings</h4>
                  <div className="space-y-2">
                    {selected.performanceRatings.map((r, i) => (
                      <div key={i} className="bg-gray-50 rounded-lg p-3 flex items-center justify-between">
                        <span className="text-sm">{r.comments || 'Rating'}</span>
                        <span className="font-bold text-primary-600">{r.rating}/5</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {selected.evaluationMeetings?.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Evaluation Meetings</h4>
                  <div className="space-y-2">
                    {selected.evaluationMeetings.map((m, i) => (
                      <div key={i} className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500">{new Date(m.meetingDate).toLocaleDateString()}</p>
                        <p className="text-sm">{m.notes}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Add Probation Record</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                <select required value={form.employee} onChange={e => setForm({ ...form, employee: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                  <option value="">Select Employee</option>
                  {employees.map(e => <option key={e._id} value={e._id}>{e.firstName} {e.lastName}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                  <input type="date" required value={form.probationStartDate} onChange={e => setForm({ ...form, probationStartDate: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                  <input type="date" required value={form.probationEndDate} onChange={e => setForm({ ...form, probationEndDate: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Mentor</label>
                  <select value={form.mentor} onChange={e => setForm({ ...form, mentor: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    <option value="">Select Mentor</option>
                    {employees.map(e => <option key={e._id} value={e._id}>{e.firstName} {e.lastName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Review Cycle (days)</label>
                  <input type="number" value={form.reviewCycle} onChange={e => setForm({ ...form, reviewCycle: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Goals (one per line)</label>
                <textarea rows="3" value={form.goals} onChange={e => setForm({ ...form, goals: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="Complete onboarding&#10;Pass technical assessment" />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
