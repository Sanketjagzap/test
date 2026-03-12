import { useState, useEffect } from 'react'
import api from '../../utils/api'

const ratingLabels = { 1: 'Needs Improvement', 2: 'Below Expectations', 3: 'Meets Expectations', 4: 'Exceeds Expectations', 5: 'Outstanding' }

export default function TeamAppraisals() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [reviewForm, setReviewForm] = useState({
    rating: 3, strengths: '', improvements: '', goals: '', comments: '', recommendPromotion: false
  })

  useEffect(() => { fetchTeamAppraisals() }, [])

  const fetchTeamAppraisals = async () => {
    try {
      const { data } = await api.get('/appraisals/team')
      setRecords(data.records || [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const openReview = (record) => {
    setSelectedRecord(record)
    if (record.managerReview?.submitted) {
      setReviewForm({
        rating: record.managerReview.rating || 3,
        strengths: record.managerReview.strengths || '',
        improvements: record.managerReview.improvements || '',
        goals: record.managerReview.goals || '',
        comments: record.managerReview.comments || '',
        recommendPromotion: record.managerReview.recommendPromotion || false
      })
    } else {
      setReviewForm({ rating: 3, strengths: '', improvements: '', goals: '', comments: '', recommendPromotion: false })
    }
  }

  const handleSubmitReview = async (e) => {
    e.preventDefault()
    if (!selectedRecord) return
    try {
      await api.post(`/appraisals/records/${selectedRecord._id}/manager-review`, {
        ...reviewForm,
        rating: Number(reviewForm.rating)
      })
      setSelectedRecord(null)
      fetchTeamAppraisals()
    } catch (error) {
      alert(error.response?.data?.message || 'Error submitting review')
    }
  }

  const getStatus = (record) => {
    if (record.employeeAcknowledgement?.acknowledged) return { label: 'Completed', color: 'bg-green-100 text-green-800' }
    if (record.hrReview?.submitted) return { label: 'HR Reviewed', color: 'bg-purple-100 text-purple-800' }
    if (record.managerReview?.submitted) return { label: 'Your Review Done', color: 'bg-blue-100 text-blue-800' }
    if (record.selfReview?.submitted) return { label: 'Self Review Done', color: 'bg-yellow-100 text-yellow-800' }
    return { label: 'Pending', color: 'bg-gray-100 text-gray-800' }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  )

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Team Appraisals</h2>
        <p className="text-gray-500 mt-1">Review and rate your team members' performance</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Total Records</p>
          <p className="text-2xl font-bold text-gray-900">{records.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Pending Your Review</p>
          <p className="text-2xl font-bold text-yellow-600">{records.filter(r => r.selfReview?.submitted && !r.managerReview?.submitted).length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Reviewed</p>
          <p className="text-2xl font-bold text-green-600">{records.filter(r => r.managerReview?.submitted).length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Awaiting Self Review</p>
          <p className="text-2xl font-bold text-gray-400">{records.filter(r => !r.selfReview?.submitted).length}</p>
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Employee</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Cycle</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Self Rating</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Your Rating</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Final Rating</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody>
              {records.map(record => {
                const status = getStatus(record)
                const emp = record.employee
                return (
                  <tr key={record._id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium">{emp?.firstName} {emp?.lastName}</div>
                      <div className="text-gray-500 text-xs">{emp?.designation}</div>
                    </td>
                    <td className="px-4 py-3">{record.cycle?.name || '-'}</td>
                    <td className="px-4 py-3">
                      {record.selfReview?.submitted ? (
                        <span className="font-medium">{record.selfReview.rating}/5</span>
                      ) : (
                        <span className="text-gray-400">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {record.managerReview?.submitted ? (
                        <span className="font-medium text-primary-600">{record.managerReview.rating}/5</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {record.overallRating ? (
                        <div className="flex items-center gap-1">
                          <span className="text-lg font-bold">{record.overallRating.toFixed(1)}</span>
                          {record.performanceBand && <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">{record.performanceBand}</span>}
                        </div>
                      ) : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.color}`}>{status.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      {record.selfReview?.submitted && !record.managerReview?.submitted ? (
                        <button onClick={() => openReview(record)} className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs hover:bg-primary-700">Review</button>
                      ) : record.managerReview?.submitted ? (
                        <button onClick={() => openReview(record)} className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs hover:bg-gray-50">View</button>
                      ) : (
                        <span className="text-xs text-gray-400">Waiting</span>
                      )}
                    </td>
                  </tr>
                )
              })}
              {records.length === 0 && (
                <tr><td colSpan="7" className="text-center py-8 text-gray-500">No team appraisals found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">
                  {selectedRecord.managerReview?.submitted ? 'Review Details' : 'Manager Review'}
                </h3>
                <p className="text-gray-500 text-sm">{selectedRecord.employee?.firstName} {selectedRecord.employee?.lastName} - {selectedRecord.cycle?.name}</p>
              </div>
              <button onClick={() => setSelectedRecord(null)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-5">
              {/* Employee Self Review Summary */}
              {selectedRecord.selfReview?.submitted && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-800 mb-2">Employee Self Review (Rating: {selectedRecord.selfReview.rating}/5)</h4>
                  <div className="space-y-2 text-sm">
                    {selectedRecord.selfReview.goals && <p><span className="font-medium">Goals:</span> {selectedRecord.selfReview.goals}</p>}
                    {selectedRecord.selfReview.achievements && <p><span className="font-medium">Achievements:</span> {selectedRecord.selfReview.achievements}</p>}
                    {selectedRecord.selfReview.challenges && <p><span className="font-medium">Challenges:</span> {selectedRecord.selfReview.challenges}</p>}
                  </div>
                </div>
              )}

              {/* Manager Review Form */}
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Your Rating</label>
                  <select value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })} className="w-full border rounded-lg px-3 py-2" disabled={selectedRecord.managerReview?.submitted}>
                    {[1, 2, 3, 4, 5].map(v => <option key={v} value={v}>{v} - {ratingLabels[v]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Key Strengths</label>
                  <textarea required value={reviewForm.strengths} onChange={(e) => setReviewForm({ ...reviewForm, strengths: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" disabled={selectedRecord.managerReview?.submitted} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Areas for Improvement</label>
                  <textarea value={reviewForm.improvements} onChange={(e) => setReviewForm({ ...reviewForm, improvements: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" disabled={selectedRecord.managerReview?.submitted} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Goals for Next Period</label>
                  <textarea value={reviewForm.goals} onChange={(e) => setReviewForm({ ...reviewForm, goals: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" disabled={selectedRecord.managerReview?.submitted} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Comments</label>
                  <textarea value={reviewForm.comments} onChange={(e) => setReviewForm({ ...reviewForm, comments: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" disabled={selectedRecord.managerReview?.submitted} />
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="recommendPromotion" checked={reviewForm.recommendPromotion} onChange={(e) => setReviewForm({ ...reviewForm, recommendPromotion: e.target.checked })} disabled={selectedRecord.managerReview?.submitted} />
                  <label htmlFor="recommendPromotion" className="text-sm font-medium text-gray-700">Recommend for Promotion</label>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button type="button" onClick={() => setSelectedRecord(null)} className="px-4 py-2 border rounded-lg">Close</button>
                  {!selectedRecord.managerReview?.submitted && (
                    <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Submit Review</button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
