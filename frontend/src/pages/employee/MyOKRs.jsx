import { useState, useEffect } from 'react'
import api from '../../utils/api'

export default function MyOKRs() {
  const [okrs, setOkrs] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState('all')

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const res = await api.get('/okr')
      setOkrs(res.data.okrs || res.data.data || [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const viewDetail = async (id) => {
    try {
      const res = await api.get(`/okr/${id}`)
      setSelected(res.data.data || res.data)
    } catch (error) {
      alert('Error loading details')
    }
  }

  const updateProgress = async (okrId, krIndex, progress) => {
    try {
      await api.put(`/okr/${okrId}/key-results/${krIndex}`, { currentValue: progress })
      viewDetail(okrId)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error updating progress')
    }
  }

  const statusColors = {
    'draft': 'bg-gray-100 text-gray-800',
    'active': 'bg-blue-100 text-blue-800',
    'completed': 'bg-green-100 text-green-800',
    'cancelled': 'bg-red-100 text-red-800',
    'archived': 'bg-yellow-100 text-yellow-800'
  }

  const filtered = filter === 'all' ? okrs : okrs.filter(o => o.overallStatus === filter)
  const activeOkrs = okrs.filter(o => o.overallStatus === 'active')

  const avgProgress = activeOkrs.length > 0
    ? Math.round(activeOkrs.reduce((sum, o) => {
        const krs = o.keyResults || []
        const okrProg = krs.length > 0 ? krs.reduce((s, kr) => s + (kr.currentValue || 0) / (kr.targetValue || 1) * 100, 0) / krs.length : 0
        return sum + okrProg
      }, 0) / activeOkrs.length)
    : 0

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">My OKRs</h2>
        <p className="text-gray-500 mt-1">Track your objectives and key results</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Total OKRs</p>
          <p className="text-2xl font-bold">{okrs.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Active</p>
          <p className="text-2xl font-bold text-blue-600">{activeOkrs.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Avg Progress</p>
          <p className="text-2xl font-bold text-primary-600">{avgProgress}%</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Completed</p>
          <p className="text-2xl font-bold text-green-600">{okrs.filter(o => o.overallStatus === 'completed').length}</p>
        </div>
      </div>

      <div className="flex gap-2">
        {['all', 'active', 'draft', 'completed'].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize ${filter === s ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{s}</button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.map(okr => {
          const krs = okr.keyResults || []
          const progress = krs.length > 0 ? Math.round(krs.reduce((s, kr) => s + (kr.currentValue || 0) / (kr.targetValue || 1) * 100, 0) / krs.length) : 0

          return (
            <div key={okr._id} className="bg-white rounded-xl shadow-sm border p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900 cursor-pointer hover:text-primary-600" onClick={() => viewDetail(okr._id)}>{okr.title || okr.objective}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[okr.overallStatus]}`}>{okr.overallStatus}</span>
                  </div>
                  {okr.description && <p className="text-sm text-gray-500 mt-1">{okr.description}</p>}
                </div>
                <div className="text-right ml-4">
                  <p className="text-2xl font-bold text-primary-600">{progress}%</p>
                  <p className="text-xs text-gray-500">overall</p>
                </div>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2 mb-4">
                <div className="bg-primary-600 h-2 rounded-full transition-all" style={{ width: `${Math.min(progress, 100)}%` }}></div>
              </div>
              <div className="space-y-2">
                {krs.slice(0, 3).map((kr, i) => {
                  const krProg = Math.round((kr.currentValue || 0) / (kr.targetValue || 1) * 100)
                  return (
                    <div key={i} className="flex items-center gap-3 text-sm">
                      <div className="w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0" style={{ borderColor: krProg >= 100 ? '#16a34a' : '#d1d5db' }}>
                        {krProg >= 100 && <div className="w-2 h-2 rounded-full bg-green-600"></div>}
                      </div>
                      <span className="flex-1 text-gray-700">{kr.title || kr.result}</span>
                      <span className="text-xs text-gray-500">{kr.currentValue || 0}/{kr.targetValue || 0}</span>
                      <div className="w-20 bg-gray-100 rounded-full h-1.5">
                        <div className="bg-primary-500 h-1.5 rounded-full" style={{ width: `${Math.min(krProg, 100)}%` }}></div>
                      </div>
                    </div>
                  )
                })}
                {krs.length > 3 && <p className="text-xs text-gray-400 pl-7">+{krs.length - 3} more key results</p>}
              </div>
            </div>
          )
        })}
      </div>
      {filtered.length === 0 && <p className="text-gray-500 text-center py-12">No OKRs found</p>}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">{selected.title || selected.objective}</h3>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[selected.overallStatus]}`}>{selected.overallStatus}</span>
                {selected.period && <span className="text-sm text-gray-500">{selected.period}</span>}
              </div>
              {selected.description && <p className="text-sm text-gray-600">{selected.description}</p>}

              <div>
                <h4 className="font-semibold mb-3">Key Results</h4>
                <div className="space-y-3">
                  {(selected.keyResults || []).map((kr, i) => {
                    const krProg = Math.round((kr.currentValue || 0) / (kr.targetValue || 1) * 100)
                    return (
                      <div key={i} className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">{kr.title || kr.result}</span>
                          <span className="text-sm font-bold">{krProg}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                          <div className={`h-2 rounded-full ${krProg >= 100 ? 'bg-green-500' : krProg >= 70 ? 'bg-blue-500' : 'bg-yellow-500'}`} style={{ width: `${Math.min(krProg, 100)}%` }}></div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">{kr.currentValue || 0} / {kr.targetValue || 0} {kr.unit || ''}</span>
                          {selected.overallStatus === 'active' && (
                            <button onClick={() => {
                              const val = prompt(`Update progress for "${kr.title || kr.result}" (current: ${kr.currentValue || 0}):`)
                              if (val) updateProgress(selected._id, i, Number(val))
                            }} className="text-xs text-primary-600 hover:underline">Update</button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {selected.review && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-800 mb-1">Review</h4>
                  <p className="text-sm">Rating: {selected.review.rating}/5</p>
                  {selected.review.comments && <p className="text-sm text-gray-600 mt-1">{selected.review.comments}</p>}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
