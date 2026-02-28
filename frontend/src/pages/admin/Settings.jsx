import { useState, useEffect } from 'react'
import api from '../../utils/api'
import { toast } from 'react-hot-toast'
import {
  HiOutlineCog, HiOutlineOfficeBuilding, HiOutlineClock, HiOutlineCalendar,
  HiOutlineCurrencyRupee, HiOutlineBell, HiOutlinePlusCircle, HiOutlineTrash,
  HiOutlineSave, HiOutlinePencil, HiOutlinePlus
} from 'react-icons/hi'

const tabs = [
  { id: 'organization', name: 'Organization', icon: HiOutlineOfficeBuilding },
  { id: 'departments', name: 'Departments', icon: HiOutlineOfficeBuilding },
  { id: 'attendance', name: 'Attendance', icon: HiOutlineClock },
  { id: 'leave', name: 'Leave Policy', icon: HiOutlineCalendar },
  { id: 'payroll', name: 'Payroll', icon: HiOutlineCurrencyRupee },
  { id: 'notifications', name: 'Notifications', icon: HiOutlineBell },
  { id: 'holidays', name: 'Holidays', icon: HiOutlineCalendar },
]

const defaultSettings = {
  organization: {
    companyName: 'Vanavya Technologies Pvt Ltd',
    companyCode: 'VANA',
    address: 'Mumbai, Maharashtra',
    phone: '+91 22 1234 5678',
    email: 'hr@vanavya.com',
    website: 'www.vanavya.com',
    gstin: '27AABCU9603R1ZM',
    pan: 'AABCU9603R',
    pfNumber: 'MH/MUM/12345',
    esiNumber: 'MUM/12345678900000',
    financialYearStart: 4
  },
  attendance: {
    workingHoursPerDay: 8,
    lateMarkGrace: 15,
    halfDayHours: 4,
    overtimeAfterHours: 9,
    weeklyOffDays: ['sunday'],
    shiftStartTime: '09:00',
    shiftEndTime: '18:00'
  },
  leave: {
    casualLeavePerYear: 12,
    sickLeavePerYear: 12,
    earnedLeavePerYear: 15,
    maternityLeave: 182,
    paternityLeave: 15,
    carryForwardLimit: 30,
    encashmentAllowed: true,
    maxEncashmentDays: 15
  },
  payroll: {
    pfEmployeePercent: 12,
    pfEmployerPercent: 12,
    pfWageLimit: 15000,
    esiEmployeePercent: 0.75,
    esiEmployerPercent: 3.25,
    esiWageLimit: 21000,
    ptEnabled: true,
    tdsEnabled: true,
    paymentDate: 28
  },
  notifications: {
    leaveApproval: true,
    attendanceReminder: true,
    payslipGenerated: true,
    birthdayReminder: true,
    probationEnd: true,
    contractExpiry: true
  }
}

