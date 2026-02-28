import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import Modal from '../../components/Modal'
import {
  HiOutlineCurrencyRupee, HiOutlinePlay, HiOutlineEye,
  HiOutlineCheckCircle, HiOutlineDocumentText, HiOutlineRefresh
} from 'react-icons/hi'

export default function HRPayroll() {
  const [payrolls, setPayrolls] = useState([])
  const [summary, setSummary] = useState({})
  const [loading, setLoading] = useState(true)
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [generating, setGenerating] = useState(false)
  const [showPayslipModal, setShowPayslipModal] = useState(false)
  const [selectedPayroll, setSelectedPayroll] = useState(null)

  useEffect(() => { fetchPayroll() }, [month, year])

  const fetchPayroll = async () => {
    setLoading(true)
    try {
      const { data } = await api.get(`/hr/payroll?month=${month}&year=${year}`)
      setPayrolls(data.payrolls || [])
      setSummary(data.summary || {})
    } catch (error) {
      setPayrolls([])
    }
    setLoading(false)
  }

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const { data } = await api.post('/hr/payroll/generate', { month, year })
      toast.success(data.message || 'Payroll generated!')
      fetchPayroll()
    } catch (error) {}
    setGenerating(false)
  }

  const handleProcess = async (id) => {
    try {
      await api.put(`/hr/payroll/${id}/process`)
      toast.success('Payroll processed')
      fetchPayroll()
    } catch (error) {}
  }

  const formatCurrency = (amount) => `₹${(amount || 0).toLocaleString('en-IN')}`

  const getStatusBadge = (status) => {
    const badges = {
      'draft': 'bg-gray-100 text-gray-600',
      'generated': 'bg-blue-100 text-blue-700',
      'processed': 'bg-green-100 text-green-700',
      'paid': 'bg-emerald-100 text-emerald-700'
    }
    return badges[status] || 'bg-gray-100 text-gray-600'
  }

  const monthNames = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Payroll Management</h1>
          <p className="text-gray-500 mt-1">Generate and manage employee payroll</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={month} onChange={(e) => setMonth(parseInt(e.target.value))} className="input w-auto">
            {monthNames.slice(1).map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
          </select>
          <select value={year} onChange={(e) => setYear(parseInt(e.target.value))} className="input w-auto">
            {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button onClick={handleGenerate} disabled={generating} className="btn btn-primary flex items-center gap-2">
            <HiOutlinePlay className="w-4 h-4" />
            {generating ? 'Generating...' : 'Generate Payroll'}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="card p-4 border-l-4 border-blue-500">
          <p className="text-sm text-gray-500">Total Employees</p>
          <p className="text-2xl font-bold text-gray-800">{summary.total || 0}</p>
        </div>
        <div className="card p-4 border-l-4 border-emerald-500">
          <p className="text-sm text-gray-500">Total Gross</p>
          <p className="text-2xl font-bold text-emerald-600">{formatCurrency(summary.totalGross)}</p>
        </div>
        <div className="card p-4 border-l-4 border-red-500">
          <p className="text-sm text-gray-500">Total Deductions</p>
          <p className="text-2xl font-bold text-red-600">{formatCurrency(summary.totalDeductions)}</p>
        </div>
        <div className="card p-4 border-l-4 border-violet-500">
          <p className="text-sm text-gray-500">Net Payable</p>
          <p className="text-2xl font-bold text-violet-600">{formatCurrency(summary.totalNet)}</p>
        </div>
      </div>

      {/* Payroll Table */}
      <div className="card overflow-hidden">
        <div className="table-container">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Employee</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Department</th>
                <th className="text-right p-4 text-sm font-semibold text-gray-600">Gross</th>
                <th className="text-right p-4 text-sm font-semibold text-gray-600">Deductions</th>
                <th className="text-right p-4 text-sm font-semibold text-gray-600">Net Salary</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Status</th>
                <th className="text-right p-4 text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {payrolls.length > 0 ? payrolls.map((payroll) => (
                <tr key={payroll._id} className="border-b hover:bg-gray-50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center">
                        <span className="text-primary-700 font-semibold text-xs">{payroll.employee?.firstName?.[0]}{payroll.employee?.lastName?.[0]}</span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-800 text-sm">{payroll.employee?.firstName} {payroll.employee?.lastName}</p>
                        <p className="text-xs text-gray-500">{payroll.employee?.employeeCode}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-sm text-gray-600">{payroll.employee?.department?.name || '-'}</td>
                  <td className="p-4 text-sm font-medium text-gray-800 text-right">{formatCurrency(payroll.grossSalary)}</td>
                  <td className="p-4 text-sm font-medium text-red-600 text-right">{formatCurrency(payroll.totalDeductions)}</td>
                  <td className="p-4 text-sm font-bold text-gray-800 text-right">{formatCurrency(payroll.netSalary)}</td>
                  <td className="p-4">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${getStatusBadge(payroll.status)}`}>
                      {payroll.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => { setSelectedPayroll(payroll); setShowPayslipModal(true) }} className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors" title="View Payslip">
                        <HiOutlineEye className="w-4 h-4" />
                      </button>
                      {(payroll.status === 'generated' || payroll.status === 'draft') && (
                        <button onClick={() => handleProcess(payroll._id)} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors" title="Process">
                          <HiOutlineCheckCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-gray-400">
                    No payroll records for {monthNames[month]} {year}. Click "Generate Payroll" to create.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payslip Modal */}
      <Modal isOpen={showPayslipModal} onClose={() => setShowPayslipModal(false)} title="Payslip Details" size="lg">
        {selectedPayroll && (
          <div className="space-y-6">
            <div className="text-center border-b pb-4">
              <h3 className="text-lg font-bold text-gray-800">Vanavya Technologies</h3>
              <p className="text-sm text-gray-500">Payslip for {monthNames[selectedPayroll.month]} {selectedPayroll.year}</p>
            </div>

            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                <span className="text-primary-700 font-bold">{selectedPayroll.employee?.firstName?.[0]}{selectedPayroll.employee?.lastName?.[0]}</span>
              </div>
              <div>
                <p className="font-semibold text-gray-800">{selectedPayroll.employee?.firstName} {selectedPayroll.employee?.lastName}</p>
                <p className="text-sm text-gray-500">{selectedPayroll.employee?.employeeCode} • {selectedPayroll.employee?.designation}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-gray-700 mb-3 text-green-700">Earnings</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm"><span className="text-gray-600">Basic Salary</span><span className="font-medium">{formatCurrency(selectedPayroll.basicSalary)}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-gray-600">HRA</span><span className="font-medium">{formatCurrency(selectedPayroll.hra)}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-gray-600">Allowances</span><span className="font-medium">{formatCurrency(selectedPayroll.allowances)}</span></div>
                  <div className="flex justify-between text-sm font-bold border-t pt-2"><span>Gross Salary</span><span className="text-green-600">{formatCurrency(selectedPayroll.grossSalary)}</span></div>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-gray-700 mb-3 text-red-700">Deductions</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm"><span className="text-gray-600">PF</span><span className="font-medium">{formatCurrency(selectedPayroll.deductions?.pf)}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-gray-600">ESI</span><span className="font-medium">{formatCurrency(selectedPayroll.deductions?.esi)}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-gray-600">Prof. Tax</span><span className="font-medium">{formatCurrency(selectedPayroll.deductions?.professionalTax)}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-gray-600">TDS</span><span className="font-medium">{formatCurrency(selectedPayroll.deductions?.tds)}</span></div>
                  <div className="flex justify-between text-sm font-bold border-t pt-2"><span>Total Deductions</span><span className="text-red-600">{formatCurrency(selectedPayroll.totalDeductions)}</span></div>
                </div>
              </div>
            </div>

            <div className="bg-primary-50 p-4 rounded-xl text-center">
              <p className="text-sm text-gray-600">Net Salary</p>
              <p className="text-3xl font-bold text-primary-700">{formatCurrency(selectedPayroll.netSalary)}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
