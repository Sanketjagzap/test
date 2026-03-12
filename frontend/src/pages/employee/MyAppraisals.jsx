import { useState, useEffect } from 'react'
import api from '../../utils/api'

const ratingLabels = { 1: 'Needs Improvement', 2: 'Below Expectations', 3: 'Meets Expectations', 4: 'Exceeds Expectations', 5: 'Outstanding' }
const bandColors = {
  'A+': 'bg-green-100 text-green-800', 'A': 'bg-green-100 text-green-800',
  'B+': 'bg-blue-100 text-blue-800', 'B': 'bg-blue-100 text-blue-800',
  'C': 'bg-yellow-100 text-yellow-800', 'D': 'bg-red-100 text-red-800'
}

export default function MyAppraisals() {
  const [appraisals, setAppraisals] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedAppraisal, setSelectedAppraisal] = useState(null)
  const [selfReviewForm, setSelfReviewForm] = useState({
    goals: '', achievements: '', challenges: '', rating: 3, comments: ''
  })

  useEffect(() => { fetchAppraisals() }, [])

  const fetchAppraisals = async () => {
    try {
      const { data } = await api.get('/appraisals/my-appraisals')
      setAppraisals(data.records || [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSelfReview = async (e) => {
    e.preventDefault()
    if (!selectedAppraisal) return
    try {
      await api.post(`/appraisals/records/${selectedAppraisal._id}/self-review`, {
        ...selfReviewForm,
        rating: Number(selfReviewForm.rating)
      })
      setSelectedAppraisal(null)
      fetchAppraisals()
    } catch (error) {
      alert(error.response?.data?.message || 'Error submitting self-review')
    }
  }

  const handleAcknowledge = async (id) => {
    try {
      await api.post(`/appraisals/records/${id}/acknowledge`)
      fetchAppraisals()
    } catch (error) {
      alert(error.response?.data?.message || 'Error acknowledging')
    }
  }

  const openSelfReview = (appraisal) => {
    setSelectedAppraisal(appraisal)
    if (appraisal.selfReview?.submitted) {
      setSelfReviewForm({
        goals: appraisal.selfReview.goals || '',
        achievements: appraisal.selfReview.achievements || '',
        challenges: appraisal.selfReview.challenges || '',
        rating: appraisal.selfReview.rating || 3,
        comments: appraisal.selfReview.comments || ''
      })
    } else {
      setSelfReviewForm({ goals: '', achievements: '', challenges: '', rating: 3, comments: '' })
    }
  }

  const getStatusStep = (appraisal) => {
    if (appraisal.employeeAcknowledgement?.acknowledged) return { step: 4, label: 'Acknowledged' }
    if (appraisal.hrReview?.submitted) return { step: 3, label: 'HR Reviewed' }
    if (appraisal.managerReview?.submitted) return { step: 2, label: 'Manager Reviewed' }
    if (appraisal.selfReview?.submitted) return { step: 1, label: 'Self Review Done' }
    return { step: 0, label: 'Pending Self Review' }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  )

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">My Appraisals</h2>
        <p className="text-gray-500 mt-1">View your performance appraisals and submit self-reviews</p>
      </div>

      {/* Cards */}
      <div className="space-y-4">
        {appraisals.map(appraisal => {
          const status = getStatusStep(appraisal)
          return (
            <div key={appraisal._id} className="bg-white rounded-xl shadow-sm border p-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">{appraisal.cycle?.name || 'Appraisal'}</h3>
                  <p className="text-sm text-gray-500">
                    {appraisal.cycle?.type} &bull; {appraisal.cycle?.period?.start ? new Date(appraisal.cycle.period.start).toLocaleDateString() : ''} - {appraisal.cycle?.period?.end ? new Date(appraisal.cycle.period.end).toLocaleDateString() : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {appraisal.overallRating && (
                    <span className="text-lg font-bold text-primary-600">{appraisal.overallRating.toFixed(1)}/5</span>
                  )}
                  {appraisal.performanceBand && (
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${bandColors[appraisal.performanceBand] || 'bg-gray-100'}`}>{appraisal.performanceBand}</span>
                  )}
                </div>
              </div>

              {/* Progress Steps */}
              <div className="flex items-center gap-1 mb-4">
                {['Self Review', 'Manager Review', 'HR Review', 'Acknowledged'].map((step, i) => (
                  <div key={step} className="flex items-center flex-1">
                    <div className={`h-2 flex-1 rounded-full ${i < status.step ? 'bg-green-500' : i === status.step ? 'bg-yellow-400' : 'bg-gray-200'}`} />
                  </div>
                ))}
              </div>
              <p className="text-sm text-gray-600 mb-4">Status: <span className="font-medium">{status.label}</span></p>

              {/* Review Summaries */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                {appraisal.selfReview?.submitted && (
                  <div className="bg-blue-50 rounded-lg p-3">
                    <p className="text-xs font-medium text-blue-700 mb-1">Self Review</p>
                    <p className="text-sm">Rating: {appraisal.selfReview.rating}/5 - {ratingLabels[appraisal.selfReview.rating]}</p>
                  </div>
                )}
                {appraisal.managerReview?.submitted && (
                  <div className="bg-purple-50 rounded-lg p-3">
                    <p className="text-xs font-medium text-purple-700 mb-1">Manager Review</p>
                    <p className="text-sm">Rating: {appraisal.managerReview.rating}/5 - {ratingLabels[appraisal.managerReview.rating]}</p>
                  </div>
                )}
                {appraisal.hrReview?.submitted && (
                  <div className="bg-green-50 rounded-lg p-3">
                    <p className="text-xs font-medium text-green-700 mb-1">HR Review</p>
                    <p className="text-sm">Final Rating: {appraisal.hrReview.finalRating}/5</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                {!appraisal.selfReview?.submitted && (
                  <button onClick={() => openSelfReview(appraisal)} className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700">Submit Self Review</button>
                )}
                {appraisal.hrReview?.submitted && !appraisal.employeeAcknowledgement?.acknowledged && (
                  <button onClick={() => handleAcknowledge(appraisal._id)} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">Acknowledge</button>
                )}
                {appraisal.selfReview?.submitted && (
                  <button onClick={() => openSelfReview(appraisal)} className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-sm hover:bg-gray-50">View Self Review</button>
                )}
              </div>
            </div>
          )
        })}
        {appraisals.length === 0 && (
          <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
            <p className="text-gray-500 text-lg">No appraisals found</p>
            <p className="text-gray-400 mt-1">Appraisals will appear here when your HR team initiates an appraisal cycle</p>
          </div>
        )}
      </div>

      {/* Self Review Modal */}
      {selectedAppraisal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">{selectedAppraisal.selfReview?.submitted ? 'Self Review' : 'Submit Self Review'}</h3>
              <button onClick={() => setSelectedAppraisal(null)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleSelfReview} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Goals & Objectives</label>
                <textarea required value={selfReviewForm.goals} onChange={(e) => setSelfReviewForm({ ...selfReviewForm, goals: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="3" placeholder="List your key goals for this period" disabled={selectedAppraisal.selfReview?.submitted} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Key Achievements</label>
                <textarea required value={selfReviewForm.achievements} onChange={(e) => setSelfReviewForm({ ...selfReviewForm, achievements: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="3" placeholder="Describe your key achievements" disabled={selectedAppraisal.selfReview?.submitted} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Challenges Faced</label>
                <textarea value={selfReviewForm.challenges} onChange={(e) => setSelfReviewForm({ ...selfReviewForm, challenges: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" placeholder="Any challenges you encountered" disabled={selectedAppraisal.selfReview?.submitted} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Self Rating</label>
                <select value={selfReviewForm.rating} onChange={(e) => setSelfReviewForm({ ...selfReviewForm, rating: e.target.value })} className="w-full border rounded-lg px-3 py-2" disabled={selectedAppraisal.selfReview?.submitted}>
                  {[1, 2, 3, 4, 5].map(v => <option key={v} value={v}>{v} - {ratingLabels[v]}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Additional Comments</label>
                <textarea value={selfReviewForm.comments} onChange={(e) => setSelfReviewForm({ ...selfReviewForm, comments: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" disabled={selectedAppraisal.selfReview?.submitted} />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setSelectedAppraisal(null)} className="px-4 py-2 border rounded-lg">Close</button>
                {!selectedAppraisal.selfReview?.submitted && (
                  <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Submit Self Review</button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
