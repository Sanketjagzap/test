import { useState, useEffect } from 'react'
import api from '../../utils/api'

export default function MyTraining() {
  const [trainings, setTrainings] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState('ALL')

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const res = await api.get('/trainings')
      const all = res.data.data || res.data || []
      setTrainings(all)
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const viewDetail = async (id) => {
    try {
      const res = await api.get(`/trainings/${id}`)
      setSelected(res.data.data || res.data)
    } catch (error) {
      alert('Error loading details')
    }
  }

  const statusColors = {
    'SCHEDULED': 'bg-blue-100 text-blue-800',
    'IN_PROGRESS': 'bg-yellow-100 text-yellow-800',
    'COMPLETED': 'bg-green-100 text-green-800',
    'CANCELLED': 'bg-red-100 text-red-800'
  }

  const filtered = filter === 'ALL' ? trainings : trainings.filter(t => t.status === filter)

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">My Training</h2>
        <p className="text-gray-500 mt-1">View your enrolled training programs and progress</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Total Programs</p>
          <p className="text-2xl font-bold">{trainings.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">In Progress</p>
          <p className="text-2xl font-bold text-yellow-600">{trainings.filter(t => t.status === 'IN_PROGRESS').length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Completed</p>
          <p className="text-2xl font-bold text-green-600">{trainings.filter(t => t.status === 'COMPLETED').length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Upcoming</p>
          <p className="text-2xl font-bold text-blue-600">{trainings.filter(t => t.status === 'SCHEDULED').length}</p>
        </div>
      </div>

      <div className="flex gap-2">
        {['ALL', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED'].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${filter === s ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(t => (
          <div key={t._id} className="bg-white rounded-xl shadow-sm border p-5 hover:shadow-md transition-shadow cursor-pointer" onClick={() => viewDetail(t._id)}>
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-semibold text-gray-900">{t.programName || t.name}</h3>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[t.status] || 'bg-gray-100'}`}>{t.status?.replace('_', ' ')}</span>
            </div>
            <div className="space-y-2 text-sm text-gray-600">
              <p>Type: <span className="font-medium">{t.trainingType || t.type}</span></p>
              <p>Duration: <span className="font-medium">{t.duration || '-'} hours</span></p>
              {t.startDate && <p>Starts: <span className="font-medium">{new Date(t.startDate).toLocaleDateString()}</span></p>}
            </div>
          </div>
        ))}
      </div>
      {filtered.length === 0 && <p className="text-gray-500 text-center py-12">No training programs found</p>}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">{selected.programName || selected.name}</h3>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-gray-500">Status</p><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[selected.status]}`}>{selected.status?.replace('_', ' ')}</span></div>
                <div><p className="text-gray-500">Type</p><p className="font-medium">{selected.trainingType || selected.type}</p></div>
                <div><p className="text-gray-500">Duration</p><p className="font-medium">{selected.duration} hours</p></div>
                <div><p className="text-gray-500">Cost</p><p className="font-medium">₹{selected.cost || 0}</p></div>
              </div>
              {selected.description && (
                <div><p className="text-gray-500 text-sm">Description</p><p className="text-sm mt-1">{selected.description}</p></div>
              )}
              {selected.startDate && (
                <div className="flex gap-4 text-sm">
                  <div><p className="text-gray-500">Start</p><p className="font-medium">{new Date(selected.startDate).toLocaleDateString()}</p></div>
                  <div><p className="text-gray-500">End</p><p className="font-medium">{new Date(selected.endDate).toLocaleDateString()}</p></div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
