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

export default function Employees() {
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

  useEffect(() => {
    fetchEmployees()
    fetchDepartments()
  }, [search, statusFilter])

  const fetchEmployees = async () => {
    try {
      const { data } = await api.get(`/employees?search=${search}&status=${statusFilter}`)
      setEmployees(data.employees || data || [])
    } catch (error) {
      setEmployees([])
    }
    setLoading(false)
  }

  const fetchDepartments = async () => {
    try {
      const { data } = await api.get('/departments')
      setDepartments(data || [])
    } catch (error) {
      setDepartments([])
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validate password for new employee
    if (!isEditing) {
      if (formData.password.length < 6) {
        toast.error('Password must be at least 6 characters')
        return
      }
      if (formData.password !== formData.confirmPassword) {
        toast.error('Passwords do not match')
        return
      }
    }
    
    // Validate new password if provided during edit
    if (isEditing && formData.newPassword && formData.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters')
      return
    }
    
    try {
      if (isEditing) {
        const updateData = { ...formData }
        if (formData.newPassword) {
          updateData.password = formData.newPassword
        }
        delete updateData.newPassword
        delete updateData.confirmPassword
        await api.put(`/employees/${selectedEmployee._id}`, updateData)
        toast.success('Employee updated successfully')
      } else {
        await api.post('/employees', formData)
        toast.success('Employee added successfully')
      }
      setShowModal(false)
      setFormData(initialFormData)
      setIsEditing(false)
      fetchEmployees()
    } catch (error) {
      // Error handled by interceptor
    }
  }

  const handleEdit = (employee) => {
    setSelectedEmployee(employee)
    setFormData({
      ...employee,
      department: employee.department?._id || '',
      dateOfBirth: employee.dateOfBirth?.split('T')[0] || '',
      joiningDate: employee.joiningDate?.split('T')[0] || '',
      status: employee.status || 'active',
      role: employee.userRole || 'employee',
      newPassword: ''
    })
    setIsEditing(true)
    setShowModal(true)
  }

  const handleView = (employee) => {
    setSelectedEmployee(employee)
    setShowViewModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this employee?')) return
    try {
      await api.delete(`/employees/${id}`)
      toast.success('Employee deleted successfully')
      fetchEmployees()
    } catch (error) {
      // Error handled by interceptor
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      'active': 'badge-success',
      'probation': 'badge-warning',
      'on-notice': 'badge-danger',
      'exited': 'badge-gray'
    }
    return badges[status] || 'badge-gray'
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Employees</h1>
          <p className="text-gray-500">Manage your organization's workforce</p>
        </div>
        <button onClick={() => { setShowModal(true); setIsEditing(false); setFormData(initialFormData) }} className="btn btn-primary">
          <HiOutlinePlus className="w-5 h-5" />
          Add Employee
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[250px]">
            <HiOutlineSearch className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, email, or employee ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input w-auto"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="probation">Probation</option>
            <option value="on-notice">On Notice</option>
            <option value="exited">Exited</option>
          </select>
          <button className="btn btn-secondary">
            <HiOutlineDownload className="w-5 h-5" />
            Export
          </button>
        </div>
      </div>

      {/* Employees table */}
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
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Role</th>
                  <th>Contact</th>
                  <th>Joining Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp._id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                          <HiOutlineUserCircle className="w-6 h-6 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{emp.firstName} {emp.lastName}</p>
                          <p className="text-xs text-gray-500">{emp.employeeCode}</p>
                        </div>
                      </div>
                    </td>
                    <td>{emp.department?.name || '-'}</td>
                    <td>{emp.designation}</td>
                    <td>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                        emp.userRole === 'admin' ? 'bg-purple-100 text-purple-700' :
                        emp.userRole === 'hr' ? 'bg-blue-100 text-blue-700' :
                        emp.userRole === 'manager' ? 'bg-indigo-100 text-indigo-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {emp.userRole || 'employee'}
                      </span>
                    </td>
                    <td>
                      <p className="text-sm">{emp.email}</p>
                      <p className="text-xs text-gray-500">{emp.phone}</p>
                    </td>
                    <td>{new Date(emp.joiningDate).toLocaleDateString('en-IN')}</td>
                    <td><span className={`badge ${getStatusBadge(emp.status)}`}>{emp.status}</span></td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleView(emp)} className="p-2 hover:bg-gray-100 rounded-lg" title="View">
                          <HiOutlineEye className="w-4 h-4 text-gray-600" />
                        </button>
                        <button onClick={() => handleEdit(emp)} className="p-2 hover:bg-gray-100 rounded-lg" title="Edit">
                          <HiOutlinePencil className="w-4 h-4 text-blue-600" />
                        </button>
                        <button onClick={() => handleDelete(emp._id)} className="p-2 hover:bg-gray-100 rounded-lg" title="Delete">
                          <HiOutlineTrash className="w-4 h-4 text-red-600" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={isEditing ? 'Edit Employee' : 'Add New Employee'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Login Credentials */}
          <div className="bg-blue-50 p-4 rounded-xl mb-4">
            <h3 className="font-semibold text-blue-800 mb-3">{isEditing ? 'Change Password' : 'Login Credentials'}</h3>
            <p className="text-sm text-blue-600 mb-4">
              {isEditing ? 'Leave empty to keep current password' : 'Set password for employee to login to the system'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="input-label">System Role</label>
                <select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} className="input bg-white">
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                  <option value="hr">HR</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              {!isEditing ? (
                <>
                  <div>
                    <label className="input-label">Password *</label>
                    <input 
                      type="password" 
                      value={formData.password} 
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })} 
                      className="input bg-white" 
                      placeholder="Min 6 characters"
                      minLength={6}
                      required 
                    />
                  </div>
                  <div>
                    <label className="input-label">Confirm Password *</label>
                    <input 
                      type="password" 
                      value={formData.confirmPassword} 
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })} 
                      className="input bg-white" 
                      placeholder="Re-enter password"
                      required 
                    />
                  </div>
                </>
              ) : (
                <div className="md:col-span-2">
                  <label className="input-label">New Password</label>
                  <input 
                    type="password" 
                    value={formData.newPassword || ''} 
                    onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })} 
                    className="input bg-white" 
                    placeholder="Enter new password (leave empty to keep current)"
                    minLength={6}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
              <input type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="input" required />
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
                {departments.map((dept) => (
                  <option key={dept._id} value={dept._id}>{dept.name}</option>
                ))}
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
                <option value="full-time">Full Time</option>
                <option value="part-time">Part Time</option>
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
              <label className="input-label">Basic Salary</label>
              <input type="number" value={formData.basicSalary} onChange={(e) => setFormData({ ...formData, basicSalary: e.target.value })} className="input" placeholder="₹" />
            </div>
            <div>
              <label className="input-label">HRA</label>
              <input type="number" value={formData.hra} onChange={(e) => setFormData({ ...formData, hra: e.target.value })} className="input" placeholder="₹" />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
            <button type="submit" className="btn btn-primary">{isEditing ? 'Update' : 'Add'} Employee</button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="Employee Details" size="lg">
        {selectedEmployee && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center">
                <HiOutlineUserCircle className="w-12 h-12 text-primary-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">{selectedEmployee.firstName} {selectedEmployee.lastName}</h3>
                <p className="text-gray-500">{selectedEmployee.employeeCode} • {selectedEmployee.designation}</p>
                <span className={`badge ${getStatusBadge(selectedEmployee.status)} mt-2`}>{selectedEmployee.status}</span>
                <span className={`inline-flex items-center ml-2 px-2.5 py-0.5 rounded-full text-xs font-medium capitalize mt-2 ${
                  selectedEmployee.userRole === 'admin' ? 'bg-purple-100 text-purple-700' :
                  selectedEmployee.userRole === 'hr' ? 'bg-blue-100 text-blue-700' :
                  selectedEmployee.userRole === 'manager' ? 'bg-indigo-100 text-indigo-700' :
                  'bg-gray-100 text-gray-700'
                }`}>{selectedEmployee.userRole || 'employee'}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-xl">
              <div><p className="text-sm text-gray-500">Email</p><p className="font-medium">{selectedEmployee.email}</p></div>
              <div><p className="text-sm text-gray-500">Phone</p><p className="font-medium">{selectedEmployee.phone}</p></div>
              <div><p className="text-sm text-gray-500">Department</p><p className="font-medium">{selectedEmployee.department?.name}</p></div>
              <div><p className="text-sm text-gray-500">Joining Date</p><p className="font-medium">{new Date(selectedEmployee.joiningDate).toLocaleDateString('en-IN')}</p></div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
