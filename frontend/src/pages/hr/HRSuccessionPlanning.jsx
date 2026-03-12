import { useState, useEffect } from 'react'
import api from '../../utils/api'

const riskColors = {
  'low': 'bg-green-100 text-green-800',
  'medium': 'bg-yellow-100 text-yellow-800',
  'high': 'bg-orange-100 text-orange-800',
  'critical': 'bg-red-100 text-red-800'
}

const readinessColors = {
  'ready-now': 'bg-green-100 text-green-800',
  'ready-1-year': 'bg-blue-100 text-blue-800',
  'ready-2-years': 'bg-yellow-100 text-yellow-800',
  'development-needed': 'bg-orange-100 text-orange-800'
}

export default function HRSuccessionPlanning() {
  const [plans, setPlans] = useState([])
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [showSuccessorForm, setShowSuccessorForm] = useState(false)

  const [form, setForm] = useState({
    position: '', department: '', currentHolder: '', riskLevel: 'medium',
    vacancyRisk: 'none', expectedVacancyDate: '', notes: ''
  })

  const [successorForm, setSuccessorForm] = useState({
    employee: '', readiness: 'development-needed', priority: 1,
    strengths: '', developmentAreas: '', developmentPlan: '',
    performanceScore: 3, potentialScore: 3, overallFit: 50, notes: ''
  })

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [plansRes, empRes, deptRes] = await Promise.all([
        api.get('/succession-plans'),
        api.get('/employees'),
        api.get('/departments')
      ])
      setPlans(plansRes.data.plans || [])
      setEmployees(empRes.data.employees || empRes.data || [])
      setDepartments(deptRes.data.departments || deptRes.data || [])

      try {
        const analyticsRes = await api.get('/succession-plans/analytics/summary')
        setAnalytics(analyticsRes.data.analytics)
      } catch {}
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/succession-plans', form)
      setShowForm(false)
      setForm({ position: '', department: '', currentHolder: '', riskLevel: 'medium', vacancyRisk: 'none', expectedVacancyDate: '', notes: '' })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating plan')
    }
  }

  const handleAddSuccessor = async (e) => {
    e.preventDefault()
    if (!selectedPlan) return
    try {
      await api.post(`/succession-plans/${selectedPlan._id}/successors`, {
        ...successorForm,
        performanceScore: Number(successorForm.performanceScore),
        potentialScore: Number(successorForm.potentialScore),
        overallFit: Number(successorForm.overallFit),
        priority: Number(successorForm.priority)
      })
      setShowSuccessorForm(false)
      setSuccessorForm({ employee: '', readiness: 'development-needed', priority: 1, strengths: '', developmentAreas: '', developmentPlan: '', performanceScore: 3, potentialScore: 3, overallFit: 50, notes: '' })
      // Refresh plan
      const { data } = await api.get(`/succession-plans/${selectedPlan._id}`)
      setSelectedPlan(data.plan)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error adding successor')
    }
  }

  const handleRemoveSuccessor = async (planId, successorId) => {
    if (!window.confirm('Remove this successor?')) return
    try {
      await api.delete(`/succession-plans/${planId}/successors/${successorId}`)
      const { data } = await api.get(`/succession-plans/${planId}`)
      setSelectedPlan(data.plan)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error removing')
    }
  }

  const handleDeletePlan = async (id) => {
    if (!window.confirm('Delete this succession plan?')) return
    try {
      await api.delete(`/succession-plans/${id}`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error deleting')
    }
  }

  const viewPlanDetail = async (plan) => {
    try {
      const { data } = await api.get(`/succession-plans/${plan._id}`)
      setSelectedPlan(data.plan)
    } catch {
      setSelectedPlan(plan)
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
          <h2 className="text-3xl font-bold text-gray-900">Succession Planning</h2>
          <p className="text-gray-500 mt-1">Identify successors for critical roles and manage talent pipeline</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">
          + New Plan
        </button>
      </div>

      {/* Analytics Summary */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl shadow-sm border p-4">
            <p className="text-sm text-gray-500">Total Plans</p>
            <p className="text-2xl font-bold text-gray-900">{analytics.totalPlans}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-4">
            <p className="text-sm text-gray-500">Active Plans</p>
            <p className="text-2xl font-bold text-green-600">{analytics.activePlans}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-4">
            <p className="text-sm text-gray-500">Avg Successors/Plan</p>
            <p className="text-2xl font-bold text-blue-600">{analytics.avgSuccessorsPerPlan?.toFixed(1)}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-4">
            <p className="text-sm text-gray-500">Risk Distribution</p>
            <div className="flex gap-1 mt-1">
              {analytics.byRisk?.map(r => (
                <span key={r._id} className={`px-2 py-0.5 rounded text-xs font-medium ${riskColors[r._id]}`}>{r._id}: {r.count}</span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Plans List */}
      <div className="space-y-4">
        {plans.map(plan => (
          <div key={plan._id} className="bg-white rounded-xl shadow-sm border p-5">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-semibold">{plan.position}</h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${riskColors[plan.riskLevel]}`}>{plan.riskLevel} risk</span>
                  <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">{plan.status}</span>
                </div>
                <div className="text-sm text-gray-600">
                  <span>Department: {plan.department?.name || '-'}</span>
                  {plan.currentHolder && <span className="ml-4">Current: {plan.currentHolder?.firstName} {plan.currentHolder?.lastName}</span>}
                  {plan.vacancyRisk !== 'none' && <span className="ml-4 text-orange-600">Vacancy Risk: {plan.vacancyRisk}</span>}
                </div>
                <div className="mt-3">
                  <span className="text-sm font-medium text-gray-700">Successors: {plan.successors?.length || 0}</span>
                  {plan.successors?.length > 0 && (
                    <div className="flex gap-2 mt-1 flex-wrap">
                      {plan.successors.map((s, i) => (
                        <span key={i} className={`px-2 py-0.5 rounded text-xs ${readinessColors[s.readiness]}`}>
                          {s.employee?.firstName} {s.employee?.lastName} ({s.readiness?.replace(/-/g, ' ')})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-2 ml-4">
                <button onClick={() => viewPlanDetail(plan)} className="px-3 py-1.5 text-primary-600 border border-primary-200 rounded-lg text-sm hover:bg-primary-50">Details</button>
                <button onClick={() => handleDeletePlan(plan._id)} className="px-3 py-1.5 text-red-600 border border-red-200 rounded-lg text-sm hover:bg-red-50">Delete</button>
              </div>
            </div>
          </div>
        ))}
        {plans.length === 0 && <p className="text-gray-500 text-center py-12">No succession plans yet. Create one to identify successors for critical roles.</p>}
      </div>

      {/* Plan Detail Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">{selectedPlan.position}</h3>
                <p className="text-gray-500">{selectedPlan.department?.name}</p>
              </div>
              <button onClick={() => setSelectedPlan(null)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-6">
              {/* Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Risk Level</p>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${riskColors[selectedPlan.riskLevel]}`}>{selectedPlan.riskLevel}</span>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Vacancy Risk</p>
                  <p className="font-medium capitalize">{selectedPlan.vacancyRisk}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Current Holder</p>
                  <p className="font-medium">{selectedPlan.currentHolder?.firstName} {selectedPlan.currentHolder?.lastName || '-'}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Status</p>
                  <p className="font-medium capitalize">{selectedPlan.status}</p>
                </div>
              </div>

              {/* Successors */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-lg">Successors ({selectedPlan.successors?.length || 0})</h4>
                  <button onClick={() => setShowSuccessorForm(true)} className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700">+ Add Successor</button>
                </div>
                <div className="space-y-3">
                  {(selectedPlan.successors || []).map((s) => (
                    <div key={s._id} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold">{s.employee?.firstName} {s.employee?.lastName}</span>
                            <span className="text-xs text-gray-500">Priority #{s.priority}</span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${readinessColors[s.readiness]}`}>{s.readiness?.replace(/-/g, ' ')}</span>
                          </div>
                          <p className="text-sm text-gray-500">{s.employee?.designation}</p>
                        </div>
                        <button onClick={() => handleRemoveSuccessor(selectedPlan._id, s._id)} className="text-red-500 hover:text-red-700 text-sm">Remove</button>
                      </div>
                      <div className="grid grid-cols-3 gap-3 mt-3 text-sm">
                        <div>
                          <span className="text-gray-500">Performance:</span> <span className="font-medium">{s.performanceScore}/5</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Potential:</span> <span className="font-medium">{s.potentialScore}/5</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Overall Fit:</span> <span className="font-medium">{s.overallFit}%</span>
                        </div>
                      </div>
                      {s.strengths && <p className="text-sm mt-2"><span className="text-gray-500">Strengths:</span> {s.strengths}</p>}
                      {s.developmentAreas && <p className="text-sm"><span className="text-gray-500">Development:</span> {s.developmentAreas}</p>}
                    </div>
                  ))}
                  {!selectedPlan.successors?.length && <p className="text-gray-500 text-center py-6">No successors identified yet</p>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Successor Modal */}
      {showSuccessorForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Add Successor</h3>
              <button onClick={() => setShowSuccessorForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleAddSuccessor} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                <select required value={successorForm.employee} onChange={(e) => setSuccessorForm({ ...successorForm, employee: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                  <option value="">Select Employee</option>
                  {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName} - {emp.designation}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Readiness</label>
                  <select value={successorForm.readiness} onChange={(e) => setSuccessorForm({ ...successorForm, readiness: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    <option value="ready-now">Ready Now</option>
                    <option value="ready-1-year">Ready in 1 Year</option>
                    <option value="ready-2-years">Ready in 2 Years</option>
                    <option value="development-needed">Development Needed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                  <input type="number" min="1" value={successorForm.priority} onChange={(e) => setSuccessorForm({ ...successorForm, priority: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Performance (1-5)</label>
                  <input type="number" min="1" max="5" value={successorForm.performanceScore} onChange={(e) => setSuccessorForm({ ...successorForm, performanceScore: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Potential (1-5)</label>
                  <input type="number" min="1" max="5" value={successorForm.potentialScore} onChange={(e) => setSuccessorForm({ ...successorForm, potentialScore: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Overall Fit (%)</label>
                  <input type="number" min="0" max="100" value={successorForm.overallFit} onChange={(e) => setSuccessorForm({ ...successorForm, overallFit: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Strengths</label>
                <textarea value={successorForm.strengths} onChange={(e) => setSuccessorForm({ ...successorForm, strengths: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Development Areas</label>
                <textarea value={successorForm.developmentAreas} onChange={(e) => setSuccessorForm({ ...successorForm, developmentAreas: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowSuccessorForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Add Successor</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Plan Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">New Succession Plan</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Position / Role</label>
                <input type="text" required value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="e.g., VP Engineering" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                <select required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                  <option value="">Select Department</option>
                  {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Current Holder</label>
                <select value={form.currentHolder} onChange={(e) => setForm({ ...form, currentHolder: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                  <option value="">Select Employee</option>
                  {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Risk Level</label>
                  <select value={form.riskLevel} onChange={(e) => setForm({ ...form, riskLevel: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Vacancy Risk</label>
                  <select value={form.vacancyRisk} onChange={(e) => setForm({ ...form, vacancyRisk: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    <option value="none">None</option>
                    <option value="retirement">Retirement</option>
                    <option value="attrition">Attrition</option>
                    <option value="promotion">Promotion</option>
                    <option value="restructuring">Restructuring</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Create Plan</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
