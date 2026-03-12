import { useState, useEffect } from 'react'
import api from '../../utils/api'

export default function HRCompliance() {
  const [records, setRecords] = useState([])
  const [summary, setSummary] = useState(null)
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('overview')
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [showCalc, setShowCalc] = useState(false)
  const [calcForm, setCalcForm] = useState({ employee: '', month: new Date().getMonth() + 1, year: new Date().getFullYear() })

  useEffect(() => { fetchData() }, [month, year])

  const fetchData = async () => {
    try {
      const [cRes, sRes, eRes] = await Promise.all([
        api.get('/advanced-compliance'),
        api.get(`/advanced-compliance/summary/${month}/${year}`).catch(() => ({ data: {} })),
        api.get('/employees')
      ])
      setRecords(cRes.data.data || cRes.data || [])
      setSummary(sRes.data.summary || sRes.data || null)
      setEmployees(eRes.data.employees || eRes.data || [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCalculate = async (e) => {
    e.preventDefault()
    try {
      await api.post('/advanced-compliance/calculate', calcForm)
      setShowCalc(false)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error calculating compliance')
    }
  }

  const fmt = (v) => v ? `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹0.00'

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Compliance Dashboard</h2>
          <p className="text-gray-500 mt-1">PF, ESI, TDS & Professional Tax compliance</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={month} onChange={e => setMonth(Number(e.target.value))} className="border rounded-lg px-3 py-2">
            {Array.from({ length: 12 }, (_, i) => <option key={i+1} value={i+1}>{new Date(2024, i).toLocaleString('default', { month: 'long' })}</option>)}
          </select>
          <select value={year} onChange={e => setYear(Number(e.target.value))} className="border rounded-lg px-3 py-2">
            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button onClick={() => setShowCalc(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">Calculate Compliance</button>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center"><span className="text-blue-600 font-bold text-sm">PF</span></div>
              <div>
                <p className="text-sm text-gray-500">Provident Fund</p>
                <p className="text-xl font-bold text-blue-600">{fmt(summary.totalPFDeduction)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center"><span className="text-green-600 font-bold text-sm">ESI</span></div>
              <div>
                <p className="text-sm text-gray-500">ESI</p>
                <p className="text-xl font-bold text-green-600">{fmt(summary.totalESIDeduction)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center"><span className="text-purple-600 font-bold text-sm">PT</span></div>
              <div>
                <p className="text-sm text-gray-500">Professional Tax</p>
                <p className="text-xl font-bold text-purple-600">{fmt(summary.totalPTDeduction)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center"><span className="text-red-600 font-bold text-sm">TDS</span></div>
              <div>
                <p className="text-sm text-gray-500">TDS</p>
                <p className="text-xl font-bold text-red-600">{fmt(summary.totalTDSDeduction)}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b">
        {['overview', 'records', 'audit'].map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${tab === t ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="font-semibold text-lg mb-4">Monthly Summary - {new Date(year, month - 1).toLocaleString('default', { month: 'long' })} {year}</h3>
          {summary ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="space-y-3">
                <h4 className="font-medium text-blue-700 border-b pb-1">Provident Fund</h4>
                <p className="text-sm">Employee: <span className="font-semibold">{fmt(summary.totalPFDeduction)}</span></p>
                <p className="text-sm">Employer: <span className="font-semibold">{fmt(summary.totalEmployerPF || 0)}</span></p>
              </div>
              <div className="space-y-3">
                <h4 className="font-medium text-green-700 border-b pb-1">ESI</h4>
                <p className="text-sm">Employee: <span className="font-semibold">{fmt(summary.totalESIDeduction)}</span></p>
                <p className="text-sm">Employer: <span className="font-semibold">{fmt(summary.totalEmployerESI || 0)}</span></p>
              </div>
              <div className="space-y-3">
                <h4 className="font-medium text-purple-700 border-b pb-1">Professional Tax</h4>
                <p className="text-sm">Total: <span className="font-semibold">{fmt(summary.totalPTDeduction)}</span></p>
              </div>
              <div className="space-y-3">
                <h4 className="font-medium text-red-700 border-b pb-1">TDS</h4>
                <p className="text-sm">Total: <span className="font-semibold">{fmt(summary.totalTDSDeduction)}</span></p>
              </div>
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No data available. Calculate compliance to get started.</p>
          )}
        </div>
      )}

      {tab === 'records' && (
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Month/Year</th>
                <th className="px-5 py-3 text-right">PF</th>
                <th className="px-5 py-3 text-right">ESI</th>
                <th className="px-5 py-3 text-right">PT</th>
                <th className="px-5 py-3 text-right">TDS</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {records.map(r => (
                <tr key={r._id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium">{r.employee?.firstName} {r.employee?.lastName}</td>
                  <td className="px-5 py-3 text-sm">{r.month}/{r.year}</td>
                  <td className="px-5 py-3 text-right text-sm">{fmt(r.pfCalculation?.employeeContribution)}</td>
                  <td className="px-5 py-3 text-right text-sm">{fmt(r.esiCalculation?.employeeContribution)}</td>
                  <td className="px-5 py-3 text-right text-sm">{fmt(r.ptCalculation?.amount)}</td>
                  <td className="px-5 py-3 text-right text-sm">{fmt(r.tdsCalculation?.monthlyTDS)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {records.length === 0 && <p className="text-gray-500 text-center py-8">No compliance records</p>}
        </div>
      )}

      {tab === 'audit' && (
        <AuditTab />
      )}

      {/* Calculate Modal */}
      {showCalc && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Calculate Compliance</h3>
              <button onClick={() => setShowCalc(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleCalculate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                <select required value={calcForm.employee} onChange={e => setCalcForm({ ...calcForm, employee: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                  <option value="">Select Employee</option>
                  {employees.map(e => <option key={e._id} value={e._id}>{e.firstName} {e.lastName}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
                  <select value={calcForm.month} onChange={e => setCalcForm({ ...calcForm, month: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2">
                    {Array.from({ length: 12 }, (_, i) => <option key={i+1} value={i+1}>{new Date(2024, i).toLocaleString('default', { month: 'short' })}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
                  <select value={calcForm.year} onChange={e => setCalcForm({ ...calcForm, year: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2">
                    {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowCalc(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Calculate</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function AuditTab() {
  const [audit, setAudit] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/compliance/audit').then(res => setAudit(res.data.data || res.data || [])).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-center py-8 text-gray-500">Loading audit data...</div>
  if (!audit.length) return <div className="text-center py-8 text-gray-500">No audit records found</div>

  return (
    <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
      <table className="w-full">
        <thead className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
          <tr>
            <th className="px-5 py-3">Date</th>
            <th className="px-5 py-3">Type</th>
            <th className="px-5 py-3">Details</th>
            <th className="px-5 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {audit.map((a, i) => (
            <tr key={i} className="hover:bg-gray-50">
              <td className="px-5 py-3 text-sm">{new Date(a.createdAt || a.date).toLocaleDateString()}</td>
              <td className="px-5 py-3 text-sm font-medium">{a.type || a.complianceType || '-'}</td>
              <td className="px-5 py-3 text-sm">{a.details || a.description || '-'}</td>
              <td className="px-5 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${a.status === 'COMPLIANT' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{a.status || 'N/A'}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
