import { useState, useEffect } from 'react'
import api from '../../utils/api'
import { 
  HiOutlineDocumentReport, HiOutlineDownload, HiOutlineFilter,
  HiOutlineUsers, HiOutlineClipboardCheck, HiOutlineCalendar,
  HiOutlineCurrencyRupee, HiOutlineOfficeBuilding, HiOutlineTrendingDown,
  HiOutlineDocumentText, HiOutlineRefresh, HiOutlinePrinter
} from 'react-icons/hi'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

const reportTypes = [
  { id: 'employees', name: 'Employees', fullName: 'Employee Report', icon: HiOutlineUsers, description: 'Employee master data & status', color: 'blue' },
  { id: 'attendance', name: 'Attendance', fullName: 'Attendance Report', icon: HiOutlineClipboardCheck, description: 'Monthly attendance summary', color: 'green' },
  { id: 'leaves', name: 'Leaves', fullName: 'Leave Report', icon: HiOutlineCalendar, description: 'Leave requests & utilization', color: 'orange' },
  { id: 'payroll', name: 'Payroll', fullName: 'Payroll Report', icon: HiOutlineCurrencyRupee, description: 'Salary disbursement details', color: 'purple' },
  { id: 'department', name: 'Department', fullName: 'Department Report', icon: HiOutlineOfficeBuilding, description: 'Department-wise analysis', color: 'pink' },
  { id: 'attrition', name: 'Attrition', fullName: 'Attrition Report', icon: HiOutlineTrendingDown, description: 'Employee turnover analysis', color: 'red' },
  { id: 'statutory', name: 'Statutory', fullName: 'Statutory Report', icon: HiOutlineDocumentText, description: 'PF, ESI, PT, TDS compliance', color: 'indigo' },
]

