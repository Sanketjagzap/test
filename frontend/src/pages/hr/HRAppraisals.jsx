import { useState, useEffect } from 'react'
import api from '../../utils/api'

const TABS = ['Cycles', '360° Feedback', 'Records']

const cycleStatusColors = {
  'draft': 'bg-gray-100 text-gray-800',
  'active': 'bg-blue-100 text-blue-800',
  'self-review': 'bg-yellow-100 text-yellow-800',
  'manager-review': 'bg-orange-100 text-orange-800',
  'hr-review': 'bg-purple-100 text-purple-800',
  'calibration': 'bg-indigo-100 text-indigo-800',
  'completed': 'bg-green-100 text-green-800',
  'cancelled': 'bg-red-100 text-red-800'
}

const bandColors = {
  'outstanding': 'bg-green-100 text-green-800',
  'exceeds-expectations': 'bg-blue-100 text-blue-800',
  'meets-expectations': 'bg-yellow-100 text-yellow-800',
  'needs-improvement': 'bg-orange-100 text-orange-800',
  'unsatisfactory': 'bg-red-100 text-red-800'
}

const RATING_CATS = [
  { key: 'productivity', label: 'Productivity' },
  { key: 'quality', label: 'Quality' },
  { key: 'communication', label: 'Communication' },
  { key: 'teamwork', label: 'Teamwork' },
  { key: 'initiative', label: 'Initiative' },
  { key: 'punctuality', label: 'Punctuality' },
  { key: 'leadership', label: 'Leadership' },
  { key: 'technicalSkills', label: 'Technical Skills' },
]

