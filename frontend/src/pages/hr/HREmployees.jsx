import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import Modal from '../../components/Modal'
import {
  HiOutlinePlus, HiOutlineSearch, HiOutlinePencil, HiOutlineTrash,
  HiOutlineEye, HiOutlineFilter, HiOutlineDownload, HiOutlineUserCircle
} from 'react-icons/hi'

const initialFormData = {
  firstName: '', lastName: '', email: '', phone: '', dateOfBirth: '',
  gender: 'male', department: '', designation: '', joiningDate: '',
  employmentType: 'full-time', status: 'active', basicSalary: '', hra: '', allowances: '',
  pan: '', aadhaar: '', bankDetails: { accountNumber: '', ifscCode: '', bankName: '' },
  password: '', confirmPassword: '', newPassword: '', role: 'employee'
}

export default function HREmployees() {
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState(null)
  const [formData, setFormData] = useState(initialFormData)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => { fetchEmployees(); fetchDepartments() }, [search, statusFilter])

  const fetchEmployees = async () => {
    try {
      const { data } = await api.get(`/hr/employees?search=${search}&status=${statusFilter}`)
      setEmployees(data.employees || [])
    } catch (error) {
      setEmployees([])
    }
    setLoading(false)
  }

  const fetchDepartments = async () => {
    try {
      const { data } = await api.get('/hr/departments')
      setDepartments(data || [])
    } catch (error) {
      setDepartments([])
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isEditing) {
      if (formData.password.length < 6) { toast.error('Password must be at least 6 characters'); return }
      if (formData.password !== formData.confirmPassword) { toast.error('Passwords do not match'); return }
    }
    if (isEditing && formData.newPassword && formData.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters'); return
    }
    try {
      if (isEditing) {
        const updateData = { ...formData }
        if (formData.newPassword) updateData.password = formData.newPassword
        delete updateData.newPassword; delete updateData.confirmPassword
        await api.put(`/hr/employees/${selectedEmployee._id}`, updateData)
        toast.success('Employee updated successfully')
      } else {
        await api.post('/hr/employees', formData)
        toast.success('Employee added successfully')
      }
      setShowModal(false); setFormData(initialFormData); setIsEditing(false); fetchEmployees()
    } catch (error) {}
  }

  const handleEdit = (employee) => {
    setSelectedEmployee(employee)
    setFormData({
      ...employee, department: employee.department?._id || '',
      dateOfBirth: employee.dateOfBirth?.split('T')[0] || '',
      joiningDate: employee.joiningDate?.split('T')[0] || '',
      status: employee.status || 'active', role: employee.userRole || 'employee', newPassword: ''
    })
    setIsEditing(true); setShowModal(true)
  }

  const handleView = (employee) => { setSelectedEmployee(employee); setShowViewModal(true) }

  const getStatusBadge = (status) => {
    const badges = { 'active': 'badge-success', 'probation': 'badge-warning', 'on-notice': 'badge-danger', 'exited': 'badge-gray' }
    return badges[status] || 'badge-gray'
  }

  const getRoleBadge = (role) => {
    const badges = { 'admin': 'bg-red-100 text-red-700', 'hr': 'bg-violet-100 text-violet-700', 'manager': 'bg-blue-100 text-blue-700', 'employee': 'bg-gray-100 text-gray-700' }
    return badges[role] || 'bg-gray-100 text-gray-700'
  }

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
          <h1 className="text-2xl font-bold text-gray-800">Employee Management</h1>
          <p className="text-gray-500 mt-1">Manage all employees from here</p>
        </div>
        <button onClick={() => { setFormData(initialFormData); setIsEditing(false); setShowModal(true) }} className="btn btn-primary flex items-center gap-2">
          <HiOutlinePlus className="w-5 h-5" /> Add Employee
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <HiOutlineSearch className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, email, code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-auto">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="probation">Probation</option>
          <option value="on-notice">On Notice</option>
          <option value="exited">Exited</option>
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="table-container">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Employee</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Department</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Designation</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Role</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Status</th>
                <th className="text-left p-4 text-sm font-semibold text-gray-600">Joining Date</th>
                <th className="text-right p-4 text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.length > 0 ? employees.map((emp) => (
                <tr key={emp._id} className="border-b hover:bg-gray-50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                        <span className="text-primary-700 font-semibold text-sm">{emp.firstName?.[0]}{emp.lastName?.[0]}</span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{emp.firstName} {emp.lastName}</p>
                        <p className="text-xs text-gray-500">{emp.employeeCode} • {emp.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-sm text-gray-600">{emp.department?.name || '-'}</td>
                  <td className="p-4 text-sm text-gray-600">{emp.designation}</td>
                  <td className="p-4">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${getRoleBadge(emp.userRole)}`}>
                      {emp.userRole || 'employee'}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`${getStatusBadge(emp.status)}`}>{emp.status}</span>
                  </td>
                  <td className="p-4 text-sm text-gray-600">{new Date(emp.joiningDate).toLocaleDateString('en-IN')}</td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => handleView(emp)} className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors" title="View">
                        <HiOutlineEye className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleEdit(emp)} className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit">
                        <HiOutlinePencil className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-gray-400">No employees found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setFormData(initialFormData); setIsEditing(false) }} title={isEditing ? 'Edit Employee' : 'Add New Employee'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="input-label">First Name *</label>
              <input type="text" value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="input-label">Last Name *</label>
              <input type="text" value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="input-label">Email *</label>
              <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="input-label">Phone *</label>
              <input type="text" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="input-label">Date of Birth</label>
              <input type="date" value={formData.dateOfBirth} onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })} className="input" />
            </div>
            <div>
              <label className="input-label">Gender</label>
              <select value={formData.gender} onChange={(e) => setFormData({ ...formData, gender: e.target.value })} className="input">
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="input-label">Department *</label>
              <select value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} className="input" required>
                <option value="">Select Department</option>
                {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Designation *</label>
              <input type="text" value={formData.designation} onChange={(e) => setFormData({ ...formData, designation: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="input-label">Joining Date *</label>
              <input type="date" value={formData.joiningDate} onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="input-label">Employment Type</label>
              <select value={formData.employmentType} onChange={(e) => setFormData({ ...formData, employmentType: e.target.value })} className="input">
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="intern">Intern</option>
              </select>
            </div>
            <div>
              <label className="input-label">Status</label>
              <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className="input">
                <option value="active">Active</option>
                <option value="probation">Probation</option>
                <option value="on-notice">On Notice</option>
                <option value="exited">Exited</option>
              </select>
            </div>
            <div>
              <label className="input-label">System Role</label>
              <select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} className="input">
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="hr">HR</option>
              </select>
            </div>
          </div>

          <hr className="my-4" />
          <h4 className="font-semibold text-gray-700">Salary Details</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="input-label">Basic Salary</label>
              <input type="number" value={formData.basicSalary} onChange={(e) => setFormData({ ...formData, basicSalary: e.target.value })} className="input" />
            </div>
            <div>
              <label className="input-label">HRA</label>
              <input type="number" value={formData.hra} onChange={(e) => setFormData({ ...formData, hra: e.target.value })} className="input" />
            </div>
            <div>
              <label className="input-label">Allowances</label>
              <input type="number" value={formData.allowances} onChange={(e) => setFormData({ ...formData, allowances: e.target.value })} className="input" />
            </div>
          </div>

          {!isEditing && (
            <>
              <hr className="my-4" />
              <h4 className="font-semibold text-gray-700">Login Credentials</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Password *</label>
                  <input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="input" required />
                </div>
                <div>
                  <label className="input-label">Confirm Password *</label>
                  <input type="password" value={formData.confirmPassword} onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })} className="input" required />
                </div>
              </div>
            </>
          )}

          {isEditing && (
            <>
              <hr className="my-4" />
              <h4 className="font-semibold text-gray-700">Change Password (optional)</h4>
              <div>
                <label className="input-label">New Password</label>
                <input type="password" value={formData.newPassword} onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })} className="input" placeholder="Leave blank to keep current" />
              </div>
            </>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => { setShowModal(false); setFormData(initialFormData); setIsEditing(false) }} className="btn btn-secondary">Cancel</button>
            <button type="submit" className="btn btn-primary">{isEditing ? 'Update' : 'Add Employee'}</button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="Employee Details" size="lg">
        {selectedEmployee && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
                <span className="text-primary-700 font-bold text-xl">{selectedEmployee.firstName?.[0]}{selectedEmployee.lastName?.[0]}</span>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">{selectedEmployee.firstName} {selectedEmployee.lastName}</h3>
                <p className="text-gray-500">{selectedEmployee.employeeCode} • {selectedEmployee.designation}</p>
                <div className="flex gap-2 mt-1">
                  <span className={`${getStatusBadge(selectedEmployee.status)}`}>{selectedEmployee.status}</span>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${getRoleBadge(selectedEmployee.userRole)}`}>{selectedEmployee.userRole}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs text-gray-500">Email</p><p className="font-medium text-sm">{selectedEmployee.email}</p></div>
              <div><p className="text-xs text-gray-500">Phone</p><p className="font-medium text-sm">{selectedEmployee.phone}</p></div>
              <div><p className="text-xs text-gray-500">Department</p><p className="font-medium text-sm">{selectedEmployee.department?.name || '-'}</p></div>
              <div><p className="text-xs text-gray-500">Joining Date</p><p className="font-medium text-sm">{new Date(selectedEmployee.joiningDate).toLocaleDateString('en-IN')}</p></div>
              <div><p className="text-xs text-gray-500">Employment Type</p><p className="font-medium text-sm capitalize">{selectedEmployee.employmentType || 'Full-time'}</p></div>
              <div><p className="text-xs text-gray-500">Gender</p><p className="font-medium text-sm capitalize">{selectedEmployee.gender || '-'}</p></div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-700 mb-2">Salary Breakdown</h4>
              <div className="grid grid-cols-3 gap-4 bg-gray-50 p-4 rounded-xl">
                <div><p className="text-xs text-gray-500">Basic</p><p className="font-semibold">₹{(selectedEmployee.basicSalary || 0).toLocaleString()}</p></div>
                <div><p className="text-xs text-gray-500">HRA</p><p className="font-semibold">₹{(selectedEmployee.hra || 0).toLocaleString()}</p></div>
                <div><p className="text-xs text-gray-500">Allowances</p><p className="font-semibold">₹{(selectedEmployee.allowances || 0).toLocaleString()}</p></div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-700 mb-2">Leave Balance</h4>
              <div className="grid grid-cols-4 gap-3">
                {Object.entries(selectedEmployee.leaveBalance || {}).map(([type, bal]) => (
                  <div key={type} className="bg-gray-50 p-3 rounded-xl text-center">
                    <p className="text-xs text-gray-500 capitalize">{type}</p>
                    <p className="text-lg font-bold text-gray-800">{bal}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
