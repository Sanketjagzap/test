import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import Modal from '../../components/Modal'
import { 
  HiOutlineCurrencyRupee, HiOutlineDownload, HiOutlinePlay,
  HiOutlineUserCircle, HiOutlineCheckCircle, HiOutlineEye,
  HiOutlineDocumentText
} from 'react-icons/hi'

export default function Payroll() {
  const [payrolls, setPayrolls] = useState([])
  const [summary, setSummary] = useState({})
  const [loading, setLoading] = useState(true)
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [showPayslipModal, setShowPayslipModal] = useState(false)
  const [selectedPayroll, setSelectedPayroll] = useState(null)

  useEffect(() => {
    fetchPayroll()
    fetchSummary()
  }, [month, year])

  const fetchPayroll = async () => {
    try {
      const { data } = await api.get(`/payroll?month=${month}&year=${year}`)
      setPayrolls(data)
    } catch (error) {
      setPayrolls([])
    }
    setLoading(false)
  }

  const fetchSummary = async () => {
    try {
      const { data } = await api.get(`/payroll/summary?month=${month}&year=${year}`)
      setSummary(data)
    } catch (error) {
      setSummary({})
    }
  }

  const handleGeneratePayroll = async () => {
    try {
      await api.post('/payroll/generate', { month, year })
      toast.success('Payroll generated successfully')
      fetchPayroll()
      fetchSummary()
    } catch (error) {
      // Error handled by interceptor
    }
  }

  const handleProcess = async (id) => {
    try {
      await api.put(`/payroll/${id}/process`)
      toast.success('Payroll processed')
      fetchPayroll()
      fetchSummary()
    } catch (error) {
      // Error handled by interceptor
    }
  }

  const handleBulkProcess = async (action) => {
    try {
      await api.put('/payroll/bulk-process', { month, year, action })
      toast.success(`Payroll ${action === 'pay' ? 'marked as paid' : 'processed'}`)
      fetchPayroll()
      fetchSummary()
    } catch (error) {
      // Error handled by interceptor
    }
  }

  const viewPayslip = (payroll) => {
    setSelectedPayroll(payroll)
    setShowPayslipModal(true)
  }

  const getStatusBadge = (status) => {
    const badges = { 'draft': 'badge-gray', 'processed': 'badge-warning', 'approved': 'badge-info', 'paid': 'badge-success' }
    return badges[status] || 'badge-gray'
  }

  const formatCurrency = (amount) => `₹${amount?.toLocaleString('en-IN') || 0}`

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Payroll</h1>
          <p className="text-gray-500">Process and manage employee salaries</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={month} onChange={(e) => setMonth(parseInt(e.target.value))} className="input w-auto">
            {months.map((m, i) => (
              <option key={i} value={i + 1}>{m}</option>
            ))}
          </select>
          <select value={year} onChange={(e) => setYear(parseInt(e.target.value))} className="input w-auto">
            {[2024, 2025, 2026].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button onClick={handleGeneratePayroll} className="btn btn-primary">
            <HiOutlinePlay className="w-5 h-5" />
            Generate Payroll
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card">
          <p className="text-sm text-gray-500">Gross Salary</p>
          <p className="text-2xl font-bold text-gray-800">{formatCurrency(summary.totalGross)}</p>
          <p className="text-xs text-gray-400 mt-1">{summary.totalEmployees} employees</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Total Deductions</p>
          <p className="text-2xl font-bold text-red-600">{formatCurrency(summary.totalDeductions)}</p>
          <p className="text-xs text-gray-400 mt-1">PF + ESI + TDS + PT</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Net Payable</p>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(summary.totalNet)}</p>
          <p className="text-xs text-gray-400 mt-1">After deductions</p>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Status</p>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-xs"><span className="font-bold text-gray-600">{summary.draft}</span> Draft</span>
                <span className="text-xs"><span className="font-bold text-yellow-600">{summary.processed}</span> Processed</span>
                <span className="text-xs"><span className="font-bold text-green-600">{summary.paid}</span> Paid</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Statutory breakdown */}
      <div className="card">
        <h3 className="font-semibold text-gray-800 mb-4">Statutory Contributions - {months[month - 1]} {year}</h3>
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-blue-50 p-4 rounded-xl">
            <p className="text-sm text-blue-600">Provident Fund</p>
            <p className="text-xl font-bold text-blue-700">{formatCurrency(summary.totalPF)}</p>
          </div>
          <div className="bg-green-50 p-4 rounded-xl">
            <p className="text-sm text-green-600">ESI</p>
            <p className="text-xl font-bold text-green-700">{formatCurrency(summary.totalESI)}</p>
          </div>
          <div className="bg-purple-50 p-4 rounded-xl">
            <p className="text-sm text-purple-600">Professional Tax</p>
            <p className="text-xl font-bold text-purple-700">{formatCurrency(summary.totalPT)}</p>
          </div>
          <div className="bg-orange-50 p-4 rounded-xl">
            <p className="text-sm text-orange-600">TDS</p>
            <p className="text-xl font-bold text-orange-700">{formatCurrency(summary.totalTDS)}</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button onClick={() => handleBulkProcess('process')} className="btn btn-secondary">
          <HiOutlineCheckCircle className="w-5 h-5" />
          Process All
        </button>
        <button onClick={() => handleBulkProcess('pay')} className="btn btn-success">
          <HiOutlineCurrencyRupee className="w-5 h-5" />
          Mark All Paid
        </button>
        <button className="btn btn-secondary">
          <HiOutlineDownload className="w-5 h-5" />
          Export Bank File
        </button>
      </div>

      {/* Payroll table */}
      <div className="card p-0">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Gross</th>
                  <th>Deductions</th>
                  <th>Net Salary</th>
                  <th>Days (P/W)</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payrolls.map((payroll) => (
                  <tr key={payroll._id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                          <HiOutlineUserCircle className="w-6 h-6 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{payroll.employee.firstName} {payroll.employee.lastName}</p>
                          <p className="text-xs text-gray-500">{payroll.employee.employeeCode} • {payroll.employee.designation}</p>
                        </div>
                      </div>
                    </td>
                    <td><span className="font-medium">{formatCurrency(payroll.grossEarnings)}</span></td>
                    <td><span className="text-red-600">{formatCurrency(payroll.totalDeductions)}</span></td>
                    <td><span className="font-bold text-green-600">{formatCurrency(payroll.netSalary)}</span></td>
                    <td>{payroll.presentDays}/{payroll.workingDays}</td>
                    <td><span className={`badge ${getStatusBadge(payroll.status)}`}>{payroll.status}</span></td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button onClick={() => viewPayslip(payroll)} className="p-2 hover:bg-gray-100 rounded-lg" title="View Payslip">
                          <HiOutlineEye className="w-4 h-4 text-gray-600" />
                        </button>
                        <button className="p-2 hover:bg-gray-100 rounded-lg" title="Download">
                          <HiOutlineDownload className="w-4 h-4 text-blue-600" />
                        </button>
                        {payroll.status === 'draft' && (
                          <button onClick={() => handleProcess(payroll._id)} className="btn btn-primary py-1 px-3 text-sm">
                            Process
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payslip Modal */}
      <Modal isOpen={showPayslipModal} onClose={() => setShowPayslipModal(false)} title="Payslip" size="lg">
        {selectedPayroll && (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-primary-100 rounded-xl flex items-center justify-center">
                  <span className="text-2xl font-bold text-primary-600">V</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-800">Vanavya Technologies</h3>
                  <p className="text-sm text-gray-500">Payslip for {months[month - 1]} {year}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium text-gray-800">{selectedPayroll.employee.firstName} {selectedPayroll.employee.lastName}</p>
                <p className="text-sm text-gray-500">{selectedPayroll.employee.employeeCode}</p>
                <p className="text-sm text-gray-500">{selectedPayroll.employee.designation}</p>
              </div>
            </div>

            {/* Earnings & Deductions */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-gray-800 mb-3 pb-2 border-b">Earnings</h4>
                <div className="space-y-2">
                  <div className="flex justify-between"><span className="text-gray-600">Basic Salary</span><span>{formatCurrency(selectedPayroll.basicSalary)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">HRA</span><span>{formatCurrency(selectedPayroll.hra)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Conveyance</span><span>{formatCurrency(selectedPayroll.conveyanceAllowance)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Medical</span><span>{formatCurrency(selectedPayroll.medicalAllowance)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Special Allowance</span><span>{formatCurrency(selectedPayroll.specialAllowance)}</span></div>
                </div>
                <div className="flex justify-between font-bold mt-3 pt-2 border-t text-green-600">
                  <span>Gross Earnings</span><span>{formatCurrency(selectedPayroll.grossEarnings)}</span>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800 mb-3 pb-2 border-b">Deductions</h4>
                <div className="space-y-2">
                  <div className="flex justify-between"><span className="text-gray-600">Provident Fund</span><span>{formatCurrency(selectedPayroll.pf)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">ESI</span><span>{formatCurrency(selectedPayroll.esi)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Professional Tax</span><span>{formatCurrency(selectedPayroll.professionalTax)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">TDS</span><span>{formatCurrency(selectedPayroll.tds)}</span></div>
                </div>
                <div className="flex justify-between font-bold mt-3 pt-2 border-t text-red-600">
                  <span>Total Deductions</span><span>{formatCurrency(selectedPayroll.totalDeductions)}</span>
                </div>
              </div>
            </div>

            {/* Net Pay */}
            <div className="bg-primary-50 p-4 rounded-xl">
              <div className="flex justify-between items-center">
                <span className="text-lg font-semibold text-primary-800">Net Salary</span>
                <span className="text-2xl font-bold text-primary-600">{formatCurrency(selectedPayroll.netSalary)}</span>
              </div>
            </div>

            {/* Bank Details */}
            <div className="text-sm text-gray-500">
              <p>Payment to: {selectedPayroll.employee.bankDetails?.bankName} - A/C {selectedPayroll.employee.bankDetails?.accountNumber}</p>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <button className="btn btn-secondary">
                <HiOutlineDownload className="w-5 h-5" />
                Download PDF
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
