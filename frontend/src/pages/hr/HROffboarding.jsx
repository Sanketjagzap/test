import { useState, useEffect } from 'react'
import api from '../../utils/api'

const statusColors = {
  'initiated': 'bg-blue-100 text-blue-800',
  'approved': 'bg-green-100 text-green-800',
  'rejected': 'bg-red-100 text-red-800',
  'notice-period': 'bg-yellow-100 text-yellow-800',
  'completed': 'bg-gray-100 text-gray-800'
}

const taskStatusColors = {
  'pending': 'bg-yellow-100 text-yellow-800',
  'in-progress': 'bg-blue-100 text-blue-800',
  'completed': 'bg-green-100 text-green-800',
  'na': 'bg-gray-100 text-gray-600'
}

export default function HROffboarding() {
  const [offboardings, setOffboardings] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [showDetail, setShowDetail] = useState(false)

  useEffect(() => { fetchOffboardings() }, [statusFilter])

  const fetchOffboardings = async () => {
    try {
      const params = {}
      if (statusFilter) params.status = statusFilter
      const { data } = await api.get('/offboarding', { params })
      setOffboardings(data.offboardings || data || [])
    } catch (error) {
      console.error('Error fetching offboardings:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (id) => {
    if (!window.confirm('Approve this offboarding request?')) return
    try {
      await api.put(`/offboarding/${id}/approve`)
      fetchOffboardings()
    } catch (error) {
      alert(error.response?.data?.message || 'Error approving')
    }
  }

  const handleUpdateTask = async (offboardingId, taskId, taskStatus) => {
    try {
      await api.put(`/offboarding/${offboardingId}/task/${taskId}`, { status: taskStatus })
      if (selectedRecord) {
        const { data } = await api.get(`/offboarding/${offboardingId}`)
        setSelectedRecord(data.offboarding || data)
      }
      fetchOffboardings()
    } catch (error) {
      alert(error.response?.data?.message || 'Error updating task')
    }
  }

  const handleCalculateSettlement = async (id) => {
    try {
      await api.put(`/offboarding/${id}/settlement`)
      const { data } = await api.get(`/offboarding/${id}`)
      setSelectedRecord(data.offboarding || data)
      fetchOffboardings()
    } catch (error) {
      alert(error.response?.data?.message || 'Error calculating settlement')
    }
  }

  const handleComplete = async (id) => {
    if (!window.confirm('Mark this offboarding as completed? Employee status will change to exited.')) return
    try {
      await api.put(`/offboarding/${id}/complete`)
      setShowDetail(false)
      setSelectedRecord(null)
      fetchOffboardings()
    } catch (error) {
      alert(error.response?.data?.message || 'Error completing')
    }
  }

  const viewDetail = async (record) => {
    try {
      const { data } = await api.get(`/offboarding/${record._id}`)
      setSelectedRecord(data.offboarding || data)
      setShowDetail(true)
    } catch {
      setSelectedRecord(record)
      setShowDetail(true)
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
          <h2 className="text-3xl font-bold text-gray-900">Offboarding Management</h2>
          <p className="text-gray-500 mt-1">Manage employee exits, settlements, and asset returns</p>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-4 py-2 border rounded-lg">
          <option value="">All Status</option>
          <option value="initiated">Initiated</option>
          <option value="approved">Approved</option>
          <option value="notice-period">Notice Period</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total', count: offboardings.length, color: 'bg-blue-500' },
          { label: 'Initiated', count: offboardings.filter(o => o.status === 'initiated').length, color: 'bg-yellow-500' },
          { label: 'In Notice', count: offboardings.filter(o => o.status === 'notice-period').length, color: 'bg-orange-500' },
          { label: 'Completed', count: offboardings.filter(o => o.status === 'completed').length, color: 'bg-green-500' },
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

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Employee</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Resignation Date</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Last Working Day</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Notice Period</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Tasks</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {offboardings.map(record => {
              const completedTasks = record.tasks?.filter(t => t.status === 'completed').length || 0
              const totalTasks = record.tasks?.length || 0
              return (
                <tr key={record._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">
                      {record.employee?.firstName} {record.employee?.lastName}
                    </div>
                    <div className="text-sm text-gray-500">{record.employee?.employeeId}</div>
                  </td>
                  <td className="px-6 py-4 text-sm">{record.resignationDate ? new Date(record.resignationDate).toLocaleDateString() : '-'}</td>
                  <td className="px-6 py-4 text-sm">{record.lastWorkingDate ? new Date(record.lastWorkingDate).toLocaleDateString() : '-'}</td>
                  <td className="px-6 py-4 text-sm">{record.noticePeriodDays || 30} days</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[record.status] || 'bg-gray-100'}`}>
                      {record.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">{completedTasks}/{totalTasks}</td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <button onClick={() => viewDetail(record)} className="text-primary-600 hover:text-primary-800 text-sm font-medium">View</button>
                      {record.status === 'initiated' && (
                        <button onClick={() => handleApprove(record._id)} className="text-green-600 hover:text-green-800 text-sm font-medium">Approve</button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
            {offboardings.length === 0 && (
              <tr><td colSpan="7" className="px-6 py-12 text-center text-gray-500">No offboarding records found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Detail Modal */}
      {showDetail && selectedRecord && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">Offboarding Details</h3>
                <p className="text-gray-500">{selectedRecord.employee?.firstName} {selectedRecord.employee?.lastName} ({selectedRecord.employee?.employeeId})</p>
              </div>
              <button onClick={() => { setShowDetail(false); setSelectedRecord(null) }} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-6">
              {/* Timeline Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Status</p>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[selectedRecord.status]}`}>{selectedRecord.status}</span>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Resignation Date</p>
                  <p className="font-medium">{selectedRecord.resignationDate ? new Date(selectedRecord.resignationDate).toLocaleDateString() : '-'}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Last Working Day</p>
                  <p className="font-medium">{selectedRecord.lastWorkingDate ? new Date(selectedRecord.lastWorkingDate).toLocaleDateString() : '-'}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Notice Period</p>
                  <p className="font-medium">{selectedRecord.noticePeriodDays} days</p>
                </div>
              </div>

              {/* Tasks */}
              <div>
                <h4 className="font-semibold text-lg mb-3">Offboarding Tasks</h4>
                <div className="space-y-2">
                  {(selectedRecord.tasks || []).map((task) => (
                    <div key={task._id} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                      <div>
                        <p className="font-medium capitalize">{task.taskName || task.category}</p>
                        <p className="text-sm text-gray-500">{task.category}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${taskStatusColors[task.status]}`}>{task.status}</span>
                        {task.status !== 'completed' && selectedRecord.status !== 'completed' && (
                          <select
                            value={task.status}
                            onChange={(e) => handleUpdateTask(selectedRecord._id, task._id, e.target.value)}
                            className="text-sm border rounded px-2 py-1"
                          >
                            <option value="pending">Pending</option>
                            <option value="in-progress">In Progress</option>
                            <option value="completed">Completed</option>
                          </select>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Settlement */}
              <div>
                <h4 className="font-semibold text-lg mb-3">Full & Final Settlement</h4>
                {selectedRecord.settlement?.settlementStatus ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="bg-green-50 rounded-lg p-3">
                      <p className="text-xs text-gray-500">Gratuity</p>
                      <p className="font-bold text-green-700">₹{selectedRecord.settlement.gratuityAmount?.toLocaleString() || '0'}</p>
                    </div>
                    <div className="bg-blue-50 rounded-lg p-3">
                      <p className="text-xs text-gray-500">Outstanding Balance</p>
                      <p className="font-bold text-blue-700">₹{selectedRecord.settlement.outstandingBalance?.toLocaleString() || '0'}</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-500">Settlement Status</p>
                      <p className="font-medium capitalize">{selectedRecord.settlement.settlementStatus}</p>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => handleCalculateSettlement(selectedRecord._id)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                    Calculate Settlement
                  </button>
                )}
              </div>

              {/* Exit Interview */}
              {selectedRecord.exitInterview?.date && (
                <div>
                  <h4 className="font-semibold text-lg mb-3">Exit Interview</h4>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p><span className="text-gray-500">Date:</span> {new Date(selectedRecord.exitInterview.date).toLocaleDateString()}</p>
                    <p><span className="text-gray-500">Rating:</span> {selectedRecord.exitInterview.rating}/5</p>
                    {selectedRecord.exitInterview.feedback && <p className="mt-2"><span className="text-gray-500">Feedback:</span> {selectedRecord.exitInterview.feedback}</p>}
                  </div>
                </div>
              )}

              {/* Actions */}
              {selectedRecord.status === 'approved' || selectedRecord.status === 'notice-period' ? (
                <div className="flex gap-3 pt-4 border-t">
                  <button onClick={() => handleComplete(selectedRecord._id)} className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
                    Complete Offboarding
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
