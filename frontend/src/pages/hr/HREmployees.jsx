import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import Modal from '../../components/Modal'
import {
  HiOutlinePlus, HiOutlineSearch, HiOutlinePencil, HiOutlineTrash,
  HiOutlineEye, HiOutlineFilter, HiOutlineDownload, HiOutlineUserCircle,
  HiOutlineDocumentText, HiOutlineUpload, HiOutlineX
} from 'react-icons/hi'

const emptyAddress = { street: '', city: '', state: '', pincode: '', country: 'India' }
const emptyBank = { accountNumber: '', ifscCode: '', bankName: '', branch: '', accountHolderName: '' }
const emptyEmergency = { name: '', relation: '', phone: '' }

const initialFormData = {
  // Personal
  firstName: '', middleName: '', lastName: '',
  email: '', personalEmail: '', phone: '',
  dateOfBirth: '', gender: 'male',
  address: { ...emptyAddress },
  permanentAddress: { ...emptyAddress },
  sameAsPresent: true,
  emergencyContact: { ...emptyEmergency },
  // Identity
  aadhaar: '', pan: '',
  // Bank
  bankDetails: { ...emptyBank },
  // Employment
  department: '', designation: '', grade: '',
  reportingManager: '', joiningDate: '',
  employmentType: 'full-time', probationPeriod: '6', confirmationDate: '',
  status: 'active',
  // Salary
  basicSalary: '', hra: '', allowances: '', ctc: '',
  // Additional
  bloodGroup: '', maritalStatus: '',
  fatherName: '', motherName: '',
  // System
  password: '', confirmPassword: '', newPassword: '', role: 'employee'
}

const docTypes = [
  { value: 'offer-letter', label: 'Offer Letter' },
  { value: 'appointment-letter', label: 'Appointment Letter' },
  { value: 'aadhaar', label: 'Aadhaar Card' },
  { value: 'pan-card', label: 'PAN Card' },
  { value: 'educational-certificate', label: 'Educational Certificate' },
  { value: 'experience-letter', label: 'Experience Letter' },
  { value: 'address-proof', label: 'Address Proof' },
  { value: 'photo', label: 'Passport Photo' },
  { value: 'other', label: 'Other' }
]

