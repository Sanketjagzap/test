import { useState, useEffect } from 'react'
import api from '../../utils/api'
import {
  HiOutlineDocumentText, HiOutlineCurrencyRupee,
  HiOutlineDownload, HiOutlineEye, HiOutlineX,
  HiOutlineChevronLeft, HiOutlineChevronRight,
  HiOutlineCheckCircle, HiOutlineClock
} from 'react-icons/hi'

export default function MyPayslips() {
  const [loading, setLoading] = useState(true)
  const [payslips, setPayslips] = useState([])
  const [selectedPayslip, setSelectedPayslip] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [year, setYear] = useState(new Date().getFullYear())

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  useEffect(() => {
    fetchPayslips()
  }, [year])

  const fetchPayslips = async () => {
    try {
      setLoading(true)
      const { data } = await api.get(`/employee-self/payslips?year=${year}`)
      setPayslips(data || [])
    } catch (error) {
      console.error('Failed to fetch payslips')
    } finally {
      setLoading(false)
    }
  }

  const viewPayslip = async (id) => {
    try {
      setDetailLoading(true)
      const { data } = await api.get(`/employee-self/payslips/${id}`)
      setSelectedPayslip(data)
    } catch (error) {
      console.error('Failed to fetch payslip')
    } finally {
      setDetailLoading(false)
    }
  }

  const getStatusBadge = (status) => {
    const styles = {
      'draft': 'bg-gray-100 text-gray-700',
      'processed': 'bg-blue-100 text-blue-700',
      'approved': 'bg-green-100 text-green-700',
      'paid': 'bg-emerald-100 text-emerald-700'
    }
    return styles[status] || 'bg-gray-100 text-gray-700'
  }

  const totalEarnings = payslips.reduce((sum, p) => sum + (p.netSalary || 0), 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Payslips</h1>
          <p className="text-gray-500 mt-1">View your salary slips and payment details</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setYear(y => y - 1)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <HiOutlineChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <span className="font-semibold text-gray-800 min-w-[60px] text-center">{year}</span>
          <button onClick={() => setYear(y => y + 1)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <HiOutlineChevronRight className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Summary Card */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-500 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="text-primary-100 text-sm">Total Earnings ({year})</p>
            <p className="text-3xl font-bold mt-1">₹{totalEarnings.toLocaleString('en-IN')}</p>
          </div>
          <div className="text-right">
            <p className="text-primary-100 text-sm">Payslips Generated</p>
            <p className="text-3xl font-bold mt-1">{payslips.length}</p>
          </div>
        </div>
      </div>

      {/* Payslips Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : payslips.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-gray-100">
          <HiOutlineDocumentText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold text-gray-600">No payslips found</h3>
          <p className="text-gray-500 mt-2">No payslips generated for {year}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {payslips.map((payslip) => (
            <div key={payslip._id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
                    <HiOutlineCurrencyRupee className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{months[payslip.month - 1]}</p>
                    <p className="text-xs text-gray-500">{payslip.year}</p>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getStatusBadge(payslip.status)}`}>
                  {payslip.status}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Gross Earnings</span>
                  <span className="font-medium text-gray-700">₹{(payslip.grossEarnings || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Deductions</span>
                  <span className="font-medium text-red-600">-₹{(payslip.totalDeductions || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="border-t border-gray-100 pt-2 flex justify-between">
                  <span className="font-semibold text-gray-800">Net Salary</span>
                  <span className="font-bold text-lg text-green-600">₹{(payslip.netSalary || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => viewPayslip(payslip._id)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-primary-50 text-primary-600 rounded-lg hover:bg-primary-100 transition-colors text-sm font-medium"
                >
                  <HiOutlineEye className="w-4 h-4" />
                  View Details
                </button>
              </div>

              {payslip.paidAt && (
                <div className="flex items-center gap-1 mt-3 text-xs text-green-600">
                  <HiOutlineCheckCircle className="w-3 h-3" />
                  Paid on {new Date(payslip.paidAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Payslip Detail Modal */}
      {selectedPayslip && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
              <h2 className="text-xl font-bold text-gray-800">
                Payslip - {months[selectedPayslip.month - 1]} {selectedPayslip.year}
              </h2>
              <button onClick={() => setSelectedPayslip(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <HiOutlineX className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              </div>
            ) : (
              <div className="p-6 space-y-6">
                {/* Employee Info */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Employee Name</p>
                      <p className="font-medium">{selectedPayslip.employee?.firstName} {selectedPayslip.employee?.lastName}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Employee Code</p>
                      <p className="font-medium">{selectedPayslip.employee?.employeeCode}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Department</p>
                      <p className="font-medium">{selectedPayslip.employee?.department?.name}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Designation</p>
                      <p className="font-medium">{selectedPayslip.employee?.designation}</p>
                    </div>
                  </div>
                </div>

                {/* Attendance Summary */}
                <div>
                  <h3 className="font-semibold text-gray-800 mb-3">Attendance Summary</h3>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                    <div className="bg-green-50 rounded-lg p-2 text-center">
                      <p className="text-lg font-bold text-green-700">{selectedPayslip.presentDays || 0}</p>
                      <p className="text-xs text-green-600">Working</p>
                    </div>
                    <div className="bg-blue-50 rounded-lg p-2 text-center">
                      <p className="text-lg font-bold text-blue-700">{selectedPayslip.workingDays || 0}</p>
                      <p className="text-xs text-blue-600">Total Days</p>
                    </div>
                    <div className="bg-red-50 rounded-lg p-2 text-center">
                      <p className="text-lg font-bold text-red-700">{selectedPayslip.absentDays || 0}</p>
                      <p className="text-xs text-red-600">Absent</p>
                    </div>
                    <div className="bg-yellow-50 rounded-lg p-2 text-center">
                      <p className="text-lg font-bold text-yellow-700">{selectedPayslip.leavesTaken || 0}</p>
                      <p className="text-xs text-yellow-600">Leaves</p>
                    </div>
                    <div className="bg-orange-50 rounded-lg p-2 text-center">
                      <p className="text-lg font-bold text-orange-700">{selectedPayslip.lopDays || 0}</p>
                      <p className="text-xs text-orange-600">LOP Days</p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-2 text-center">
                      <p className="text-lg font-bold text-purple-700">{selectedPayslip.overtimeHours || 0}</p>
                      <p className="text-xs text-purple-600">OT Hours</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Earnings */}
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3">Earnings</h3>
                    <div className="space-y-2">
                      <PayslipRow label="Basic Salary" value={selectedPayslip.basicSalary} />
                      <PayslipRow label="HRA" value={selectedPayslip.hra} />
                      <PayslipRow label="Conveyance Allowance" value={selectedPayslip.conveyanceAllowance} />
                      <PayslipRow label="Medical Allowance" value={selectedPayslip.medicalAllowance} />
                      <PayslipRow label="Special Allowance" value={selectedPayslip.specialAllowance} />
                      {selectedPayslip.overtimePay > 0 && <PayslipRow label="Overtime Pay" value={selectedPayslip.overtimePay} />}
                      {selectedPayslip.bonus > 0 && <PayslipRow label="Bonus" value={selectedPayslip.bonus} />}
                      <div className="border-t border-gray-200 pt-2 flex justify-between font-semibold">
                        <span>Gross Earnings</span>
                        <span className="text-green-600">₹{(selectedPayslip.grossEarnings || 0).toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>

                  {/* Deductions */}
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3">Deductions</h3>
                    <div className="space-y-2">
                      <PayslipRow label="Provident Fund (PF)" value={selectedPayslip.pf} isDeduction />
                      {selectedPayslip.esi > 0 && <PayslipRow label="ESI" value={selectedPayslip.esi} isDeduction />}
                      <PayslipRow label="Professional Tax" value={selectedPayslip.professionalTax} isDeduction />
                      {selectedPayslip.tds > 0 && <PayslipRow label="TDS" value={selectedPayslip.tds} isDeduction />}
                      {selectedPayslip.lop > 0 && <PayslipRow label="Loss of Pay" value={selectedPayslip.lop} isDeduction />}
                      {selectedPayslip.loanDeduction > 0 && <PayslipRow label="Loan Deduction" value={selectedPayslip.loanDeduction} isDeduction />}
                      <div className="border-t border-gray-200 pt-2 flex justify-between font-semibold">
                        <span>Total Deductions</span>
                        <span className="text-red-600">₹{(selectedPayslip.totalDeductions || 0).toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Net Salary */}
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-green-600 font-medium">Net Salary</p>
                      <p className="text-sm text-green-500 mt-1">
                        {selectedPayslip.paymentMode === 'bank-transfer' ? 'Bank Transfer' : selectedPayslip.paymentMode}
                      </p>
                    </div>
                    <p className="text-3xl font-bold text-green-700">₹{(selectedPayslip.netSalary || 0).toLocaleString('en-IN')}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function PayslipRow({ label, value, isDeduction }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-600">{label}</span>
      <span className={`font-medium ${isDeduction ? 'text-red-600' : 'text-gray-800'}`}>
        {isDeduction ? '-' : ''}₹{(value || 0).toLocaleString('en-IN')}
      </span>
    </div>
  )
}
