import { useState, useEffect } from 'react'
import api from '../../utils/api'

const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function HRShifts() {
  const [shifts, setShifts] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [selectedShift, setSelectedShift] = useState(null)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [assignEmployee, setAssignEmployee] = useState('')

  const [form, setForm] = useState({
    shiftName: '', shiftCode: '', shiftType: 'GENERAL', checkInTime: '09:00',
    checkOutTime: '18:00', workingHours: 9, lateGracePeriodMinutes: 15,
    applicableDays: [1, 2, 3, 4, 5]
  })

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [sRes, eRes] = await Promise.all([
        api.get('/shifts'),
        api.get('/employees')
      ])
      setShifts(sRes.data.data || [])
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
      await api.post('/shifts', {
        ...form,
        workingHours: Number(form.workingHours),
        lateGracePeriodMinutes: Number(form.lateGracePeriodMinutes)
      })
      setShowForm(false)
      setForm({ shiftName: '', shiftCode: '', shiftType: 'GENERAL', checkInTime: '09:00', checkOutTime: '18:00', workingHours: 9, lateGracePeriodMinutes: 15, applicableDays: [1, 2, 3, 4, 5] })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating shift')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this shift template?')) return
    try {
      await api.delete(`/shifts/${id}`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error deleting')
    }
  }

  const handleAssign = async () => {
    if (!selectedShift || !assignEmployee) return
    try {
      await api.post('/shifts/assign/employee', { shiftId: selectedShift._id, employeeId: assignEmployee })
      setShowAssignModal(false)
      setAssignEmployee('')
      viewDetail(selectedShift._id)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error assigning')
    }
  }

  const viewDetail = async (id) => {
    try {
      const { data } = await api.get(`/shifts/${id}`)
      setSelectedShift(data.data || data)
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const toggleDay = (day) => {
    const days = form.applicableDays.includes(day) ? form.applicableDays.filter(d => d !== day) : [...form.applicableDays, day]
    setForm({ ...form, applicableDays: days })
  }

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Shift Management</h2>
          <p className="text-gray-500 mt-1">Create shift templates and assign employees to shifts</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">+ New Shift</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Total Templates</p>
          <p className="text-2xl font-bold text-gray-900">{shifts.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Shift Types</p>
          <p className="text-2xl font-bold text-blue-600">{new Set(shifts.map(s => s.shiftType)).size}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Total Employees</p>
          <p className="text-2xl font-bold text-green-600">{employees.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {shifts.map(shift => (
          <div key={shift._id} className="bg-white rounded-xl shadow-sm border p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-lg font-semibold">{shift.shiftName}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">{shift.shiftCode}</span>
                  <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded">{shift.shiftType}</span>
                </div>
              </div>
            </div>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex justify-between">
                <span>🕐 Check In:</span><span className="font-medium">{shift.checkInTime}</span>
              </div>
              <div className="flex justify-between">
                <span>🕐 Check Out:</span><span className="font-medium">{shift.checkOutTime}</span>
              </div>
              <div className="flex justify-between">
                <span>⏱ Working Hours:</span><span className="font-medium">{shift.workingHours}h</span>
              </div>
              <div className="flex justify-between">
                <span>⏰ Grace Period:</span><span className="font-medium">{shift.lateGracePeriodMinutes}min</span>
              </div>
              <div>
                <span className="text-gray-500">Days: </span>
                <span className="font-medium">{(shift.applicableDays || []).map(d => dayLabels[d - 1] || d).join(', ')}</span>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => viewDetail(shift._id)} className="flex-1 px-3 py-1.5 text-primary-600 border border-primary-200 rounded-lg text-sm hover:bg-primary-50">Details</button>
              <button onClick={() => handleDelete(shift._id)} className="px-3 py-1.5 text-red-600 border border-red-200 rounded-lg text-sm hover:bg-red-50">Delete</button>
            </div>
          </div>
        ))}
        {shifts.length === 0 && <p className="text-gray-500 text-center py-12 col-span-3">No shift templates. Create one to get started.</p>}
      </div>

      {/* Detail Modal */}
      {selectedShift && !showAssignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">{selectedShift.shiftName || selectedShift.shift?.shiftName}</h3>
                <p className="text-gray-500">{selectedShift.shiftCode || selectedShift.shift?.shiftCode}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowAssignModal(true)} className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-sm">Assign Employee</button>
                <button onClick={() => setSelectedShift(null)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-500">Assigned Employees: {selectedShift.employeeCount || selectedShift.assignedEmployees?.length || 0}</p>
              <div className="space-y-2">
                {(selectedShift.assignedEmployees || []).map(emp => (
                  <div key={emp._id} className="bg-gray-50 rounded-lg p-3 flex items-center justify-between">
                    <div>
                      <span className="font-medium">{emp.firstName} {emp.lastName}</span>
                      <span className="text-sm text-gray-500 ml-2">{emp.designation}</span>
                    </div>
                  </div>
                ))}
                {!selectedShift.assignedEmployees?.length && <p className="text-gray-400 text-center py-4">No employees assigned to this shift</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Assign Employee to Shift</h3>
              <button onClick={() => setShowAssignModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <select value={assignEmployee} onChange={e => setAssignEmployee(e.target.value)} className="w-full border rounded-lg px-3 py-2">
                <option value="">Select Employee</option>
                {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName} - {emp.designation}</option>)}
              </select>
              <div className="flex justify-end gap-3">
                <button onClick={() => setShowAssignModal(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button onClick={handleAssign} disabled={!assignEmployee} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">Assign</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">New Shift Template</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shift Name</label>
                  <input type="text" required value={form.shiftName} onChange={e => setForm({ ...form, shiftName: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="e.g., Morning Shift" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shift Code</label>
                  <input type="text" required value={form.shiftCode} onChange={e => setForm({ ...form, shiftCode: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="e.g., MS-01" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Shift Type</label>
                <select value={form.shiftType} onChange={e => setForm({ ...form, shiftType: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                  <option value="GENERAL">General</option>
                  <option value="MORNING">Morning</option>
                  <option value="AFTERNOON">Afternoon</option>
                  <option value="NIGHT">Night</option>
                  <option value="ROTATIONAL">Rotational</option>
                  <option value="FLEXIBLE">Flexible</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Check In</label>
                  <input type="time" required value={form.checkInTime} onChange={e => setForm({ ...form, checkInTime: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Check Out</label>
                  <input type="time" required value={form.checkOutTime} onChange={e => setForm({ ...form, checkOutTime: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Working Hrs</label>
                  <input type="number" min="1" max="24" value={form.workingHours} onChange={e => setForm({ ...form, workingHours: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Grace Period (min)</label>
                <input type="number" min="0" value={form.lateGracePeriodMinutes} onChange={e => setForm({ ...form, lateGracePeriodMinutes: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Applicable Days</label>
                <div className="flex gap-2">
                  {dayLabels.map((d, i) => (
                    <button key={d} type="button" onClick={() => toggleDay(i + 1)} className={`w-10 h-10 rounded-lg text-sm font-medium ${form.applicableDays.includes(i + 1) ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{d}</button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Create Shift</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