export default function Reports() {
  const [activeReport, setActiveReport] = useState('employees')
  const [reportData, setReportData] = useState({ summary: {}, data: [] })
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    department: '',
    status: ''
  })

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  useEffect(() => {
    fetchReport()
  }, [activeReport, filters])

  const fetchReport = async () => {
    setLoading(true)
    setReportData({ summary: {}, data: [] })
    try {
      const params = new URLSearchParams({
        month: filters.month,
        year: filters.year,
        ...(filters.department && { department: filters.department }),
        ...(filters.status && { status: filters.status })
      })
      
      const endpoints = {
        employees: '/reports/employees',
        attendance: '/reports/attendance',
        leaves: '/reports/leaves',
        payroll: '/reports/payroll',
        department: '/reports/department-wise',
        attrition: '/reports/attrition',
        statutory: '/reports/statutory'
      }
      
      const { data } = await api.get(`${endpoints[activeReport]}?${params}`)
      setReportData(data)
    } catch (error) {
      setReportData({ summary: {}, data: [] })
    }
    setLoading(false)
  }

  const formatCurrency = (amount) => `₹${(amount || 0).toLocaleString('en-IN')}`

  const exportToCSV = () => {
    if (!reportData.data || reportData.data.length === 0) return
    // Simple CSV export
    const headers = Object.keys(reportData.data[0] || {}).join(',')
    const rows = reportData.data.map(row => Object.values(row).join(',')).join('\n')
    const csv = `${headers}\n${rows}`
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${activeReport}-report-${filters.month}-${filters.year}.csv`
    a.click()
  }

  const renderSummaryCards = () => {
    const summary = reportData.summary || {}
    switch(activeReport) {
      case 'employees':
        return (
          <div className="grid grid-cols-5 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-xl"><p className="text-sm text-blue-600">Total</p><p className="text-2xl font-bold text-blue-700">{summary.total}</p></div>
            <div className="bg-green-50 p-4 rounded-xl"><p className="text-sm text-green-600">Active</p><p className="text-2xl font-bold text-green-700">{summary.active}</p></div>
            <div className="bg-yellow-50 p-4 rounded-xl"><p className="text-sm text-yellow-600">Probation</p><p className="text-2xl font-bold text-yellow-700">{summary.probation}</p></div>
            <div className="bg-orange-50 p-4 rounded-xl"><p className="text-sm text-orange-600">On Notice</p><p className="text-2xl font-bold text-orange-700">{summary.onNotice}</p></div>
            <div className="bg-red-50 p-4 rounded-xl"><p className="text-sm text-red-600">Exited</p><p className="text-2xl font-bold text-red-700">{summary.exited}</p></div>
          </div>
        )
      case 'payroll':
        return (
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-xl"><p className="text-sm text-blue-600">Gross Salary</p><p className="text-xl font-bold text-blue-700">{formatCurrency(summary.totalGross)}</p></div>
            <div className="bg-red-50 p-4 rounded-xl"><p className="text-sm text-red-600">Deductions</p><p className="text-xl font-bold text-red-700">{formatCurrency(summary.totalDeductions)}</p></div>
            <div className="bg-green-50 p-4 rounded-xl"><p className="text-sm text-green-600">Net Payable</p><p className="text-xl font-bold text-green-700">{formatCurrency(summary.totalNet)}</p></div>
            <div className="bg-purple-50 p-4 rounded-xl"><p className="text-sm text-purple-600">Employees</p><p className="text-xl font-bold text-purple-700">{summary.totalEmployees}</p></div>
          </div>
        )
      case 'attendance':
        return (
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-xl"><p className="text-sm text-blue-600">Total Employees</p><p className="text-2xl font-bold text-blue-700">{summary.totalEmployees || 0}</p></div>
            <div className="bg-green-50 p-4 rounded-xl"><p className="text-sm text-green-600">Avg Present</p><p className="text-2xl font-bold text-green-700">{summary.avgPresent || 0}</p></div>
            <div className="bg-red-50 p-4 rounded-xl"><p className="text-sm text-red-600">Avg Absent</p><p className="text-2xl font-bold text-red-700">{summary.avgAbsent || 0}</p></div>
            <div className="bg-yellow-50 p-4 rounded-xl"><p className="text-sm text-yellow-600">Total Late</p><p className="text-2xl font-bold text-yellow-700">{summary.totalLateCount || 0}</p></div>
          </div>
        )
      case 'leaves':
        return (
          <div className="grid grid-cols-5 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-xl"><p className="text-sm text-blue-600">Total</p><p className="text-2xl font-bold text-blue-700">{summary.total || 0}</p></div>
            <div className="bg-yellow-50 p-4 rounded-xl"><p className="text-sm text-yellow-600">Pending</p><p className="text-2xl font-bold text-yellow-700">{summary.pending || 0}</p></div>
            <div className="bg-green-50 p-4 rounded-xl"><p className="text-sm text-green-600">Approved</p><p className="text-2xl font-bold text-green-700">{summary.approved || 0}</p></div>
            <div className="bg-red-50 p-4 rounded-xl"><p className="text-sm text-red-600">Rejected</p><p className="text-2xl font-bold text-red-700">{summary.rejected || 0}</p></div>
            <div className="bg-purple-50 p-4 rounded-xl"><p className="text-sm text-purple-600">Days Used</p><p className="text-2xl font-bold text-purple-700">{summary.totalDays || 0}</p></div>
          </div>
        )
      case 'department':
        return (
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-xl"><p className="text-sm text-blue-600">Departments</p><p className="text-2xl font-bold text-blue-700">{summary.totalDepartments || 0}</p></div>
            <div className="bg-green-50 p-4 rounded-xl"><p className="text-sm text-green-600">Total Employees</p><p className="text-2xl font-bold text-green-700">{summary.totalEmployees || 0}</p></div>
            <div className="bg-purple-50 p-4 rounded-xl"><p className="text-sm text-purple-600">Total Salary Cost</p><p className="text-xl font-bold text-purple-700">{formatCurrency(summary.totalSalaryCost)}</p></div>
          </div>
        )
      case 'attrition':
        return (
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-green-50 p-4 rounded-xl"><p className="text-sm text-green-600">Total Joins</p><p className="text-2xl font-bold text-green-700">{summary.totalJoins || 0}</p></div>
            <div className="bg-red-50 p-4 rounded-xl"><p className="text-sm text-red-600">Total Exits</p><p className="text-2xl font-bold text-red-700">{summary.totalExits || 0}</p></div>
            <div className="bg-orange-50 p-4 rounded-xl"><p className="text-sm text-orange-600">Avg Attrition Rate</p><p className="text-2xl font-bold text-orange-700">{summary.avgAttritionRate || 0}%</p></div>
          </div>
        )
      case 'statutory':
        return (
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-xl">
              <p className="text-sm text-blue-600">Provident Fund</p>
              <p className="text-xl font-bold text-blue-700">{formatCurrency((reportData.pf?.totalEmployeePF || 0) + (reportData.pf?.totalEmployerPF || 0))}</p>
              <p className="text-xs text-blue-500">{reportData.pf?.totalEmployees || 0} employees</p>
            </div>
            <div className="bg-green-50 p-4 rounded-xl">
              <p className="text-sm text-green-600">ESI</p>
              <p className="text-xl font-bold text-green-700">{formatCurrency((reportData.esi?.totalEmployeeESI || 0) + (reportData.esi?.totalEmployerESI || 0))}</p>
              <p className="text-xs text-green-500">{reportData.esi?.totalEmployees || 0} employees</p>
            </div>
            <div className="bg-purple-50 p-4 rounded-xl">
              <p className="text-sm text-purple-600">Professional Tax</p>
              <p className="text-xl font-bold text-purple-700">{formatCurrency(reportData.pt?.totalPT || 0)}</p>
              <p className="text-xs text-purple-500">{reportData.pt?.totalEmployees || 0} employees</p>
            </div>
            <div className="bg-orange-50 p-4 rounded-xl">
              <p className="text-sm text-orange-600">TDS</p>
              <p className="text-xl font-bold text-orange-700">{formatCurrency(reportData.tds?.totalTDS || 0)}</p>
              <p className="text-xs text-orange-500">{reportData.tds?.totalEmployees || 0} employees</p>
            </div>
          </div>
        )
      default:
        return null
    }
  }

  const renderChart = () => {
    switch(activeReport) {
      case 'attendance':
        return reportData.data?.length > 0 ? (
          <div className="card mb-6">
            <h3 className="font-semibold text-gray-800 mb-4">Employee-wise Attendance Overview</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={reportData.data?.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="employeeName" fontSize={11} angle={-20} textAnchor="end" height={60} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="present" fill="#10b981" name="Present" />
                <Bar dataKey="late" fill="#f59e0b" name="Late" />
                <Bar dataKey="absent" fill="#ef4444" name="Absent" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : null
      case 'leaves':
        return reportData.summary?.byType ? (
          <div className="card mb-6">
            <h3 className="font-semibold text-gray-800 mb-4">Leave Distribution by Type</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Casual', value: reportData.summary.byType.casual || 0 },
                    { name: 'Sick', value: reportData.summary.byType.sick || 0 },
                    { name: 'Earned', value: reportData.summary.byType.earned || 0 },
                    { name: 'Unpaid', value: reportData.summary.byType.unpaid || 0 }
                  ].filter(d => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {COLORS.map((color, index) => (
                    <Cell key={`cell-${index}`} fill={color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : null
      case 'department':
        return (reportData.data?.length > 0) ? (
          <div className="card mb-6">
            <h3 className="font-semibold text-gray-800 mb-4">Department-wise Employee Distribution</h3>
            <div className="grid grid-cols-2 gap-6">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={reportData.data}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="department" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="totalEmployees" fill="#3b82f6" name="Employees" />
                </BarChart>
              </ResponsiveContainer>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={reportData.data} dataKey="totalSalaryCost" nameKey="department" cx="50%" cy="50%" outerRadius={80}>
                    {reportData.data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : null
      case 'attrition':
        return (reportData.data?.length > 0) ? (
          <div className="card mb-6">
            <h3 className="font-semibold text-gray-800 mb-4">Monthly Attrition Trend - {reportData.year || filters.year}</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={reportData.data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="joins" stroke="#10b981" name="Joins" strokeWidth={2} />
                <Line type="monotone" dataKey="exits" stroke="#ef4444" name="Exits" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : null
      default:
        return null
    }
  }

  const renderTable = () => {
    // Statutory has a special data structure (no top-level data array)
    if (activeReport === 'statutory') {
      const pfData = reportData.pf?.data || []
      const esiData = reportData.esi?.data || []
      const tdsData = reportData.tds?.data || []
      return (
        <div className="space-y-6">
          {pfData.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-700 mb-3 px-4">PF Contribution Details</h4>
              <div className="table-container"><table><thead><tr>
                <th>Employee Code</th><th>Name</th><th>Basic Salary</th><th>Employee PF</th><th>Employer PF</th><th>Total PF</th>
              </tr></thead><tbody>
                {pfData.map((row, i) => (
                  <tr key={i}><td>{row.employeeCode}</td><td>{row.employeeName}</td><td>{formatCurrency(row.basicSalary)}</td><td>{formatCurrency(row.employeePF)}</td><td>{formatCurrency(row.employerPF)}</td><td className="font-bold">{formatCurrency(row.totalPF)}</td></tr>
                ))}
              </tbody></table></div>
            </div>
          )}
          {esiData.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-700 mb-3 px-4">ESI Contribution Details</h4>
              <div className="table-container"><table><thead><tr>
                <th>Employee Code</th><th>Name</th><th>Gross Salary</th><th>Employee ESI</th><th>Employer ESI</th><th>Total ESI</th>
              </tr></thead><tbody>
                {esiData.map((row, i) => (
                  <tr key={i}><td>{row.employeeCode}</td><td>{row.employeeName}</td><td>{formatCurrency(row.grossSalary)}</td><td>{formatCurrency(row.employeeESI)}</td><td>{formatCurrency(row.employerESI)}</td><td className="font-bold">{formatCurrency(row.totalESI)}</td></tr>
                ))}
              </tbody></table></div>
            </div>
          )}
          {tdsData.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-700 mb-3 px-4">TDS Deduction Details</h4>
              <div className="table-container"><table><thead><tr>
                <th>Employee Code</th><th>Name</th><th>PAN</th><th>Gross Salary</th><th>TDS Deducted</th>
              </tr></thead><tbody>
                {tdsData.map((row, i) => (
                  <tr key={i}><td>{row.employeeCode}</td><td>{row.employeeName}</td><td>{row.pan}</td><td>{formatCurrency(row.grossSalary)}</td><td className="font-bold text-red-600">{formatCurrency(row.tdsDeducted)}</td></tr>
                ))}
              </tbody></table></div>
            </div>
          )}
          {pfData.length === 0 && esiData.length === 0 && tdsData.length === 0 && (
            <p className="text-gray-500 text-center py-8">No statutory data available for this period. Generate payroll first.</p>
          )}
        </div>
      )
    }

    const columns = {
      employees: ['Employee Code', 'Name', 'Department', 'Designation', 'Status', 'Basic Salary'],
      attendance: ['Employee Code', 'Name', 'Department', 'Present', 'Absent', 'Late', 'Leave', 'Work Hours', 'Overtime'],
      leaves: ['Employee Code', 'Name', 'Department', 'Type', 'From', 'To', 'Days', 'Status'],
      payroll: ['Employee Code', 'Name', 'Department', 'Basic', 'Gross', 'Deductions', 'Net Salary', 'Status'],
      department: ['Department', 'Code', 'Employees', 'Salary Cost', 'Avg Salary'],
      attrition: ['Month', 'Joins', 'Exits', 'Total Employees', 'Attrition Rate']
    }

    const data = reportData.data || []
    if (data.length === 0) return <p className="text-gray-500 text-center py-8">No data available for this report</p>

    return (
      <div className="table-container">
        <table>
          <thead>
            <tr>
              {(columns[activeReport] || []).map((col, i) => <th key={i}>{col}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.slice(0, 20).map((row, i) => (
              <tr key={i}>
                {activeReport === 'employees' && (
                  <>
                    <td>{row.employeeCode}</td>
                    <td>{row.firstName} {row.lastName}</td>
                    <td>{row.department?.name || '-'}</td>
                    <td>{row.designation}</td>
                    <td><span className={`badge ${row.status === 'active' ? 'badge-success' : row.status === 'probation' ? 'badge-warning' : 'badge-danger'}`}>{row.status}</span></td>
                    <td>{formatCurrency(row.basicSalary)}</td>
                  </>
                )}
                {activeReport === 'attendance' && (
                  <>
                    <td>{row.employeeCode}</td>
                    <td>{row.employeeName}</td>
                    <td>{typeof row.department === 'object' ? row.department?.name : row.department || '-'}</td>
                    <td className="text-green-600 font-medium">{row.present}</td>
                    <td className="text-red-600">{row.absent}</td>
                    <td className="text-yellow-600">{row.late}</td>
                    <td className="text-blue-600">{row.onLeave}</td>
                    <td>{row.totalWorkHours}h</td>
                    <td>{row.totalOvertime}h</td>
                  </>
                )}
                {activeReport === 'leaves' && (
                  <>
                    <td>{row.employeeCode}</td>
                    <td>{row.employeeName}</td>
                    <td>{typeof row.department === 'object' ? row.department?.name : row.department || '-'}</td>
                    <td><span className="badge badge-info">{row.leaveType?.toUpperCase()}</span></td>
                    <td>{new Date(row.fromDate).toLocaleDateString('en-IN')}</td>
                    <td>{new Date(row.toDate).toLocaleDateString('en-IN')}</td>
                    <td>{row.totalDays}</td>
                    <td><span className={`badge ${row.status === 'approved' ? 'badge-success' : row.status === 'pending' ? 'badge-warning' : 'badge-danger'}`}>{row.status}</span></td>
                  </>
                )}
                {activeReport === 'payroll' && (
                  <>
                    <td>{row.employeeCode}</td>
                    <td>{row.employeeName}</td>
                    <td>{typeof row.department === 'object' ? row.department?.name : row.department || '-'}</td>
                    <td>{formatCurrency(row.basicSalary)}</td>
                    <td>{formatCurrency(row.grossEarnings)}</td>
                    <td className="text-red-600">{formatCurrency(row.totalDeductions)}</td>
                    <td className="text-green-600 font-bold">{formatCurrency(row.netSalary)}</td>
                    <td><span className={`badge ${row.status === 'paid' ? 'badge-success' : 'badge-warning'}`}>{row.status}</span></td>
                  </>
                )}
                {activeReport === 'department' && (
                  <>
                    <td className="font-medium">{typeof row.department === 'object' ? row.department?.name : row.department || '-'}</td>
                    <td>{row.code}</td>
                    <td>{row.totalEmployees}</td>
                    <td>{formatCurrency(row.totalSalaryCost)}</td>
                    <td>{formatCurrency(row.avgSalary)}</td>
                  </>
                )}
                {activeReport === 'attrition' && (
                  <>
                    <td className="font-medium">{row.month}</td>
                    <td className="text-green-600 font-medium">{row.joins}</td>
                    <td className="text-red-600 font-medium">{row.exits}</td>
                    <td>{row.totalEmployees}</td>
                    <td><span className={`badge ${parseFloat(row.attritionRate) > 5 ? 'badge-danger' : parseFloat(row.attritionRate) > 2 ? 'badge-warning' : 'badge-success'}`}>{row.attritionRate}%</span></td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Reports</h1>
          <p className="text-gray-500">Generate and export comprehensive HR reports</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={fetchReport} className="btn btn-secondary">
            <HiOutlineRefresh className="w-5 h-5" />
            Refresh
          </button>
          <button className="btn btn-secondary">
            <HiOutlinePrinter className="w-5 h-5" />
            Print
          </button>
          <button onClick={exportToCSV} className="btn btn-primary" disabled={!reportData.data?.length}>
            <HiOutlineDownload className="w-5 h-5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Report Tabs - Horizontal Scrollable */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-2">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {reportTypes.map((report) => {
            const isActive = activeReport === report.id
            const colorClasses = {
              blue: isActive ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30' : 'text-blue-600 hover:bg-blue-50',
              green: isActive ? 'bg-green-500 text-white shadow-lg shadow-green-500/30' : 'text-green-600 hover:bg-green-50',
              orange: isActive ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' : 'text-orange-600 hover:bg-orange-50',
              purple: isActive ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/30' : 'text-purple-600 hover:bg-purple-50',
              pink: isActive ? 'bg-pink-500 text-white shadow-lg shadow-pink-500/30' : 'text-pink-600 hover:bg-pink-50',
              red: isActive ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' : 'text-red-600 hover:bg-red-50',
              indigo: isActive ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30' : 'text-indigo-600 hover:bg-indigo-50',
            }
            return (
              <button
                key={report.id}
                onClick={() => setActiveReport(report.id)}
                className={`flex items-center gap-3 px-5 py-3 rounded-xl transition-all whitespace-nowrap flex-shrink-0 ${colorClasses[report.color]}`}
              >
                <report.icon className={`w-5 h-5 ${isActive ? 'text-white' : ''}`} />
                <div className="text-left">
                  <p className={`font-semibold text-sm ${isActive ? 'text-white' : ''}`}>{report.name}</p>
                  {isActive && <p className="text-xs opacity-80">{report.description}</p>}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Active Report Title Card */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-500 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {(() => {
              const ActiveIcon = reportTypes.find(r => r.id === activeReport)?.icon || HiOutlineDocumentReport
              return (
                <div className="p-3 bg-white/20 rounded-xl">
                  <ActiveIcon className="w-8 h-8" />
                </div>
              )
            })()}
            <div>
              <h2 className="text-2xl font-bold">{reportTypes.find(r => r.id === activeReport)?.fullName}</h2>
              <p className="text-primary-100">{reportTypes.find(r => r.id === activeReport)?.description}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-primary-100">Report Period</p>
            <p className="text-lg font-semibold">{months[filters.month - 1]} {filters.year}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2 text-gray-500">
            <HiOutlineFilter className="w-5 h-5" />
            <span className="text-sm font-medium">Filters:</span>
          </div>
          {['attendance', 'leaves', 'payroll', 'statutory'].includes(activeReport) && (
            <>
              <select value={filters.month} onChange={(e) => setFilters({...filters, month: parseInt(e.target.value)})} className="input w-auto">
                {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
              <select value={filters.year} onChange={(e) => setFilters({...filters, year: parseInt(e.target.value)})} className="input w-auto">
                {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </>
          )}
          {activeReport === 'attrition' && (
            <select value={filters.year} onChange={(e) => setFilters({...filters, year: parseInt(e.target.value)})} className="input w-auto">
              {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          )}
          {activeReport === 'employees' && (
            <select value={filters.status} onChange={(e) => setFilters({...filters, status: e.target.value})} className="input w-auto">
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="probation">Probation</option>
              <option value="on-notice">On Notice</option>
              <option value="exited">Exited</option>
            </select>
          )}
          <button onClick={fetchReport} className="btn btn-primary">
            <HiOutlineDocumentReport className="w-5 h-5" />
            Generate Report
          </button>
        </div>
      </div>

      {/* Report content */}
      {loading ? (
        <div className="card">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
              <p className="text-gray-500 mt-4">Generating report...</p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {renderSummaryCards()}
          {renderChart()}
          <div className="card p-0 overflow-hidden">
            <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold text-gray-800">{reportTypes.find(r => r.id === activeReport)?.fullName} Details</h3>
              <span className="text-sm text-gray-500">
                {activeReport === 'statutory' 
                  ? `${(reportData.pf?.data?.length || 0) + (reportData.esi?.data?.length || 0) + (reportData.tds?.data?.length || 0)} records`
                  : `${reportData.data?.length || 0} records`
                }
              </span>
            </div>
            {renderTable()}
          </div>
        </>
      )}
    </div>
  )
}