const bloodGroups = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export default function HREmployees() {
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [allEmployees, setAllEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState(null)
  const [formData, setFormData] = useState(initialFormData)
  const [isEditing, setIsEditing] = useState(false)
  const [activeTab, setActiveTab] = useState('personal')
  const [docUploads, setDocUploads] = useState([])

  useEffect(() => { fetchEmployees(); fetchDepartments(); fetchAllEmployees() }, [search, statusFilter])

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
    } catch { setDepartments([]) }
  }

  const fetchAllEmployees = async () => {
    try {
      const { data } = await api.get('/hr/employees?limit=500')
      setAllEmployees(data.employees || [])
    } catch { setAllEmployees([]) }
  }

  const updateField = (field, value) => setFormData(prev => ({ ...prev, [field]: value }))
  const updateNested = (parent, field, value) =>
    setFormData(prev => ({ ...prev, [parent]: { ...prev[parent], [field]: value } }))

  useEffect(() => {
    if (formData.joiningDate && formData.probationPeriod) {
      const d = new Date(formData.joiningDate)
      d.setMonth(d.getMonth() + parseInt(formData.probationPeriod || 0))
      updateField('confirmationDate', d.toISOString().split('T')[0])
    }
  }, [formData.joiningDate, formData.probationPeriod])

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
      const fd = new FormData()
      const flatFields = [
        'firstName', 'middleName', 'lastName', 'email', 'personalEmail', 'phone',
        'dateOfBirth', 'gender', 'aadhaar', 'pan',
        'department', 'designation', 'grade', 'reportingManager', 'joiningDate',
        'employmentType', 'probationPeriod', 'confirmationDate', 'status',
        'basicSalary', 'hra', 'allowances', 'ctc',
        'bloodGroup', 'maritalStatus', 'fatherName', 'motherName',
        'role'
      ]
      flatFields.forEach(f => {
        if (formData[f] !== undefined && formData[f] !== '') fd.append(f, formData[f])
      })

      fd.append('sameAsPresent', formData.sameAsPresent)
      fd.append('address', JSON.stringify(formData.address))
      fd.append('permanentAddress', JSON.stringify(
        formData.sameAsPresent ? formData.address : formData.permanentAddress
      ))
      fd.append('emergencyContact', JSON.stringify(formData.emergencyContact))
      fd.append('bankDetails', JSON.stringify(formData.bankDetails))

      if (!isEditing && formData.password) fd.append('password', formData.password)
      if (isEditing && formData.newPassword) fd.append('password', formData.newPassword)

      docUploads.forEach((doc, i) => {
        if (doc.file) {
          fd.append('documents', doc.file)
          fd.append('docType_documents', doc.type)
        }
      })

      const config = { headers: { 'Content-Type': 'multipart/form-data' } }

      if (isEditing) {
        await api.put(`/hr/employees/${selectedEmployee._id}`, fd, config)
        toast.success('Employee updated successfully')
      } else {
        await api.post('/hr/employees', fd, config)
        toast.success('Employee added successfully')
      }
      closeModal(); fetchEmployees(); fetchAllEmployees()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Something went wrong')
    }
  }

  const closeModal = () => {
    setShowModal(false); setFormData(initialFormData)
    setIsEditing(false); setActiveTab('personal'); setDocUploads([])
  }

  const handleEdit = (employee) => {
    setSelectedEmployee(employee)
    setFormData({
      ...initialFormData,
      ...employee,
      department: employee.department?._id || '',
      reportingManager: employee.reportingManager?._id || '',
      dateOfBirth: employee.dateOfBirth?.split('T')[0] || '',
      joiningDate: employee.joiningDate?.split('T')[0] || '',
      confirmationDate: employee.confirmationDate?.split('T')[0] || '',
      address: employee.address || { ...emptyAddress },
      permanentAddress: employee.permanentAddress || { ...emptyAddress },
      sameAsPresent: employee.sameAsPresent !== false,
      emergencyContact: employee.emergencyContact || { ...emptyEmergency },
      bankDetails: employee.bankDetails || { ...emptyBank },
      status: employee.status || 'active',
      role: employee.userRole || 'employee',
      probationPeriod: String(employee.probationPeriod || 6),
      basicSalary: employee.basicSalary || '',
      hra: employee.hra || '',
      allowances: employee.allowances || '',
      ctc: employee.ctc || '',
      newPassword: ''
    })
    setDocUploads([])
    setIsEditing(true); setActiveTab('personal'); setShowModal(true)
  }

  const handleView = (employee) => { setSelectedEmployee(employee); setShowViewModal(true) }

  const addDocUpload = () => setDocUploads(prev => [...prev, { file: null, type: 'other' }])
  const removeDocUpload = (i) => setDocUploads(prev => prev.filter((_, idx) => idx !== i))
  const updateDocUpload = (i, field, value) =>
    setDocUploads(prev => prev.map((d, idx) => idx === i ? { ...d, [field]: value } : d))

  const getStatusBadge = (status) => {
    const badges = { 'active': 'badge-success', 'probation': 'badge-warning', 'on-notice': 'badge-danger', 'exited': 'badge-gray' }
    return badges[status] || 'badge-gray'
  }
  const getRoleBadge = (role) => {
    const badges = { 'admin': 'bg-red-100 text-red-700', 'hr': 'bg-violet-100 text-violet-700', 'manager': 'bg-blue-100 text-blue-700', 'employee': 'bg-gray-100 text-gray-700' }
    return badges[role] || 'bg-gray-100 text-gray-700'
  }

  const tabs = [
    { id: 'personal', label: 'Personal' },
    { id: 'identity', label: 'Identity & Bank' },
    { id: 'employment', label: 'Employment' },
    { id: 'salary', label: 'Salary' },
    { id: 'documents', label: 'Documents' },
    { id: 'additional', label: 'Additional' },
    { id: 'credentials', label: 'Credentials' },
  ]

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
        <button onClick={() => { setFormData(initialFormData); setIsEditing(false); setActiveTab('personal'); setDocUploads([]); setShowModal(true) }} className="btn btn-primary flex items-center gap-2">
          <HiOutlinePlus className="w-5 h-5" /> Add Employee
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <HiOutlineSearch className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Search by name, email, code..." value={search}
            onChange={(e) => setSearch(e.target.value)} className="input pl-10" />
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
                        <p className="font-medium text-gray-800">{emp.firstName} {emp.middleName ? emp.middleName + ' ' : ''}{emp.lastName}</p>
                        <p className="text-xs text-gray-500">{emp.employeeCode} &bull; {emp.email}</p>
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
                  <td className="p-4"><span className={`${getStatusBadge(emp.status)}`}>{emp.status}</span></td>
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

      {/* ADD / EDIT MODAL */}
      <Modal isOpen={showModal} onClose={closeModal} title={isEditing ? 'Edit Employee' : 'Add New Employee'} size="xl">
        <form onSubmit={handleSubmit}>
          {/* Tabs */}
          <div className="flex gap-1 overflow-x-auto border-b mb-5 pb-px">
            {tabs.map(t => (
              <button key={t.id} type="button" onClick={() => setActiveTab(t.id)}
                className={`px-3 py-2 text-sm font-medium whitespace-nowrap rounded-t-lg transition-colors ${activeTab === t.id ? 'text-primary-700 border-b-2 border-primary-600 bg-primary-50' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}>
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB: Personal Details */}
          {activeTab === 'personal' && (
            <div className="space-y-5">
              <h4 className="font-semibold text-gray-700 flex items-center gap-2">
                <HiOutlineUserCircle className="w-5 h-5" /> Personal Information
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="input-label">First Name *</label>
                  <input type="text" value={formData.firstName} onChange={e => updateField('firstName', e.target.value)} className="input" required />
                </div>
                <div>
                  <label className="input-label">Middle Name</label>
                  <input type="text" value={formData.middleName} onChange={e => updateField('middleName', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">Last Name *</label>
                  <input type="text" value={formData.lastName} onChange={e => updateField('lastName', e.target.value)} className="input" required />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="input-label">Date of Birth</label>
                  <input type="date" value={formData.dateOfBirth} onChange={e => updateField('dateOfBirth', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">Gender</label>
                  <select value={formData.gender} onChange={e => updateField('gender', e.target.value)} className="input">
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="input-label">Phone *</label>
                  <input type="text" value={formData.phone} onChange={e => updateField('phone', e.target.value)} className="input" required />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Official Email *</label>
                  <input type="email" value={formData.email} onChange={e => updateField('email', e.target.value)} className="input" required />
                </div>
                <div>
                  <label className="input-label">Personal Email</label>
                  <input type="email" value={formData.personalEmail} onChange={e => updateField('personalEmail', e.target.value)} className="input" />
                </div>
              </div>

              {/* Present Address */}
              <h4 className="font-semibold text-gray-600 text-sm mt-4">Present Address</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="input-label">Street / Locality</label>
                  <input type="text" value={formData.address.street} onChange={e => updateNested('address', 'street', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">City</label>
                  <input type="text" value={formData.address.city} onChange={e => updateNested('address', 'city', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">State</label>
                  <input type="text" value={formData.address.state} onChange={e => updateNested('address', 'state', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">Pincode</label>
                  <input type="text" value={formData.address.pincode} onChange={e => updateNested('address', 'pincode', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">Country</label>
                  <input type="text" value={formData.address.country} onChange={e => updateNested('address', 'country', e.target.value)} className="input" />
                </div>
              </div>

              {/* Permanent Address toggle */}
              <div className="flex items-center gap-2 mt-2">
                <input type="checkbox" id="sameAddr" checked={formData.sameAsPresent}
                  onChange={e => updateField('sameAsPresent', e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded" />
                <label htmlFor="sameAddr" className="text-sm text-gray-600">Permanent address same as present</label>
              </div>

              {!formData.sameAsPresent && (
                <>
                  <h4 className="font-semibold text-gray-600 text-sm">Permanent Address</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="input-label">Street / Locality</label>
                      <input type="text" value={formData.permanentAddress.street} onChange={e => updateNested('permanentAddress', 'street', e.target.value)} className="input" />
                    </div>
                    <div>
                      <label className="input-label">City</label>
                      <input type="text" value={formData.permanentAddress.city} onChange={e => updateNested('permanentAddress', 'city', e.target.value)} className="input" />
                    </div>
                    <div>
                      <label className="input-label">State</label>
                      <input type="text" value={formData.permanentAddress.state} onChange={e => updateNested('permanentAddress', 'state', e.target.value)} className="input" />
                    </div>
                    <div>
                      <label className="input-label">Pincode</label>
                      <input type="text" value={formData.permanentAddress.pincode} onChange={e => updateNested('permanentAddress', 'pincode', e.target.value)} className="input" />
                    </div>
                    <div>
                      <label className="input-label">Country</label>
                      <input type="text" value={formData.permanentAddress.country} onChange={e => updateNested('permanentAddress', 'country', e.target.value)} className="input" />
                    </div>
                  </div>
                </>
              )}

              {/* Emergency Contact */}
              <h4 className="font-semibold text-gray-600 text-sm mt-4">Emergency Contact</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="input-label">Name</label>
                  <input type="text" value={formData.emergencyContact.name} onChange={e => updateNested('emergencyContact', 'name', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">Relation</label>
                  <input type="text" value={formData.emergencyContact.relation} onChange={e => updateNested('emergencyContact', 'relation', e.target.value)} className="input" placeholder="e.g. Father, Spouse" />
                </div>
                <div>
                  <label className="input-label">Phone</label>
                  <input type="text" value={formData.emergencyContact.phone} onChange={e => updateNested('emergencyContact', 'phone', e.target.value)} className="input" />
                </div>
              </div>
            </div>
          )}

          {/* TAB: Identity & Bank */}
          {activeTab === 'identity' && (
            <div className="space-y-5">
              <h4 className="font-semibold text-gray-700">Identity Details</h4>
              <p className="text-xs text-gray-400">These details are stored securely and encrypted in production.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Aadhaar Number</label>
                  <input type="text" value={formData.aadhaar} onChange={e => updateField('aadhaar', e.target.value)} className="input" maxLength="12" placeholder="XXXX XXXX XXXX" />
                </div>
                <div>
                  <label className="input-label">PAN Number</label>
                  <input type="text" value={formData.pan} onChange={e => updateField('pan', e.target.value.toUpperCase())} className="input" maxLength="10" placeholder="ABCDE1234F" />
                </div>
              </div>

              <hr className="my-4" />
              <h4 className="font-semibold text-gray-700">Bank Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Account Holder Name</label>
                  <input type="text" value={formData.bankDetails.accountHolderName} onChange={e => updateNested('bankDetails', 'accountHolderName', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">Account Number</label>
                  <input type="text" value={formData.bankDetails.accountNumber} onChange={e => updateNested('bankDetails', 'accountNumber', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">IFSC Code</label>
                  <input type="text" value={formData.bankDetails.ifscCode} onChange={e => updateNested('bankDetails', 'ifscCode', e.target.value.toUpperCase())} className="input" placeholder="e.g. SBIN0001234" />
                </div>
                <div>
                  <label className="input-label">Bank Name</label>
                  <input type="text" value={formData.bankDetails.bankName} onChange={e => updateNested('bankDetails', 'bankName', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">Branch</label>
                  <input type="text" value={formData.bankDetails.branch || ''} onChange={e => updateNested('bankDetails', 'branch', e.target.value)} className="input" />
                </div>
              </div>
            </div>
          )}

          {/* TAB: Employment */}
          {activeTab === 'employment' && (
            <div className="space-y-5">
              <h4 className="font-semibold text-gray-700">Employment Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Department *</label>
                  <select value={formData.department} onChange={e => updateField('department', e.target.value)} className="input" required>
                    <option value="">Select Department</option>
                    {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="input-label">Designation / Job Title *</label>
                  <input type="text" value={formData.designation} onChange={e => updateField('designation', e.target.value)} className="input" required />
                </div>
                <div>
                  <label className="input-label">Grade / Level</label>
                  <input type="text" value={formData.grade} onChange={e => updateField('grade', e.target.value)} className="input" placeholder="e.g. L1, Senior" />
                </div>
                <div>
                  <label className="input-label">Reporting Manager</label>
                  <select value={formData.reportingManager} onChange={e => updateField('reportingManager', e.target.value)} className="input">
                    <option value="">Select Manager</option>
                    {allEmployees
                      .filter(e => e._id !== selectedEmployee?._id)
                      .map(e => (
                        <option key={e._id} value={e._id}>
                          {e.firstName} {e.lastName} ({e.employeeCode})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="input-label">Date of Joining *</label>
                  <input type="date" value={formData.joiningDate} onChange={e => updateField('joiningDate', e.target.value)} className="input" required />
                </div>
                <div>
                  <label className="input-label">Employment Type</label>
                  <select value={formData.employmentType} onChange={e => updateField('employmentType', e.target.value)} className="input">
                    <option value="full-time">Full-time</option>
                    <option value="part-time">Part-time</option>
                    <option value="contract">Contract</option>
                    <option value="intern">Intern</option>
                  </select>
                </div>
                <div>
                  <label className="input-label">Probation Period (months)</label>
                  <input type="number" value={formData.probationPeriod} onChange={e => updateField('probationPeriod', e.target.value)} className="input" min="0" max="24" />
                </div>
                <div>
                  <label className="input-label">Confirmation Date (auto-calc)</label>
                  <input type="date" value={formData.confirmationDate} onChange={e => updateField('confirmationDate', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">Status</label>
                  <select value={formData.status} onChange={e => updateField('status', e.target.value)} className="input">
                    <option value="active">Active</option>
                    <option value="probation">Probation</option>
                    <option value="on-notice">On Notice</option>
                    <option value="exited">Exited</option>
                  </select>
                </div>
                <div>
                  <label className="input-label">System Role</label>
                  <select value={formData.role} onChange={e => updateField('role', e.target.value)} className="input">
                    <option value="employee">Employee</option>
                    <option value="manager">Manager</option>
                    <option value="hr">HR</option>
                  </select>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-2">Employee ID will be auto-generated (e.g. VAN-2026-0001)</p>
            </div>
          )}

          {/* TAB: Salary */}
          {activeTab === 'salary' && (
            <div className="space-y-5">
              <h4 className="font-semibold text-gray-700">Salary Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="input-label">CTC (Annual)</label>
                  <input type="number" value={formData.ctc} onChange={e => updateField('ctc', e.target.value)} className="input" placeholder="e.g. 600000" />
                </div>
                <div>
                  <label className="input-label">Basic Salary (Monthly)</label>
                  <input type="number" value={formData.basicSalary} onChange={e => updateField('basicSalary', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">HRA (Monthly)</label>
                  <input type="number" value={formData.hra} onChange={e => updateField('hra', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">Allowances (Monthly)</label>
                  <input type="number" value={formData.allowances} onChange={e => updateField('allowances', e.target.value)} className="input" />
                </div>
              </div>
            </div>
          )}

          {/* TAB: Documents */}
          {activeTab === 'documents' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-gray-700 flex items-center gap-2">
                  <HiOutlineDocumentText className="w-5 h-5" /> Document Uploads
                </h4>
                <button type="button" onClick={addDocUpload} className="btn btn-secondary text-sm flex items-center gap-1">
                  <HiOutlinePlus className="w-4 h-4" /> Add Document
                </button>
              </div>
              <p className="text-xs text-gray-400">Upload Offer Letter, Appointment Letter, KYC, Certificates, Experience Letters, Photo etc.</p>

              {isEditing && selectedEmployee?.documents?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-600">Existing Documents</p>
                  {selectedEmployee.documents.map((doc) => (
                    <div key={doc._id} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <HiOutlineDocumentText className="w-4 h-4 text-gray-500" />
                        <span className="text-sm">{doc.name}</span>
                        <span className="text-xs text-gray-400 bg-gray-200 px-2 py-0.5 rounded">{doc.type}</span>
                      </div>
                      <a href={doc.url} target="_blank" rel="noreferrer" className="text-primary-600 text-xs hover:underline">View</a>
                    </div>
                  ))}
                </div>
              )}

              {docUploads.length > 0 && (
                <div className="space-y-3">
                  <p className="text-sm font-medium text-gray-600">New Uploads</p>
                  {docUploads.map((doc, i) => (
                    <div key={i} className="flex items-center gap-3 bg-blue-50 p-3 rounded-lg">
                      <select value={doc.type} onChange={e => updateDocUpload(i, 'type', e.target.value)}
                        className="input w-48 text-sm">
                        {docTypes.map(dt => <option key={dt.value} value={dt.value}>{dt.label}</option>)}
                      </select>
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        onChange={e => updateDocUpload(i, 'file', e.target.files[0])}
                        className="text-sm flex-1" />
                      <button type="button" onClick={() => removeDocUpload(i)} className="p-1 text-red-500 hover:bg-red-100 rounded">
                        <HiOutlineX className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {docUploads.length === 0 && !(isEditing && selectedEmployee?.documents?.length > 0) && (
                <div className="text-center py-8 text-gray-400 border-2 border-dashed rounded-xl">
                  <HiOutlineUpload className="w-8 h-8 mx-auto mb-2" />
                  <p className="text-sm">Click "Add Document" to upload files</p>
                </div>
              )}
            </div>
          )}

          {/* TAB: Additional */}
          {activeTab === 'additional' && (
            <div className="space-y-5">
              <h4 className="font-semibold text-gray-700">Additional Information</h4>
              <p className="text-xs text-gray-400">Optional fields useful for emergency, benefits, and nominee records.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Blood Group</label>
                  <select value={formData.bloodGroup} onChange={e => updateField('bloodGroup', e.target.value)} className="input">
                    <option value="">Select</option>
                    {bloodGroups.filter(b => b).map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="input-label">Marital Status</label>
                  <select value={formData.maritalStatus} onChange={e => updateField('maritalStatus', e.target.value)} className="input">
                    <option value="">Select</option>
                    <option value="single">Single</option>
                    <option value="married">Married</option>
                    <option value="divorced">Divorced</option>
                    <option value="widowed">Widowed</option>
                  </select>
                </div>
                <div>
                  <label className="input-label">Father's Name</label>
                  <input type="text" value={formData.fatherName} onChange={e => updateField('fatherName', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">Mother's Name</label>
                  <input type="text" value={formData.motherName} onChange={e => updateField('motherName', e.target.value)} className="input" />
                </div>
              </div>
            </div>
          )}

          {/* TAB: Credentials */}
          {activeTab === 'credentials' && (
            <div className="space-y-5">
              {!isEditing ? (
                <>
                  <h4 className="font-semibold text-gray-700">Login Credentials</h4>
                  <p className="text-xs text-gray-400">These credentials will be used by the employee to log in to the system.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="input-label">Password *</label>
                      <input type="password" value={formData.password} onChange={e => updateField('password', e.target.value)} className="input" required />
                    </div>
                    <div>
                      <label className="input-label">Confirm Password *</label>
                      <input type="password" value={formData.confirmPassword} onChange={e => updateField('confirmPassword', e.target.value)} className="input" required />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <h4 className="font-semibold text-gray-700">Change Password (optional)</h4>
                  <div>
                    <label className="input-label">New Password</label>
                    <input type="password" value={formData.newPassword} onChange={e => updateField('newPassword', e.target.value)} className="input" placeholder="Leave blank to keep current" />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Submit buttons */}
          <div className="flex justify-between items-center pt-6 mt-6 border-t">
            <div className="text-xs text-gray-400">
              {activeTab !== 'personal' && (
                <button type="button" onClick={() => {
                  const idx = tabs.findIndex(t => t.id === activeTab)
                  if (idx > 0) setActiveTab(tabs[idx - 1].id)
                }} className="text-primary-600 hover:underline">&larr; Previous</button>
              )}
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={closeModal} className="btn btn-secondary">Cancel</button>
              {activeTab !== 'credentials' ? (
                <button type="button" onClick={() => {
                  const idx = tabs.findIndex(t => t.id === activeTab)
                  if (idx < tabs.length - 1) setActiveTab(tabs[idx + 1].id)
                }} className="btn btn-primary">Next &rarr;</button>
              ) : (
                <button type="submit" className="btn btn-primary">{isEditing ? 'Update Employee' : 'Add Employee'}</button>
              )}
            </div>
          </div>
        </form>
      </Modal>

      {/* VIEW MODAL */}
      <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="Employee Details" size="xl">
        {selectedEmployee && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
                <span className="text-primary-700 font-bold text-xl">{selectedEmployee.firstName?.[0]}{selectedEmployee.lastName?.[0]}</span>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  {selectedEmployee.firstName} {selectedEmployee.middleName ? selectedEmployee.middleName + ' ' : ''}{selectedEmployee.lastName}
                </h3>
                <p className="text-gray-500">{selectedEmployee.employeeCode} &bull; {selectedEmployee.designation}</p>
                <div className="flex gap-2 mt-1">
                  <span className={`${getStatusBadge(selectedEmployee.status)}`}>{selectedEmployee.status}</span>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${getRoleBadge(selectedEmployee.userRole)}`}>{selectedEmployee.userRole}</span>
                </div>
              </div>
            </div>

            {/* Personal */}
            <div>
              <h4 className="font-semibold text-gray-700 mb-3 border-b pb-1">Personal Details</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <ViewField label="Official Email" value={selectedEmployee.email} />
                <ViewField label="Personal Email" value={selectedEmployee.personalEmail} />
                <ViewField label="Phone" value={selectedEmployee.phone} />
                <ViewField label="Date of Birth" value={selectedEmployee.dateOfBirth ? new Date(selectedEmployee.dateOfBirth).toLocaleDateString('en-IN') : '-'} />
                <ViewField label="Gender" value={selectedEmployee.gender} capitalize />
                <ViewField label="Blood Group" value={selectedEmployee.bloodGroup} />
                <ViewField label="Marital Status" value={selectedEmployee.maritalStatus} capitalize />
                <ViewField label="Father's Name" value={selectedEmployee.fatherName} />
                <ViewField label="Mother's Name" value={selectedEmployee.motherName} />
              </div>
            </div>

            {/* Address */}
            {selectedEmployee.address && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-3 border-b pb-1">Address</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-3 rounded-xl">
                    <p className="text-xs text-gray-500 font-medium mb-1">Present Address</p>
                    <p className="text-sm">{[selectedEmployee.address.street, selectedEmployee.address.city, selectedEmployee.address.state, selectedEmployee.address.pincode].filter(Boolean).join(', ') || '-'}</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-xl">
                    <p className="text-xs text-gray-500 font-medium mb-1">Permanent Address</p>
                    <p className="text-sm">
                      {selectedEmployee.sameAsPresent !== false
                        ? 'Same as present'
                        : [selectedEmployee.permanentAddress?.street, selectedEmployee.permanentAddress?.city, selectedEmployee.permanentAddress?.state, selectedEmployee.permanentAddress?.pincode].filter(Boolean).join(', ') || '-'
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Emergency Contact */}
            {selectedEmployee.emergencyContact?.name && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-3 border-b pb-1">Emergency Contact</h4>
                <div className="grid grid-cols-3 gap-4">
                  <ViewField label="Name" value={selectedEmployee.emergencyContact.name} />
                  <ViewField label="Relation" value={selectedEmployee.emergencyContact.relation} />
                  <ViewField label="Phone" value={selectedEmployee.emergencyContact.phone} />
                </div>
              </div>
            )}

            {/* Employment */}
            <div>
              <h4 className="font-semibold text-gray-700 mb-3 border-b pb-1">Employment Details</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <ViewField label="Department" value={selectedEmployee.department?.name} />
                <ViewField label="Designation" value={selectedEmployee.designation} />
                <ViewField label="Grade" value={selectedEmployee.grade} />
                <ViewField label="Reporting Manager" value={selectedEmployee.reportingManager ? `${selectedEmployee.reportingManager.firstName} ${selectedEmployee.reportingManager.lastName}` : '-'} />
                <ViewField label="Joining Date" value={selectedEmployee.joiningDate ? new Date(selectedEmployee.joiningDate).toLocaleDateString('en-IN') : '-'} />
                <ViewField label="Employment Type" value={selectedEmployee.employmentType} capitalize />
                <ViewField label="Probation Period" value={selectedEmployee.probationPeriod ? `${selectedEmployee.probationPeriod} months` : '-'} />
                <ViewField label="Confirmation Date" value={selectedEmployee.confirmationDate ? new Date(selectedEmployee.confirmationDate).toLocaleDateString('en-IN') : '-'} />
              </div>
            </div>

            {/* Identity & Bank */}
            <div>
              <h4 className="font-semibold text-gray-700 mb-3 border-b pb-1">Identity & Bank</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <ViewField label="Aadhaar" value={selectedEmployee.aadhaar ? `XXXX XXXX ${selectedEmployee.aadhaar.slice(-4)}` : '-'} />
                <ViewField label="PAN" value={selectedEmployee.pan || '-'} />
                <ViewField label="Account Holder" value={selectedEmployee.bankDetails?.accountHolderName} />
                <ViewField label="Account No." value={selectedEmployee.bankDetails?.accountNumber ? `XXXX${selectedEmployee.bankDetails.accountNumber.slice(-4)}` : '-'} />
                <ViewField label="IFSC" value={selectedEmployee.bankDetails?.ifscCode} />
                <ViewField label="Bank" value={selectedEmployee.bankDetails?.bankName} />
              </div>
            </div>

            {/* Salary */}
            <div>
              <h4 className="font-semibold text-gray-700 mb-3 border-b pb-1">Salary Breakdown</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-gray-50 p-4 rounded-xl">
                <div><p className="text-xs text-gray-500">CTC</p><p className="font-semibold">&#8377;{(selectedEmployee.ctc || 0).toLocaleString()}</p></div>
                <div><p className="text-xs text-gray-500">Basic</p><p className="font-semibold">&#8377;{(selectedEmployee.basicSalary || 0).toLocaleString()}</p></div>
                <div><p className="text-xs text-gray-500">HRA</p><p className="font-semibold">&#8377;{(selectedEmployee.hra || 0).toLocaleString()}</p></div>
                <div><p className="text-xs text-gray-500">Allowances</p><p className="font-semibold">&#8377;{(selectedEmployee.allowances || 0).toLocaleString()}</p></div>
              </div>
            </div>

            {/* Leave Balance */}
            <div>
              <h4 className="font-semibold text-gray-700 mb-3 border-b pb-1">Leave Balance</h4>
              <div className="grid grid-cols-4 gap-3">
                {Object.entries(selectedEmployee.leaveBalance || {}).map(([type, bal]) => (
                  <div key={type} className="bg-gray-50 p-3 rounded-xl text-center">
                    <p className="text-xs text-gray-500 capitalize">{type}</p>
                    <p className="text-lg font-bold text-gray-800">{bal}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Documents */}
            {selectedEmployee.documents?.length > 0 && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-3 border-b pb-1">Documents</h4>
                <div className="space-y-2">
                  {selectedEmployee.documents.map((doc) => (
                    <div key={doc._id} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <HiOutlineDocumentText className="w-4 h-4 text-gray-500" />
                        <span className="text-sm">{doc.name}</span>
                        <span className="text-xs text-gray-400 bg-gray-200 px-2 py-0.5 rounded">{doc.type}</span>
                        <span className="text-xs text-gray-400">{new Date(doc.uploadedAt).toLocaleDateString('en-IN')}</span>
                      </div>
                      <a href={doc.url} target="_blank" rel="noreferrer" className="text-primary-600 text-xs hover:underline flex items-center gap-1">
                        <HiOutlineDownload className="w-3 h-3" /> Download
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

function ViewField({ label, value, capitalize }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`font-medium text-sm ${capitalize ? 'capitalize' : ''}`}>{value || '-'}</p>
    </div>
  )
}