export default function HRAppraisals() {
  const [activeTab, setActiveTab] = useState('Cycles')
  const [cycles, setCycles] = useState([])
  const [feedbacks, setFeedbacks] = useState([])
  const [records, setRecords] = useState([])
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCycleForm, setShowCycleForm] = useState(false)
  const [showFeedbackForm, setShowFeedbackForm] = useState(false)
  const [selectedCycle, setSelectedCycle] = useState(null)
  const [selectedRecord, setSelectedRecord] = useState(null)

  const [cycleForm, setCycleForm] = useState({
    name: '', type: 'annual', period: { startDate: '', endDate: '' },
    selfReviewDeadline: '', managerReviewDeadline: '', hrReviewDeadline: '',
    weightage: { goals: 40, competencies: 30, values: 15, feedback360: 15 },
    include360Feedback: false, includeSkillAssessment: false
  })

  const [feedbackForm, setFeedbackForm] = useState({
    employee: '', reviewer: '', period: 'quarterly', reviewYear: new Date().getFullYear(),
    reviewMonth: new Date().getMonth() + 1,
    ratings: { productivity: 3, quality: 3, communication: 3, teamwork: 3, initiative: 3, punctuality: 3, leadership: 3, technicalSkills: 3 },
    strengths: '', areasOfImprovement: '', goals: '', managerComments: '', status: 'draft'
  })

  const [hrReviewForm, setHrReviewForm] = useState({
    finalRating: 3, calibratedRating: 3, promotionDecision: 'no', incrementPercentage: 0, comments: ''
  })

  useEffect(() => { fetchData() }, [activeTab])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [empRes, deptRes] = await Promise.all([
        api.get('/employees'), api.get('/departments')
      ])
      setEmployees(empRes.data.employees || empRes.data || [])
      setDepartments(deptRes.data.departments || deptRes.data || [])

      if (activeTab === 'Cycles') {
        const { data } = await api.get('/appraisals/cycles')
        setCycles(data.cycles || [])
      } else if (activeTab === '360° Feedback') {
        const { data } = await api.get('/appraisals/360-feedback')
        setFeedbacks(data.feedbacks || [])
      } else if (activeTab === 'Records' && selectedCycle) {
        const { data } = await api.get(`/appraisals/cycles/${selectedCycle._id}/records`)
        setRecords(data.records || [])
      }
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCycle = async (e) => {
    e.preventDefault()
    try {
      await api.post('/appraisals/cycles', cycleForm)
      setShowCycleForm(false)
      setCycleForm({ name: '', type: 'annual', period: { startDate: '', endDate: '' }, selfReviewDeadline: '', managerReviewDeadline: '', hrReviewDeadline: '', weightage: { goals: 40, competencies: 30, values: 15, feedback360: 15 }, include360Feedback: false, includeSkillAssessment: false })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating cycle')
    }
  }

  const handleActivateCycle = async (cycleId) => {
    if (!window.confirm('Activate this cycle? This will create appraisal records for all applicable employees.')) return
    try {
      const { data } = await api.put(`/appraisals/cycles/${cycleId}/activate`)
      alert(data.message || 'Cycle activated')
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error activating')
    }
  }

  const handleDeleteCycle = async (cycleId) => {
    if (!window.confirm('Delete this cycle and all its records?')) return
    try {
      await api.delete(`/appraisals/cycles/${cycleId}`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error deleting')
    }
  }

  const handleSubmitFeedback = async (e) => {
    e.preventDefault()
    try {
      const overallRating = Object.values(feedbackForm.ratings).reduce((a, b) => a + b, 0) / Object.values(feedbackForm.ratings).length
      await api.post('/appraisals/360-feedback', { ...feedbackForm, overallRating: Math.round(overallRating * 100) / 100 })
      setShowFeedbackForm(false)
      setFeedbackForm({ employee: '', reviewer: '', period: 'quarterly', reviewYear: new Date().getFullYear(), reviewMonth: new Date().getMonth() + 1, ratings: { productivity: 3, quality: 3, communication: 3, teamwork: 3, initiative: 3, punctuality: 3, leadership: 3, technicalSkills: 3 }, strengths: '', areasOfImprovement: '', goals: '', managerComments: '', status: 'draft' })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error submitting feedback')
    }
  }

  const handleHRReview = async (recordId) => {
    try {
      await api.put(`/appraisals/records/${recordId}/hr-review`, hrReviewForm)
      setSelectedRecord(null)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error submitting HR review')
    }
  }

  const viewCycleRecords = (cycle) => {
    setSelectedCycle(cycle)
    setActiveTab('Records')
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Appraisals & Reviews</h2>
          <p className="text-gray-500 mt-1">Manage appraisal cycles, 360° feedback &amp; performance calibration</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {TABS.map(tab => (
          <button key={tab} onClick={() => { setActiveTab(tab); if (tab !== 'Records') setSelectedCycle(null) }}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}>
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <>
          {/* CYCLES TAB */}
          {activeTab === 'Cycles' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => setShowCycleForm(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">
                  + New Cycle
                </button>
              </div>

              <div className="grid gap-4">
                {cycles.map(cycle => (
                  <div key={cycle._id} className="bg-white rounded-xl shadow-sm border p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold">{cycle.name}</h3>
                        <p className="text-sm text-gray-500">{cycle.type} &bull; {new Date(cycle.period?.startDate).toLocaleDateString()} - {new Date(cycle.period?.endDate).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${cycleStatusColors[cycle.status]}`}>{cycle.status}</span>
                        {cycle.status === 'draft' && (
                          <>
                            <button onClick={() => handleActivateCycle(cycle._id)} className="text-green-600 hover:text-green-800 text-sm font-medium">Activate</button>
                            <button onClick={() => handleDeleteCycle(cycle._id)} className="text-red-600 hover:text-red-800 text-sm font-medium">Delete</button>
                          </>
                        )}
                        {cycle.status !== 'draft' && (
                          <button onClick={() => viewCycleRecords(cycle)} className="text-primary-600 hover:text-primary-800 text-sm font-medium">View Records</button>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 flex gap-6 text-sm text-gray-500">
                      {cycle.selfReviewDeadline && <span>Self-review by: {new Date(cycle.selfReviewDeadline).toLocaleDateString()}</span>}
                      {cycle.managerReviewDeadline && <span>Manager review by: {new Date(cycle.managerReviewDeadline).toLocaleDateString()}</span>}
                    </div>
                  </div>
                ))}
                {cycles.length === 0 && <p className="text-gray-500 text-center py-12">No appraisal cycles yet. Create one to get started.</p>}
              </div>

              {/* Create Cycle Modal */}
              {showCycleForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                  <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                    <div className="p-6 border-b flex items-center justify-between">
                      <h3 className="text-xl font-bold">Create Appraisal Cycle</h3>
                      <button onClick={() => setShowCycleForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
                    </div>
                    <form onSubmit={handleCreateCycle} className="p-6 space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Cycle Name</label>
                        <input type="text" required value={cycleForm.name} onChange={(e) => setCycleForm({ ...cycleForm, name: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="FY 2025-26 Annual Appraisal" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                          <select value={cycleForm.type} onChange={(e) => setCycleForm({ ...cycleForm, type: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                            <option value="annual">Annual</option>
                            <option value="half-yearly">Half-Yearly</option>
                            <option value="quarterly">Quarterly</option>
                            <option value="probation">Probation</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                          <input type="date" required value={cycleForm.period.startDate} onChange={(e) => setCycleForm({ ...cycleForm, period: { ...cycleForm.period, startDate: e.target.value } })} className="w-full border rounded-lg px-3 py-2" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                          <input type="date" required value={cycleForm.period.endDate} onChange={(e) => setCycleForm({ ...cycleForm, period: { ...cycleForm.period, endDate: e.target.value } })} className="w-full border rounded-lg px-3 py-2" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Self-Review Deadline</label>
                          <input type="date" value={cycleForm.selfReviewDeadline} onChange={(e) => setCycleForm({ ...cycleForm, selfReviewDeadline: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Manager Review Deadline</label>
                          <input type="date" value={cycleForm.managerReviewDeadline} onChange={(e) => setCycleForm({ ...cycleForm, managerReviewDeadline: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">HR Review Deadline</label>
                          <input type="date" value={cycleForm.hrReviewDeadline} onChange={(e) => setCycleForm({ ...cycleForm, hrReviewDeadline: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={cycleForm.include360Feedback} onChange={(e) => setCycleForm({ ...cycleForm, include360Feedback: e.target.checked })} className="rounded" />
                          <span className="text-sm">Include 360° Feedback</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={cycleForm.includeSkillAssessment} onChange={(e) => setCycleForm({ ...cycleForm, includeSkillAssessment: e.target.checked })} className="rounded" />
                          <span className="text-sm">Include Skill Assessment</span>
                        </label>
                      </div>
                      <div className="flex justify-end gap-3 pt-4">
                        <button type="button" onClick={() => setShowCycleForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Create Cycle</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 360° FEEDBACK TAB */}
          {activeTab === '360° Feedback' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => setShowFeedbackForm(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">
                  + New 360° Feedback
                </button>
              </div>

              <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Employee</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Reviewer</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Period</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Overall Rating</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {feedbacks.map(fb => (
                      <tr key={fb._id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium">{fb.employee?.firstName} {fb.employee?.lastName}</td>
                        <td className="px-6 py-4">{fb.reviewer?.firstName} {fb.reviewer?.lastName}</td>
                        <td className="px-6 py-4 text-sm">{fb.period} - {fb.reviewYear}</td>
                        <td className="px-6 py-4">
                          {fb.overallRating ? (
                            <div className="flex items-center gap-1">
                              <span className="font-bold text-primary-600">{fb.overallRating.toFixed(1)}</span>
                              <span className="text-gray-400">/5</span>
                            </div>
                          ) : '-'}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${fb.status === 'submitted' ? 'bg-green-100 text-green-800' : fb.status === 'draft' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'}`}>
                            {fb.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {feedbacks.length === 0 && <tr><td colSpan="5" className="px-6 py-12 text-center text-gray-500">No 360° feedback records</td></tr>}
                  </tbody>
                </table>
              </div>

              {/* 360 Feedback Form Modal */}
              {showFeedbackForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                  <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                    <div className="p-6 border-b flex items-center justify-between">
                      <h3 className="text-xl font-bold">New 360° Feedback</h3>
                      <button onClick={() => setShowFeedbackForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
                    </div>
                    <form onSubmit={handleSubmitFeedback} className="p-6 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Employee Being Reviewed</label>
                          <select required value={feedbackForm.employee} onChange={(e) => setFeedbackForm({ ...feedbackForm, employee: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                            <option value="">Select Employee</option>
                            {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName} ({emp.employeeId})</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Reviewer</label>
                          <select required value={feedbackForm.reviewer} onChange={(e) => setFeedbackForm({ ...feedbackForm, reviewer: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                            <option value="">Select Reviewer</option>
                            {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName} ({emp.employeeId})</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Period</label>
                          <select value={feedbackForm.period} onChange={(e) => setFeedbackForm({ ...feedbackForm, period: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                            <option value="monthly">Monthly</option>
                            <option value="quarterly">Quarterly</option>
                            <option value="half-yearly">Half-Yearly</option>
                            <option value="annual">Annual</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                          <select value={feedbackForm.status} onChange={(e) => setFeedbackForm({ ...feedbackForm, status: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                            <option value="draft">Save as Draft</option>
                            <option value="submitted">Submit</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold mb-3">Ratings (1-5 Scale)</h4>
                        <div className="grid grid-cols-2 gap-3">
                          {RATING_CATS.map(cat => (
                            <div key={cat.key} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                              <label className="text-sm font-medium">{cat.label}</label>
                              <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map(v => (
                                  <button key={v} type="button"
                                    onClick={() => setFeedbackForm({ ...feedbackForm, ratings: { ...feedbackForm.ratings, [cat.key]: v } })}
                                    className={`w-8 h-8 rounded-full text-sm font-medium ${feedbackForm.ratings[cat.key] >= v ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                                    {v}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Strengths</label>
                          <textarea value={feedbackForm.strengths} onChange={(e) => setFeedbackForm({ ...feedbackForm, strengths: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="3" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Areas of Improvement</label>
                          <textarea value={feedbackForm.areasOfImprovement} onChange={(e) => setFeedbackForm({ ...feedbackForm, areasOfImprovement: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="3" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Comments</label>
                        <textarea value={feedbackForm.managerComments} onChange={(e) => setFeedbackForm({ ...feedbackForm, managerComments: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" />
                      </div>

                      <div className="flex justify-end gap-3 pt-4">
                        <button type="button" onClick={() => setShowFeedbackForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Submit Feedback</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* RECORDS TAB */}
          {activeTab === 'Records' && (
            <div className="space-y-4">
              {selectedCycle && (
                <div className="bg-primary-50 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-primary-800">{selectedCycle.name}</h3>
                    <p className="text-sm text-primary-600">{selectedCycle.type} &bull; {selectedCycle.status}</p>
                  </div>
                  <button onClick={() => { setSelectedCycle(null); setActiveTab('Cycles') }} className="text-primary-600 text-sm">← Back to Cycles</button>
                </div>
              )}

              <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Employee</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Department</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Self Review</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Manager Review</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Final Rating</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Band</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {records.map(rec => (
                      <tr key={rec._id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium">{rec.employee?.firstName} {rec.employee?.lastName}</td>
                        <td className="px-6 py-4 text-sm">{rec.department?.name || '-'}</td>
                        <td className="px-6 py-4 text-sm">{rec.selfReview?.goalRating ? `${rec.selfReview.goalRating}/5` : 'Pending'}</td>
                        <td className="px-6 py-4 text-sm">{rec.managerReview?.goalRating ? `${rec.managerReview.goalRating}/5` : 'Pending'}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${cycleStatusColors[rec.status] || 'bg-gray-100'}`}>{rec.status}</span>
                        </td>
                        <td className="px-6 py-4 text-sm font-bold">{rec.overallRating ? `${rec.overallRating}/5` : '-'}</td>
                        <td className="px-6 py-4">
                          {rec.performanceBand && <span className={`px-2 py-1 rounded-full text-xs font-medium ${bandColors[rec.performanceBand] || 'bg-gray-100'}`}>{rec.performanceBand?.replace(/-/g, ' ')}</span>}
                        </td>
                        <td className="px-6 py-4">
                          {rec.status === 'hr-review' && (
                            <button onClick={() => setSelectedRecord(rec)} className="text-primary-600 hover:text-primary-800 text-sm font-medium">HR Review</button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {records.length === 0 && <tr><td colSpan="8" className="px-6 py-12 text-center text-gray-500">{selectedCycle ? 'No records for this cycle' : 'Select a cycle to view records'}</td></tr>}
                  </tbody>
                </table>
              </div>

              {/* HR Review Modal */}
              {selectedRecord && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                  <div className="bg-white rounded-2xl w-full max-w-lg">
                    <div className="p-6 border-b flex items-center justify-between">
                      <h3 className="text-xl font-bold">HR Review / Calibration</h3>
                      <button onClick={() => setSelectedRecord(null)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
                    </div>
                    <div className="p-6 space-y-4">
                      <p className="text-gray-600">{selectedRecord.employee?.firstName} {selectedRecord.employee?.lastName}</p>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Final Rating</label>
                          <input type="number" min="1" max="5" step="0.1" value={hrReviewForm.finalRating} onChange={(e) => setHrReviewForm({ ...hrReviewForm, finalRating: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Calibrated Rating</label>
                          <input type="number" min="1" max="5" step="0.1" value={hrReviewForm.calibratedRating} onChange={(e) => setHrReviewForm({ ...hrReviewForm, calibratedRating: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Promotion Decision</label>
                          <select value={hrReviewForm.promotionDecision} onChange={(e) => setHrReviewForm({ ...hrReviewForm, promotionDecision: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                            <option value="no">No</option>
                            <option value="deferred">Deferred</option>
                            <option value="approved">Approved</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Increment %</label>
                          <input type="number" min="0" step="0.5" value={hrReviewForm.incrementPercentage} onChange={(e) => setHrReviewForm({ ...hrReviewForm, incrementPercentage: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Comments</label>
                        <textarea value={hrReviewForm.comments} onChange={(e) => setHrReviewForm({ ...hrReviewForm, comments: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="3" />
                      </div>
                      <div className="flex justify-end gap-3 pt-4">
                        <button onClick={() => setSelectedRecord(null)} className="px-4 py-2 border rounded-lg">Cancel</button>
                        <button onClick={() => handleHRReview(selectedRecord._id)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Submit HR Review</button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