export default function Settings() {
  const [activeTab, setActiveTab] = useState('organization')
  const [settings, setSettings] = useState(defaultSettings)
  const [holidays, setHolidays] = useState([])
  const [newHoliday, setNewHoliday] = useState({ name: '', date: '', type: 'public' })
  const [departments, setDepartments] = useState([])
  const [newDepartment, setNewDepartment] = useState({ name: '', code: '', head: '', description: '' })
  const [editingDept, setEditingDept] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchSettings()
    fetchHolidays()
    fetchDepartments()
  }, [])

  const fetchSettings = async () => {
    try {
      const { data } = await api.get('/settings')
      if (data) {
        setSettings({
          organization: { ...defaultSettings.organization, ...data.organization },
          attendance: { ...defaultSettings.attendance, ...data.attendance },
          leave: { ...defaultSettings.leave, ...data.leave },
          payroll: { ...defaultSettings.payroll, ...data.payroll },
          notifications: { ...defaultSettings.notifications, ...data.notifications }
        })
      }
    } catch (error) {
      // Use defaults
    }
  }

  const fetchHolidays = async () => {
    try {
      const { data } = await api.get('/settings/holidays', {
        params: { year: new Date().getFullYear() }
      })
      setHolidays(data || [])
    } catch (error) {
      // Keep empty
      setHolidays([])
    }
  }

  const fetchDepartments = async () => {
    try {
      const { data } = await api.get('/departments')
      setDepartments(data || [])
    } catch (error) {
      setDepartments([])
    }
  }

  const addDepartment = async () => {
    if (!newDepartment.name || !newDepartment.code) {
      toast.error('Please fill department name and code')
      return
    }
    try {
      // Only send name, code, description - head requires Employee ObjectId
      const payload = {
        name: newDepartment.name,
        code: newDepartment.code,
        description: newDepartment.description
      }
      const { data } = await api.post('/departments', payload)
      setDepartments([...departments, data])
      setNewDepartment({ name: '', code: '', head: '', description: '' })
      toast.success('Department added successfully')
    } catch (error) {
      // Error already handled by interceptor
      console.error('Add department error:', error)
    }
  }

  const updateDepartment = async () => {
    if (!editingDept) return
    try {
      // Only send name, code, description - head requires Employee ObjectId
      const payload = {
        name: editingDept.name,
        code: editingDept.code,
        description: editingDept.description
      }
      const { data } = await api.put(`/departments/${editingDept._id}`, payload)
      setDepartments(departments.map(d => d._id === editingDept._id ? data : d))
      setEditingDept(null)
      toast.success('Department updated successfully')
    } catch (error) {
      console.error('Update department error:', error)
    }
  }

  const deleteDepartment = async (id) => {
    if (!confirm('Are you sure you want to delete this department?')) return
    try {
      await api.delete(`/departments/${id}`)
      setDepartments(departments.filter(d => d._id !== id))
      toast.success('Department deleted')
    } catch (error) {
      console.error('Delete department error:', error)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const endpoints = {
        organization: '/settings/organization',
        attendance: '/settings/attendance',
        leave: '/settings/leave',
        payroll: '/settings/payroll',
        notifications: '/settings/notifications'
      }
      
      await api.put(endpoints[activeTab], settings[activeTab])
      toast.success('Settings saved successfully')
    } catch (error) {
      console.error('Save settings error:', error)
    }
    setSaving(false)
  }

  const addHoliday = async () => {
    if (!newHoliday.name || !newHoliday.date) {
      toast.error('Please fill all fields')
      return
    }
    try {
      const { data } = await api.post('/settings/holidays', newHoliday)
      setHolidays([...holidays, data.holiday || data])
      setNewHoliday({ name: '', date: '', type: 'public' })
      toast.success('Holiday added')
    } catch (error) {
      console.error('Add holiday error:', error)
    }
  }

  const deleteHoliday = async (id) => {
    try {
      await api.delete(`/settings/holidays/${id}`)
      setHolidays(holidays.filter(h => h._id !== id))
      toast.success('Holiday deleted')
    } catch (error) {
      console.error('Delete holiday error:', error)
    }
  }

  const updateField = (section, field, value) => {
    setSettings({
      ...settings,
      [section]: {
        ...settings[section],
        [field]: value
      }
    })
  }

  const renderOrganization = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Company Name</label>
          <input type="text" className="input" value={settings.organization.companyName} onChange={(e) => updateField('organization', 'companyName', e.target.value)} />
        </div>
        <div>
          <label className="label">Company Code</label>
          <input type="text" className="input" value={settings.organization.companyCode} onChange={(e) => updateField('organization', 'companyCode', e.target.value)} />
        </div>
        <div className="col-span-2">
          <label className="label">Address</label>
          <input type="text" className="input" value={settings.organization.address} onChange={(e) => updateField('organization', 'address', e.target.value)} />
        </div>
        <div>
          <label className="label">Phone</label>
          <input type="tel" className="input" value={settings.organization.phone} onChange={(e) => updateField('organization', 'phone', e.target.value)} />
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" className="input" value={settings.organization.email} onChange={(e) => updateField('organization', 'email', e.target.value)} />
        </div>
        <div>
          <label className="label">Website</label>
          <input type="text" className="input" value={settings.organization.website} onChange={(e) => updateField('organization', 'website', e.target.value)} />
        </div>
        <div>
          <label className="label">Financial Year Start (Month)</label>
          <select className="input" value={settings.organization.financialYearStart} onChange={(e) => updateField('organization', 'financialYearStart', parseInt(e.target.value))}>
            {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
              <option key={i} value={i + 1}>{m}</option>
            ))}
          </select>
        </div>
      </div>
      
      <h3 className="font-semibold text-gray-700 border-t pt-4">Statutory Details</h3>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">GSTIN</label>
          <input type="text" className="input" value={settings.organization.gstin} onChange={(e) => updateField('organization', 'gstin', e.target.value)} />
        </div>
        <div>
          <label className="label">PAN</label>
          <input type="text" className="input" value={settings.organization.pan} onChange={(e) => updateField('organization', 'pan', e.target.value)} />
        </div>
        <div>
          <label className="label">PF Number</label>
          <input type="text" className="input" value={settings.organization.pfNumber} onChange={(e) => updateField('organization', 'pfNumber', e.target.value)} />
        </div>
        <div>
          <label className="label">ESI Number</label>
          <input type="text" className="input" value={settings.organization.esiNumber} onChange={(e) => updateField('organization', 'esiNumber', e.target.value)} />
        </div>
      </div>
    </div>
  )

  const renderDepartments = () => (
    <div className="space-y-6">
      {/* Add Department Form */}
      <div className="bg-gray-50 p-4 rounded-xl">
        <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <HiOutlinePlus className="w-5 h-5" />
          Add New Department
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Department Name *</label>
            <input 
              type="text" 
              className="input bg-white" 
              placeholder="e.g. Engineering"
              value={newDepartment.name} 
              onChange={(e) => setNewDepartment({ ...newDepartment, name: e.target.value })} 
            />
          </div>
          <div>
            <label className="label">Department Code *</label>
            <input 
              type="text" 
              className="input bg-white" 
              placeholder="e.g. ENG"
              value={newDepartment.code} 
              onChange={(e) => setNewDepartment({ ...newDepartment, code: e.target.value.toUpperCase() })} 
            />
          </div>
          <div>
            <label className="label">Department Head</label>
            <input 
              type="text" 
              className="input bg-white" 
              placeholder="Head name"
              value={newDepartment.head} 
              onChange={(e) => setNewDepartment({ ...newDepartment, head: e.target.value })} 
            />
          </div>
          <div>
            <label className="label">Description</label>
            <input 
              type="text" 
              className="input bg-white" 
              placeholder="Department description"
              value={newDepartment.description} 
              onChange={(e) => setNewDepartment({ ...newDepartment, description: e.target.value })} 
            />
          </div>
        </div>
        <button onClick={addDepartment} className="btn btn-primary mt-4">
          <HiOutlinePlusCircle className="w-5 h-5" />
          Add Department
        </button>
      </div>

      {/* Departments List */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Department</th>
              <th>Code</th>
              <th>Head</th>
              <th>Employees</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {departments.map((dept) => (
              <tr key={dept._id}>
                {editingDept?._id === dept._id ? (
                  <>
                    <td>
                      <input 
                        type="text" 
                        className="input py-1" 
                        value={editingDept.name}
                        onChange={(e) => setEditingDept({ ...editingDept, name: e.target.value })}
                      />
                    </td>
                    <td>
                      <input 
                        type="text" 
                        className="input py-1 w-20" 
                        value={editingDept.code}
                        onChange={(e) => setEditingDept({ ...editingDept, code: e.target.value.toUpperCase() })}
                      />
                    </td>
                    <td>
                      <input 
                        type="text" 
                        className="input py-1" 
                        value={editingDept.head || ''}
                        onChange={(e) => setEditingDept({ ...editingDept, head: e.target.value })}
                      />
                    </td>
                    <td>{dept.employeeCount || 0}</td>
                    <td>
                      <input 
                        type="text" 
                        className="input py-1" 
                        value={editingDept.description || ''}
                        onChange={(e) => setEditingDept({ ...editingDept, description: e.target.value })}
                      />
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button onClick={updateDepartment} className="btn btn-primary py-1 px-3 text-sm">
                          Save
                        </button>
                        <button onClick={() => setEditingDept(null)} className="btn btn-secondary py-1 px-3 text-sm">
                          Cancel
                        </button>
                      </div>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="font-medium">{dept.name}</td>
                    <td><span className="px-2 py-1 bg-gray-100 rounded text-sm font-mono">{dept.code}</span></td>
                    <td>{dept.head || '-'}</td>
                    <td>
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                        {dept.employeeCount || 0}
                      </span>
                    </td>
                    <td className="text-gray-500 text-sm">{dept.description || '-'}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button onClick={() => setEditingDept(dept)} className="p-2 hover:bg-blue-50 rounded-lg text-blue-600">
                          <HiOutlinePencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => deleteDepartment(dept._id)} className="p-2 hover:bg-red-50 rounded-lg text-red-600">
                          <HiOutlineTrash className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </>
                )}
              </tr>
            ))}
            {departments.length === 0 && (
              <tr>
                <td colSpan="6" className="text-center text-gray-500 py-8">No departments configured. Add your first department above.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )

  const renderAttendance = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Working Hours Per Day</label>
          <input type="number" className="input" value={settings.attendance.workingHoursPerDay} onChange={(e) => updateField('attendance', 'workingHoursPerDay', parseInt(e.target.value))} />
        </div>
        <div>
          <label className="label">Late Mark Grace (minutes)</label>
          <input type="number" className="input" value={settings.attendance.lateMarkGrace} onChange={(e) => updateField('attendance', 'lateMarkGrace', parseInt(e.target.value))} />
        </div>
        <div>
          <label className="label">Half Day Hours</label>
          <input type="number" className="input" value={settings.attendance.halfDayHours} onChange={(e) => updateField('attendance', 'halfDayHours', parseInt(e.target.value))} />
        </div>
        <div>
          <label className="label">Overtime After (hours)</label>
          <input type="number" className="input" value={settings.attendance.overtimeAfterHours} onChange={(e) => updateField('attendance', 'overtimeAfterHours', parseInt(e.target.value))} />
        </div>
        <div>
          <label className="label">Shift Start Time</label>
          <input type="time" className="input" value={settings.attendance.shiftStartTime} onChange={(e) => updateField('attendance', 'shiftStartTime', e.target.value)} />
        </div>
        <div>
          <label className="label">Shift End Time</label>
          <input type="time" className="input" value={settings.attendance.shiftEndTime} onChange={(e) => updateField('attendance', 'shiftEndTime', e.target.value)} />
        </div>
      </div>
      
      <div>
        <label className="label">Weekly Off Days</label>
        <div className="flex flex-wrap gap-2 mt-2">
          {['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].map(day => (
            <label key={day} className="inline-flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100">
              <input
                type="checkbox"
                className="w-4 h-4 rounded text-primary-600"
                checked={settings.attendance.weeklyOffDays.includes(day)}
                onChange={(e) => {
                  const days = e.target.checked
                    ? [...settings.attendance.weeklyOffDays, day]
                    : settings.attendance.weeklyOffDays.filter(d => d !== day)
                  updateField('attendance', 'weeklyOffDays', days)
                }}
              />
              <span className="capitalize">{day}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  )

  const renderLeave = () => (
    <div className="space-y-6">
      <h3 className="font-semibold text-gray-700">Annual Leave Quota</h3>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="label">Casual Leave</label>
          <input type="number" className="input" value={settings.leave.casualLeavePerYear} onChange={(e) => updateField('leave', 'casualLeavePerYear', parseInt(e.target.value))} />
        </div>
        <div>
          <label className="label">Sick Leave</label>
          <input type="number" className="input" value={settings.leave.sickLeavePerYear} onChange={(e) => updateField('leave', 'sickLeavePerYear', parseInt(e.target.value))} />
        </div>
        <div>
          <label className="label">Earned Leave</label>
          <input type="number" className="input" value={settings.leave.earnedLeavePerYear} onChange={(e) => updateField('leave', 'earnedLeavePerYear', parseInt(e.target.value))} />
        </div>
      </div>
      
      <h3 className="font-semibold text-gray-700 border-t pt-4">Special Leave</h3>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Maternity Leave (days)</label>
          <input type="number" className="input" value={settings.leave.maternityLeave} onChange={(e) => updateField('leave', 'maternityLeave', parseInt(e.target.value))} />
        </div>
        <div>
          <label className="label">Paternity Leave (days)</label>
          <input type="number" className="input" value={settings.leave.paternityLeave} onChange={(e) => updateField('leave', 'paternityLeave', parseInt(e.target.value))} />
        </div>
      </div>
      
      <h3 className="font-semibold text-gray-700 border-t pt-4">Carry Forward & Encashment</h3>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="label">Carry Forward Limit</label>
          <input type="number" className="input" value={settings.leave.carryForwardLimit} onChange={(e) => updateField('leave', 'carryForwardLimit', parseInt(e.target.value))} />
        </div>
        <div>
          <label className="label">Encashment Allowed</label>
          <select className="input" value={settings.leave.encashmentAllowed ? 'yes' : 'no'} onChange={(e) => updateField('leave', 'encashmentAllowed', e.target.value === 'yes')}>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>
        <div>
          <label className="label">Max Encashment Days</label>
          <input type="number" className="input" value={settings.leave.maxEncashmentDays} onChange={(e) => updateField('leave', 'maxEncashmentDays', parseInt(e.target.value))} disabled={!settings.leave.encashmentAllowed} />
        </div>
      </div>
    </div>
  )

  const renderPayroll = () => (
    <div className="space-y-6">
      <h3 className="font-semibold text-gray-700">Provident Fund (PF)</h3>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="label">Employee Contribution (%)</label>
          <input type="number" step="0.01" className="input" value={settings.payroll.pfEmployeePercent} onChange={(e) => updateField('payroll', 'pfEmployeePercent', parseFloat(e.target.value))} />
        </div>
        <div>
          <label className="label">Employer Contribution (%)</label>
          <input type="number" step="0.01" className="input" value={settings.payroll.pfEmployerPercent} onChange={(e) => updateField('payroll', 'pfEmployerPercent', parseFloat(e.target.value))} />
        </div>
        <div>
          <label className="label">PF Wage Limit (₹)</label>
          <input type="number" className="input" value={settings.payroll.pfWageLimit} onChange={(e) => updateField('payroll', 'pfWageLimit', parseInt(e.target.value))} />
        </div>
      </div>
      
      <h3 className="font-semibold text-gray-700 border-t pt-4">ESI</h3>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="label">Employee Contribution (%)</label>
          <input type="number" step="0.01" className="input" value={settings.payroll.esiEmployeePercent} onChange={(e) => updateField('payroll', 'esiEmployeePercent', parseFloat(e.target.value))} />
        </div>
        <div>
          <label className="label">Employer Contribution (%)</label>
          <input type="number" step="0.01" className="input" value={settings.payroll.esiEmployerPercent} onChange={(e) => updateField('payroll', 'esiEmployerPercent', parseFloat(e.target.value))} />
        </div>
        <div>
          <label className="label">ESI Wage Limit (₹)</label>
          <input type="number" className="input" value={settings.payroll.esiWageLimit} onChange={(e) => updateField('payroll', 'esiWageLimit', parseInt(e.target.value))} />
        </div>
      </div>
      
      <h3 className="font-semibold text-gray-700 border-t pt-4">Other Settings</h3>
      <div className="grid grid-cols-3 gap-4">
        <div className="flex items-center gap-2">
          <input type="checkbox" className="w-4 h-4 rounded text-primary-600" checked={settings.payroll.ptEnabled} onChange={(e) => updateField('payroll', 'ptEnabled', e.target.checked)} />
          <label className="label mb-0">Professional Tax Enabled</label>
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" className="w-4 h-4 rounded text-primary-600" checked={settings.payroll.tdsEnabled} onChange={(e) => updateField('payroll', 'tdsEnabled', e.target.checked)} />
          <label className="label mb-0">TDS Enabled</label>
        </div>
        <div>
          <label className="label">Payment Date</label>
          <input type="number" min="1" max="28" className="input" value={settings.payroll.paymentDate} onChange={(e) => updateField('payroll', 'paymentDate', parseInt(e.target.value))} />
        </div>
      </div>
    </div>
  )

  const renderNotifications = () => (
    <div className="space-y-4">
      <p className="text-gray-600 mb-4">Configure email notifications for various HR events</p>
      {[
        { key: 'leaveApproval', label: 'Leave Approval/Rejection', desc: 'Notify employees when their leave is approved or rejected' },
        { key: 'attendanceReminder', label: 'Attendance Reminder', desc: 'Daily reminder to mark attendance' },
        { key: 'payslipGenerated', label: 'Payslip Generated', desc: 'Notify when monthly payslip is generated' },
        { key: 'birthdayReminder', label: 'Birthday Reminder', desc: 'HR notification for employee birthdays' },
        { key: 'probationEnd', label: 'Probation End Reminder', desc: 'Reminder before employee probation period ends' },
        { key: 'contractExpiry', label: 'Contract Expiry', desc: 'Alert before contract employee\'s contract expires' }
      ].map(item => (
        <div key={item.key} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
          <div>
            <p className="font-medium text-gray-800">{item.label}</p>
            <p className="text-sm text-gray-500">{item.desc}</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={settings.notifications[item.key]}
              onChange={(e) => updateField('notifications', item.key, e.target.checked)}
            />
            <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
          </label>
        </div>
      ))}
    </div>
  )

  const renderHolidays = () => (
    <div className="space-y-6">
      {/* Add new holiday */}
      <div className="bg-gray-50 p-4 rounded-xl">
        <h3 className="font-semibold text-gray-700 mb-4">Add New Holiday</h3>
        <div className="flex gap-4">
          <input
            type="text"
            className="input flex-1"
            placeholder="Holiday name"
            value={newHoliday.name}
            onChange={(e) => setNewHoliday({...newHoliday, name: e.target.value})}
          />
          <input
            type="date"
            className="input"
            value={newHoliday.date}
            onChange={(e) => setNewHoliday({...newHoliday, date: e.target.value})}
          />
          <select
            className="input"
            value={newHoliday.type}
            onChange={(e) => setNewHoliday({...newHoliday, type: e.target.value})}
          >
            <option value="national">National</option>
            <option value="public">Public</option>
            <option value="optional">Optional</option>
          </select>
          <button onClick={addHoliday} className="btn btn-primary">
            <HiOutlinePlusCircle className="w-5 h-5" />
            Add
          </button>
        </div>
      </div>

      {/* Holiday list */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Holiday Name</th>
              <th>Date</th>
              <th>Day</th>
              <th>Type</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {holidays.sort((a, b) => new Date(a.date) - new Date(b.date)).map((holiday) => (
              <tr key={holiday._id}>
                <td className="font-medium">{holiday.name}</td>
                <td>{new Date(holiday.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                <td>{new Date(holiday.date).toLocaleDateString('en-IN', { weekday: 'long' })}</td>
                <td>
                  <span className={`badge ${holiday.type === 'national' ? 'badge-success' : holiday.type === 'public' ? 'badge-info' : 'badge-warning'}`}>
                    {holiday.type}
                  </span>
                </td>
                <td>
                  <button onClick={() => deleteHoliday(holiday._id)} className="text-red-500 hover:text-red-700">
                    <HiOutlineTrash className="w-5 h-5" />
                  </button>
                </td>
              </tr>
            ))}
            {holidays.length === 0 && (
              <tr>
                <td colSpan="5" className="text-center text-gray-500 py-8">No holidays configured</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )

  const renderContent = () => {
    switch (activeTab) {
      case 'organization': return renderOrganization()
      case 'departments': return renderDepartments()
      case 'attendance': return renderAttendance()
      case 'leave': return renderLeave()
      case 'payroll': return renderPayroll()
      case 'notifications': return renderNotifications()
      case 'holidays': return renderHolidays()
      default: return null
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Settings</h1>
          <p className="text-gray-500">Configure organization and HR policies</p>
        </div>
        {activeTab !== 'holidays' && activeTab !== 'departments' && (
          <button onClick={handleSave} className="btn btn-primary" disabled={saving}>
            <HiOutlineSave className="w-5 h-5" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        )}
      </div>

      <div className="flex gap-6">
        {/* Sidebar tabs */}
        <div className="w-64 flex-shrink-0">
          <div className="bg-white rounded-xl shadow-sm p-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                  activeTab === tab.id
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'text-primary-600' : 'text-gray-400'}`} />
                <span className="font-medium">{tab.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1">
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-800 mb-6 pb-4 border-b">
              {tabs.find(t => t.id === activeTab)?.name} Settings
            </h2>
            {renderContent()}
          </div>
        </div>
      </div>
    </div>
  )
}
