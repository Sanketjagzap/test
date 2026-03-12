import { useState, useEffect } from 'react'
import api from '../../utils/api'

export default function HRForm16() {
  const [records, setRecords] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showGenerate, setShowGenerate] = useState(false)
  const [fyFilter, setFyFilter] = useState('')

  const [genForm, setGenForm] = useState({ employee: '', financialYear: '2024-2025' })

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [fRes, eRes] = await Promise.all([
        api.get('/form16'),
        api.get('/employees')
      ])
      setRecords(fRes.data.data || fRes.data || [])
      setEmployees(eRes.data.employees || eRes.data || [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async (e) => {
    e.preventDefault()
    try {
      await api.post('/form16/generate', genForm)
      setShowGenerate(false)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error generating Form 16')
    }
  }

  const handleDownload = async (id) => {
    try {
      const res = await api.get(`/form16/download/${id}`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `form16-${id}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      alert(error.response?.data?.message || 'Error downloading')
    }
  }

  const fmt = (v) => v ? `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 0 })}` : '₹0'

  const filtered = fyFilter ? records.filter(r => r.financialYear === fyFilter) : records
  const fyears = [...new Set(records.map(r => r.financialYear))].sort()

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Form 16 Management</h2>
          <p className="text-gray-500 mt-1">Generate and manage Form 16 certificates</p>
        </div>
        <button onClick={() => setShowGenerate(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">Generate Form 16</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Total Generated</p>
          <p className="text-2xl font-bold">{records.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Financial Years</p>
          <p className="text-2xl font-bold text-blue-600">{fyears.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Pending Download</p>
          <p className="text-2xl font-bold text-yellow-600">{records.filter(r => r.status === 'GENERATED' || r.status === 'PENDING').length}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-500">Filter by FY:</span>
        <select value={fyFilter} onChange={e => setFyFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
          <option value="">All Years</option>
          {fyears.map(fy => <option key={fy} value={fy}>{fy}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-5 py-3">Employee</th>
              <th className="px-5 py-3">Financial Year</th>
              <th className="px-5 py-3 text-right">Gross Salary</th>
              <th className="px-5 py-3 text-right">Total Deductions</th>
              <th className="px-5 py-3 text-right">Tax Payable</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map(r => (
              <tr key={r._id} className="hover:bg-gray-50">
                <td className="px-5 py-3 font-medium">{r.employee?.firstName} {r.employee?.lastName}</td>
                <td className="px-5 py-3 text-sm">{r.financialYear}</td>
                <td className="px-5 py-3 text-sm text-right">{fmt(r.grossSalary || r.totalIncome)}</td>
                <td className="px-5 py-3 text-sm text-right">{fmt(r.totalDeductions)}</td>
                <td className="px-5 py-3 text-sm text-right font-medium">{fmt(r.taxPayable || r.totalTax)}</td>
                <td className="px-5 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${r.status === 'GENERATED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{r.status || 'Generated'}</span></td>
                <td className="px-5 py-3">
                  <button onClick={() => handleDownload(r._id)} className="px-3 py-1 text-primary-600 border border-primary-200 rounded text-xs hover:bg-primary-50 font-medium">Download</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="text-gray-500 text-center py-8">No Form 16 records found</p>}
      </div>

      {/* Generate Modal */}
      {showGenerate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Generate Form 16</h3>
              <button onClick={() => setShowGenerate(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleGenerate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                <select required value={genForm.employee} onChange={e => setGenForm({ ...genForm, employee: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                  <option value="">Select Employee</option>
                  {employees.map(e => <option key={e._id} value={e._id}>{e.firstName} {e.lastName}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Financial Year</label>
                <select value={genForm.financialYear} onChange={e => setGenForm({ ...genForm, financialYear: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                  <option value="2023-2024">2023-2024</option>
                  <option value="2024-2025">2024-2025</option>
                  <option value="2025-2026">2025-2026</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowGenerate(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Generate</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
