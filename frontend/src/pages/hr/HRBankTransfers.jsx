import { useState, useEffect } from 'react'
import api from '../../utils/api'

const statusColors = {
  'GENERATED': 'bg-yellow-100 text-yellow-800',
  'SUBMITTED': 'bg-blue-100 text-blue-800',
  'PROCESSED': 'bg-green-100 text-green-800',
  'FAILED': 'bg-red-100 text-red-800'
}

export default function HRBankTransfers() {
  const [files, setFiles] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showGenerate, setShowGenerate] = useState(false)
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [selected, setSelected] = useState(null)

  const [genForm, setGenForm] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    payrollId: '',
    bankFormat: 'NEFT'
  })

  useEffect(() => { fetchData() }, [month, year])

  const fetchData = async () => {
    try {
      const [fRes, sRes] = await Promise.all([
        api.get('/bank-transfer-files'),
        api.get(`/bank-transfer-files/summary/${month}/${year}`).catch(() => ({ data: {} }))
      ])
      setFiles(fRes.data.data || fRes.data || [])
      setSummary(sRes.data.data || sRes.data.summary || sRes.data || null)
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async (e) => {
    e.preventDefault()
    try {
      await api.post('/bank-transfer-files/generate', genForm)
      setShowGenerate(false)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error generating file')
    }
  }

  const handleSubmit = async (id) => {
    try {
      await api.put(`/bank-transfer-files/${id}/submit`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error')
    }
  }

  const handleProcess = async (id) => {
    try {
      await api.put(`/bank-transfer-files/${id}/process`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error')
    }
  }

  const handleDownload = async (id) => {
    try {
      const res = await api.get(`/bank-transfer-files/${id}/download`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `bank-transfer-${id}.txt`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      alert(error.response?.data?.message || 'Error downloading')
    }
  }

  const viewDetail = async (id) => {
    try {
      const res = await api.get(`/bank-transfer-files/${id}`)
      setSelected(res.data.data || res.data)
    } catch (error) {
      alert('Error loading details')
    }
  }

  const fmt = (v) => v ? `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹0.00'

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Bank Transfers</h2>
          <p className="text-gray-500 mt-1">Generate and manage salary payout files</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={month} onChange={e => setMonth(Number(e.target.value))} className="border rounded-lg px-3 py-2">
            {Array.from({ length: 12 }, (_, i) => <option key={i+1} value={i+1}>{new Date(2024, i).toLocaleString('default', { month: 'short' })}</option>)}
          </select>
          <select value={year} onChange={e => setYear(Number(e.target.value))} className="border rounded-lg px-3 py-2">
            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button onClick={() => setShowGenerate(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">Generate File</button>
        </div>
      </div>

      {/* Summary */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl shadow-sm border p-4">
            <p className="text-sm text-gray-500">Total Files</p>
            <p className="text-2xl font-bold">{summary.totalFiles || files.length}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-4">
            <p className="text-sm text-gray-500">Total Amount</p>
            <p className="text-2xl font-bold text-green-600">{fmt(summary.totalAmount)}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-4">
            <p className="text-sm text-gray-500">Processed</p>
            <p className="text-2xl font-bold text-blue-600">{summary.processedCount || 0}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-4">
            <p className="text-sm text-gray-500">Pending</p>
            <p className="text-2xl font-bold text-yellow-600">{summary.pendingCount || 0}</p>
          </div>
        </div>
      )}

      {/* Files List */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-5 py-3">File ID</th>
              <th className="px-5 py-3">Month/Year</th>
              <th className="px-5 py-3">Format</th>
              <th className="px-5 py-3">Employees</th>
              <th className="px-5 py-3 text-right">Total Amount</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {files.map(f => (
              <tr key={f._id} className="hover:bg-gray-50">
                <td className="px-5 py-3">
                  <button onClick={() => viewDetail(f._id)} className="text-primary-600 hover:underline font-mono text-sm">{f._id?.slice(-8)}</button>
                </td>
                <td className="px-5 py-3 text-sm">{f.month}/{f.year}</td>
                <td className="px-5 py-3 text-sm font-medium">{f.bankFormat || f.format || 'NEFT'}</td>
                <td className="px-5 py-3 text-sm">{f.employeeCount || f.transfers?.length || '-'}</td>
                <td className="px-5 py-3 text-sm text-right font-medium">{fmt(f.totalAmount)}</td>
                <td className="px-5 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[f.status] || 'bg-gray-100'}`}>{f.status}</span></td>
                <td className="px-5 py-3">
                  <div className="flex gap-1">
                    {f.status === 'GENERATED' && <button onClick={() => handleSubmit(f._id)} className="px-2 py-1 text-blue-600 border border-blue-200 rounded text-xs hover:bg-blue-50">Submit</button>}
                    {f.status === 'SUBMITTED' && <button onClick={() => handleProcess(f._id)} className="px-2 py-1 text-green-600 border border-green-200 rounded text-xs hover:bg-green-50">Process</button>}
                    <button onClick={() => handleDownload(f._id)} className="px-2 py-1 text-gray-600 border border-gray-200 rounded text-xs hover:bg-gray-50">Download</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {files.length === 0 && <p className="text-gray-500 text-center py-8">No bank transfer files</p>}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Transfer File Details</h3>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div><p className="text-gray-500">Status</p><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[selected.status]}`}>{selected.status}</span></div>
                <div><p className="text-gray-500">Total Amount</p><p className="font-bold">{fmt(selected.totalAmount)}</p></div>
                <div><p className="text-gray-500">Format</p><p className="font-medium">{selected.bankFormat || selected.format}</p></div>
              </div>
              {selected.transfers?.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Transfers ({selected.transfers.length})</h4>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50"><tr><th className="px-3 py-2 text-left">Employee</th><th className="px-3 py-2 text-left">Account</th><th className="px-3 py-2 text-right">Amount</th></tr></thead>
                      <tbody className="divide-y">
                        {selected.transfers.map((t, i) => (
                          <tr key={i}>
                            <td className="px-3 py-2">{t.employee?.firstName || t.employeeName} {t.employee?.lastName || ''}</td>
                            <td className="px-3 py-2 font-mono">{t.accountNumber || t.bankAccountNumber || '-'}</td>
                            <td className="px-3 py-2 text-right font-medium">{fmt(t.amount || t.netSalary)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Generate Modal */}
      {showGenerate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Generate Payout File</h3>
              <button onClick={() => setShowGenerate(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleGenerate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
                  <select value={genForm.month} onChange={e => setGenForm({ ...genForm, month: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2">
                    {Array.from({ length: 12 }, (_, i) => <option key={i+1} value={i+1}>{new Date(2024, i).toLocaleString('default', { month: 'short' })}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
                  <select value={genForm.year} onChange={e => setGenForm({ ...genForm, year: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2">
                    {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bank Format</label>
                <select value={genForm.bankFormat} onChange={e => setGenForm({ ...genForm, bankFormat: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                  <option value="NEFT">NEFT</option>
                  <option value="RTGS">RTGS</option>
                  <option value="IMPS">IMPS</option>
                  <option value="UPI">UPI</option>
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
