import { useState, useEffect } from 'react'
import api from '../../utils/api'

const typeColors = {
  'NATIONAL': 'bg-orange-100 text-orange-800',
  'REGIONAL': 'bg-blue-100 text-blue-800',
  'RELIGIOUS': 'bg-purple-100 text-purple-800',
  'COMPANY': 'bg-green-100 text-green-800',
  'RESTRICTED': 'bg-yellow-100 text-yellow-800'
}

export default function HRHolidays() {
  const [holidays, setHolidays] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [year, setYear] = useState(new Date().getFullYear())

  const [form, setForm] = useState({
    holidayName: '', date: '', holidayType: 'NATIONAL',
    applicableTo: 'ALL', isOptional: false, description: ''
  })

  useEffect(() => { fetchData() }, [year])

  const fetchData = async () => {
    try {
      const [hRes, dRes] = await Promise.all([
        api.get(`/holidays/year/${year}`),
        api.get('/departments')
      ])
      setHolidays(hRes.data.data || [])
      setDepartments(dRes.data.departments || dRes.data || [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/holidays', { ...form, year })
      setShowForm(false)
      setForm({ holidayName: '', date: '', holidayType: 'NATIONAL', applicableTo: 'ALL', isOptional: false, description: '' })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating holiday')
    }
  }

  const handleCancel = async (id) => {
    const reason = prompt('Cancellation reason:')
    if (!reason) return
    try {
      await api.put(`/holidays/${id}/cancel`, { cancellationReason: reason })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error cancelling')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this holiday?')) return
    try {
      await api.delete(`/holidays/${id}`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error')
    }
  }

  const months = Array.from({ length: 12 }, (_, i) => ({
    name: new Date(year, i).toLocaleString('default', { month: 'long' }),
    holidays: holidays.filter(h => new Date(h.date).getMonth() === i)
  }))

  const activeHolidays = holidays.filter(h => h.status !== 'CANCELLED')

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Holiday Calendar</h2>
          <p className="text-gray-500 mt-1">Manage company holidays and restricted holidays</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={year} onChange={e => setYear(Number(e.target.value))} className="border rounded-lg px-3 py-2">
            {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">+ Add Holiday</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Total Holidays</p>
          <p className="text-2xl font-bold text-gray-900">{activeHolidays.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">National</p>
          <p className="text-2xl font-bold text-orange-600">{activeHolidays.filter(h => h.holidayType === 'NATIONAL').length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Company</p>
          <p className="text-2xl font-bold text-green-600">{activeHolidays.filter(h => h.holidayType === 'COMPANY').length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Optional / Restricted</p>
          <p className="text-2xl font-bold text-yellow-600">{activeHolidays.filter(h => h.isOptional).length}</p>
        </div>
      </div>

      {/* Monthly View */}
      <div className="space-y-4">
        {months.filter(m => m.holidays.length > 0).map(month => (
          <div key={month.name} className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <div className="bg-gray-50 px-5 py-3 border-b">
              <h3 className="font-semibold text-gray-900">{month.name} {year} <span className="text-sm font-normal text-gray-500">({month.holidays.length} holidays)</span></h3>
            </div>
            <div className="divide-y">
              {month.holidays.map(h => (
                <div key={h._id} className={`px-5 py-3 flex items-center justify-between ${h.status === 'CANCELLED' ? 'opacity-50 bg-red-50' : ''}`}>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary-50 rounded-lg flex flex-col items-center justify-center">
                      <span className="text-lg font-bold text-primary-600">{new Date(h.date).getDate()}</span>
                      <span className="text-[10px] text-primary-400">{new Date(h.date).toLocaleDateString('en', { weekday: 'short' })}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{h.holidayName}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${typeColors[h.holidayType] || 'bg-gray-100'}`}>{h.holidayType}</span>
                        {h.isOptional && <span className="px-2 py-0.5 bg-yellow-50 text-yellow-700 rounded-full text-xs">Optional</span>}
                        {h.status === 'CANCELLED' && <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs">Cancelled</span>}
                      </div>
                      {h.description && <p className="text-xs text-gray-500 mt-0.5">{h.description}</p>}
                    </div>
                  </div>
                  {h.status !== 'CANCELLED' && (
                    <div className="flex gap-2">
                      <button onClick={() => handleCancel(h._id)} className="px-2 py-1 text-yellow-600 border border-yellow-200 rounded text-xs hover:bg-yellow-50">Cancel</button>
                      <button onClick={() => handleDelete(h._id)} className="px-2 py-1 text-red-600 border border-red-200 rounded text-xs hover:bg-red-50">Delete</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
        {holidays.length === 0 && <p className="text-gray-500 text-center py-12">No holidays configured for {year}</p>}
      </div>

      {/* Create Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Add Holiday</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Holiday Name</label>
                <input type="text" required value={form.holidayName} onChange={e => setForm({ ...form, holidayName: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="e.g., Republic Day" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select value={form.holidayType} onChange={e => setForm({ ...form, holidayType: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    <option value="NATIONAL">National</option>
                    <option value="REGIONAL">Regional</option>
                    <option value="RELIGIOUS">Religious</option>
                    <option value="COMPANY">Company</option>
                    <option value="RESTRICTED">Restricted</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Applicable To</label>
                  <select value={form.applicableTo} onChange={e => setForm({ ...form, applicableTo: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    <option value="ALL">All Employees</option>
                    <option value="BRANCH">Specific Branch</option>
                    <option value="DEPARTMENT">Specific Department</option>
                  </select>
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={form.isOptional} onChange={e => setForm({ ...form, isOptional: e.target.checked })} />
                    <span className="text-sm font-medium text-gray-700">Optional Holiday</span>
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Add Holiday</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
