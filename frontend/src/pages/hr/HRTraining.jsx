import { useState, useEffect } from 'react'
import api from '../../utils/api'

const statusColors = {
  'SCHEDULED': 'bg-blue-100 text-blue-800',
  'IN_PROGRESS': 'bg-yellow-100 text-yellow-800',
  'COMPLETED': 'bg-green-100 text-green-800',
  'CANCELLED': 'bg-red-100 text-red-800'
}

const typeColors = {
  'MANDATORY': 'bg-red-100 text-red-800',
  'OPTIONAL': 'bg-gray-100 text-gray-800',
  'CERTIFICATION': 'bg-purple-100 text-purple-800',
  'SKILL_DEVELOPMENT': 'bg-blue-100 text-blue-800'
}

export default function HRTraining() {
  const [trainings, setTrainings] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [selectedTraining, setSelectedTraining] = useState(null)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [assignEmployees, setAssignEmployees] = useState([])
  const [tab, setTab] = useState('all')

  const [form, setForm] = useState({
    trainingName: '', description: '', trainingType: 'MANDATORY', isInternal: true,
    trainingStartDate: '', trainingEndDate: '', duration: '', location: '',
    maxParticipants: '', cost: '', hasAssessment: false, passingScore: 70
  })

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [tRes, eRes] = await Promise.all([
        api.get('/trainings'),
        api.get('/employees')
      ])
      setTrainings(tRes.data.data || [])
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
      await api.post('/trainings', {
        ...form,
        duration: Number(form.duration),
        maxParticipants: Number(form.maxParticipants) || undefined,
        cost: Number(form.cost) || 0,
        passingScore: Number(form.passingScore)
      })
      setShowForm(false)
      resetForm()
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating training')
    }
  }

  const resetForm = () => setForm({
    trainingName: '', description: '', trainingType: 'MANDATORY', isInternal: true,
    trainingStartDate: '', trainingEndDate: '', duration: '', location: '',
    maxParticipants: '', cost: '', hasAssessment: false, passingScore: 70
  })

  const handleStatusUpdate = async (id, status) => {
    try {
      await api.put(`/trainings/${id}/status`, { status })
      fetchData()
      if (selectedTraining?._id === id) viewDetail(id)
    } catch (error) {
      alert(error.response?.data?.message || 'Error updating status')
    }
  }

  const handleAssign = async () => {
    if (!selectedTraining || assignEmployees.length === 0) return
    try {
      await api.post(`/trainings/${selectedTraining._id}/assign-employees`, { employeeIds: assignEmployees })
      setShowAssignModal(false)
      setAssignEmployees([])
      viewDetail(selectedTraining._id)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error assigning employees')
    }
  }

  const handleMarkCompleted = async (trainingId, employeeId, score) => {
    try {
      await api.put(`/trainings/${trainingId}/mark-completed`, { employeeId, score: Number(score), remarks: 'Completed' })
      viewDetail(trainingId)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error marking completion')
    }
  }

  const viewDetail = async (id) => {
    try {
      const { data } = await api.get(`/trainings/${id}`)
      setSelectedTraining(data.data || data)
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const filtered = tab === 'all' ? trainings : trainings.filter(t => t.status === tab)

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Training & Learning</h2>
          <p className="text-gray-500 mt-1">Manage training programs and track employee development</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">+ New Training</button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Programs', value: trainings.length, color: 'text-gray-900' },
          { label: 'Scheduled', value: trainings.filter(t => t.status === 'SCHEDULED').length, color: 'text-blue-600' },
          { label: 'In Progress', value: trainings.filter(t => t.status === 'IN_PROGRESS').length, color: 'text-yellow-600' },
          { label: 'Completed', value: trainings.filter(t => t.status === 'COMPLETED').length, color: 'text-green-600' }
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl shadow-sm border p-4">
            <p className="text-sm text-gray-500">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {['all', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map(s => (
          <button key={s} onClick={() => setTab(s)} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${tab === s ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
            {s === 'all' ? 'All' : s.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-4">
        {filtered.map(t => (
          <div key={t._id} className="bg-white rounded-xl shadow-sm border p-5">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-semibold">{t.trainingName}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[t.status] || 'bg-gray-100'}`}>{t.status}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${typeColors[t.trainingType] || 'bg-gray-100'}`}>{t.trainingType}</span>
                </div>
                <p className="text-sm text-gray-600 mb-2">{t.description}</p>
                <div className="flex gap-4 text-sm text-gray-500">
                  <span>📅 {t.trainingStartDate ? new Date(t.trainingStartDate).toLocaleDateString() : '-'} - {t.trainingEndDate ? new Date(t.trainingEndDate).toLocaleDateString() : '-'}</span>
                  <span>⏱ {t.duration}h</span>
                  <span>👥 {t.participants?.length || 0}{t.maxParticipants ? `/${t.maxParticipants}` : ''} participants</span>
                  {t.cost > 0 && <span>💰 ₹{t.cost?.toLocaleString()}</span>}
                  <span>{t.isInternal ? '🏢 Internal' : '🌐 External'}</span>
                </div>
              </div>
              <div className="flex gap-2 ml-4">
                <button onClick={() => viewDetail(t._id)} className="px-3 py-1.5 text-primary-600 border border-primary-200 rounded-lg text-sm hover:bg-primary-50">Details</button>
                {t.status === 'SCHEDULED' && <button onClick={() => handleStatusUpdate(t._id, 'IN_PROGRESS')} className="px-3 py-1.5 text-yellow-600 border border-yellow-200 rounded-lg text-sm hover:bg-yellow-50">Start</button>}
                {t.status === 'IN_PROGRESS' && <button onClick={() => handleStatusUpdate(t._id, 'COMPLETED')} className="px-3 py-1.5 text-green-600 border border-green-200 rounded-lg text-sm hover:bg-green-50">Complete</button>}
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <p className="text-gray-500 text-center py-12">No training programs found</p>}
      </div>

      {/* Detail Modal */}
      {selectedTraining && !showAssignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">{selectedTraining.trainingName}</h3>
                <p className="text-gray-500">{selectedTraining.trainingType} • {selectedTraining.status}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => { setShowAssignModal(true) }} className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700">Assign Employees</button>
                <button onClick={() => setSelectedTraining(null)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
              </div>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">Duration</p><p className="font-medium">{selectedTraining.duration} hours</p></div>
                <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">Location</p><p className="font-medium">{selectedTraining.location || '-'}</p></div>
                <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">Cost</p><p className="font-medium">₹{(selectedTraining.cost || 0).toLocaleString()}</p></div>
                <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">Assessment</p><p className="font-medium">{selectedTraining.hasAssessment ? `Yes (Pass: ${selectedTraining.passingScore}%)` : 'No'}</p></div>
              </div>
              {selectedTraining.description && <p className="text-gray-600">{selectedTraining.description}</p>}

              <div>
                <h4 className="font-semibold text-lg mb-3">Participants ({selectedTraining.participants?.length || 0})</h4>
                <div className="space-y-2">
                  {(selectedTraining.participants || []).map((p, i) => (
                    <div key={i} className="bg-gray-50 rounded-lg p-3 flex items-center justify-between">
                      <div>
                        <span className="font-medium">{p.employee?.firstName || ''} {p.employee?.lastName || ''}</span>
                        <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-medium ${p.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : p.status === 'IN_PROGRESS' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}`}>{p.status}</span>
                        {p.score !== undefined && <span className="ml-2 text-sm text-gray-500">Score: {p.score}</span>}
                      </div>
                      {p.status !== 'COMPLETED' && selectedTraining.status === 'IN_PROGRESS' && (
                        <button onClick={() => { const score = prompt('Enter score (0-100):'); if (score !== null) handleMarkCompleted(selectedTraining._id, p.employee?._id || p.employee, score) }} className="px-3 py-1 text-green-600 border border-green-200 rounded text-xs hover:bg-green-50">Mark Complete</button>
                      )}
                    </div>
                  ))}
                  {!selectedTraining.participants?.length && <p className="text-gray-400 text-center py-4">No participants assigned</p>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssignModal && selectedTraining && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Assign Employees</h3>
              <button onClick={() => setShowAssignModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-3">
              <p className="text-sm text-gray-500 mb-2">Select employees to assign to "{selectedTraining.trainingName}"</p>
              {employees.map(emp => {
                const alreadyAssigned = selectedTraining.participants?.some(p => (p.employee?._id || p.employee) === emp._id)
                return (
                  <label key={emp._id} className={`flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 ${alreadyAssigned ? 'opacity-50' : ''}`}>
                    <input type="checkbox" disabled={alreadyAssigned} checked={assignEmployees.includes(emp._id)} onChange={(e) => {
                      if (e.target.checked) setAssignEmployees([...assignEmployees, emp._id])
                      else setAssignEmployees(assignEmployees.filter(id => id !== emp._id))
                    }} />
                    <span className="font-medium">{emp.firstName} {emp.lastName}</span>
                    <span className="text-sm text-gray-500">{emp.designation}</span>
                    {alreadyAssigned && <span className="text-xs text-green-600">Already assigned</span>}
                  </label>
                )
              })}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button onClick={() => setShowAssignModal(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button onClick={handleAssign} disabled={assignEmployees.length === 0} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">Assign ({assignEmployees.length})</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">New Training Program</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Training Name</label>
                <input type="text" required value={form.trainingName} onChange={e => setForm({ ...form, trainingName: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select value={form.trainingType} onChange={e => setForm({ ...form, trainingType: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    <option value="MANDATORY">Mandatory</option>
                    <option value="OPTIONAL">Optional</option>
                    <option value="CERTIFICATION">Certification</option>
                    <option value="SKILL_DEVELOPMENT">Skill Development</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Internal?</label>
                  <select value={form.isInternal} onChange={e => setForm({ ...form, isInternal: e.target.value === 'true' })} className="w-full border rounded-lg px-3 py-2">
                    <option value="true">Internal</option>
                    <option value="false">External</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                  <input type="date" required value={form.trainingStartDate} onChange={e => setForm({ ...form, trainingStartDate: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                  <input type="date" required value={form.trainingEndDate} onChange={e => setForm({ ...form, trainingEndDate: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duration (hrs)</label>
                  <input type="number" required min="1" value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Participants</label>
                  <input type="number" min="1" value={form.maxParticipants} onChange={e => setForm({ ...form, maxParticipants: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cost (₹)</label>
                  <input type="number" min="0" value={form.cost} onChange={e => setForm({ ...form, cost: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                <input type="text" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.hasAssessment} onChange={e => setForm({ ...form, hasAssessment: e.target.checked })} /><span className="text-sm">Has Assessment</span></label>
                {form.hasAssessment && (
                  <div><label className="text-sm text-gray-700">Pass Score: </label><input type="number" min="0" max="100" value={form.passingScore} onChange={e => setForm({ ...form, passingScore: e.target.value })} className="w-16 border rounded px-2 py-1 text-sm" /></div>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Create Training</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
