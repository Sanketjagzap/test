import { useState, useEffect } from 'react'
import api from '../../utils/api'

export default function HRPolicyEnforcement() {
  const [tab, setTab] = useState('leave')
  const [loading, setLoading] = useState(false)

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Policy Enforcement</h2>
        <p className="text-gray-500 mt-1">Leave and attendance policy monitoring & enforcement</p>
      </div>

      <div className="flex gap-2 border-b">
        {[{ key: 'leave', label: 'Leave Policy' }, { key: 'attendance', label: 'Attendance Policy' }, { key: 'reports', label: 'Reports' }].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${tab === t.key ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'leave' && <LeavePolicyTab />}
      {tab === 'attendance' && <AttendancePolicyTab />}
      {tab === 'reports' && <ReportsTab />}
    </div>
  )
}

function LeavePolicyTab() {
  const [employees, setEmployees] = useState([])
  const [selectedEmp, setSelectedEmp] = useState('')
  const [balance, setBalance] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/employees').then(res => setEmployees(res.data.employees || res.data || []))
  }, [])

  const checkBalance = async () => {
    if (!selectedEmp) return
    setLoading(true)
    try {
      const res = await api.get(`/leave-policy-enforcement/balance/${selectedEmp}`)
      setBalance(res.data.data || res.data)
    } catch (error) {
      alert(error.response?.data?.message || 'Error fetching balance')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h3 className="font-semibold text-lg mb-4">Check Leave Balance</h3>
        <div className="flex items-end gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
            <select value={selectedEmp} onChange={e => setSelectedEmp(e.target.value)} className="w-full border rounded-lg px-3 py-2">
              <option value="">Select Employee</option>
              {employees.map(e => <option key={e._id} value={e._id}>{e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <button onClick={checkBalance} disabled={loading || !selectedEmp} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">
            {loading ? 'Checking...' : 'Check Balance'}
          </button>
        </div>

        {balance && (
          <div className="mt-6">
            <h4 className="font-medium mb-3">Leave Balances</h4>
            {Array.isArray(balance) ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {balance.map((b, i) => (
                  <div key={i} className="bg-gray-50 rounded-lg p-3">
                    <p className="text-sm text-gray-500">{b.leaveType || b.type}</p>
                    <p className="text-xl font-bold">{b.balance ?? b.remaining ?? 0}</p>
                    <p className="text-xs text-gray-400">of {b.total ?? b.allocated ?? 0} days</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-gray-50 rounded-lg p-4">
                <pre className="text-sm whitespace-pre-wrap">{JSON.stringify(balance, null, 2)}</pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function AttendancePolicyTab() {
  const [employees, setEmployees] = useState([])
  const [absenteeism, setAbsenteeism] = useState(null)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ threshold: 3, startDate: '', endDate: '' })

  useEffect(() => {
    api.get('/employees').then(res => setEmployees(res.data.employees || res.data || []))
  }, [])

  const checkAbsenteeism = async () => {
    setLoading(true)
    try {
      const res = await api.post('/attendance-policy-enforcement/check-absenteeism', form)
      setAbsenteeism(res.data.data || res.data || [])
    } catch (error) {
      alert(error.response?.data?.message || 'Error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h3 className="font-semibold text-lg mb-4">Absenteeism Check</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Threshold (days)</label>
            <input type="number" min="1" value={form.threshold} onChange={e => setForm({ ...form, threshold: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <button onClick={checkAbsenteeism} disabled={loading} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50">
            {loading ? 'Checking...' : 'Check Absenteeism'}
          </button>
        </div>

        {absenteeism && (
          <div className="mt-6">
            {Array.isArray(absenteeism) && absenteeism.length > 0 ? (
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-red-50"><tr><th className="px-4 py-2 text-left">Employee</th><th className="px-4 py-2 text-left">Absent Days</th><th className="px-4 py-2 text-left">Status</th></tr></thead>
                  <tbody className="divide-y">
                    {absenteeism.map((a, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-4 py-2 font-medium">{a.employee?.firstName || a.employeeName} {a.employee?.lastName || ''}</td>
                        <td className="px-4 py-2">{a.absentDays || a.count || '-'}</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-red-100 text-red-800 rounded-full text-xs font-medium">{a.status || 'Flagged'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-green-600 font-medium text-center py-4">No absenteeism issues found within the threshold.</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function ReportsTab() {
  const [dailyReport, setDailyReport] = useState(null)
  const [overtimeReport, setOvertimeReport] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/attendance-policy-enforcement/report/daily').catch(() => ({ data: [] })),
      api.get('/attendance-policy-enforcement/report/overtime').catch(() => ({ data: [] }))
    ]).then(([dRes, oRes]) => {
      setDailyReport(dRes.data.data || dRes.data || [])
      setOvertimeReport(oRes.data.data || oRes.data || [])
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-center py-8 text-gray-500">Loading reports...</div>

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="bg-gray-50 px-5 py-3 border-b">
          <h3 className="font-semibold">Daily Attendance Report</h3>
        </div>
        {Array.isArray(dailyReport) && dailyReport.length > 0 ? (
          <table className="w-full text-sm">
            <thead className="bg-gray-50"><tr><th className="px-5 py-2 text-left">Employee</th><th className="px-5 py-2 text-left">Status</th><th className="px-5 py-2 text-left">Check In</th><th className="px-5 py-2 text-left">Check Out</th></tr></thead>
            <tbody className="divide-y">
              {dailyReport.slice(0, 20).map((d, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-5 py-2 font-medium">{d.employee?.firstName || d.employeeName} {d.employee?.lastName || ''}</td>
                  <td className="px-5 py-2"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${d.status === 'PRESENT' ? 'bg-green-100 text-green-800' : d.status === 'ABSENT' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>{d.status || '-'}</span></td>
                  <td className="px-5 py-2">{d.checkIn || d.checkInTime || '-'}</td>
                  <td className="px-5 py-2">{d.checkOut || d.checkOutTime || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="text-gray-500 text-center py-6">No daily report data</p>}
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="bg-gray-50 px-5 py-3 border-b">
          <h3 className="font-semibold">Overtime Report</h3>
        </div>
        {Array.isArray(overtimeReport) && overtimeReport.length > 0 ? (
          <table className="w-full text-sm">
            <thead className="bg-gray-50"><tr><th className="px-5 py-2 text-left">Employee</th><th className="px-5 py-2 text-right">Overtime Hours</th><th className="px-5 py-2 text-left">Date</th></tr></thead>
            <tbody className="divide-y">
              {overtimeReport.slice(0, 20).map((o, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-5 py-2 font-medium">{o.employee?.firstName || o.employeeName} {o.employee?.lastName || ''}</td>
                  <td className="px-5 py-2 text-right font-medium">{o.overtimeHours || o.hours || '-'}</td>
                  <td className="px-5 py-2">{o.date ? new Date(o.date).toLocaleDateString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="text-gray-500 text-center py-6">No overtime report data</p>}
      </div>
    </div>
  )
}
