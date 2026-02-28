import { useState, useEffect } from 'react'
import api from '../../utils/api'
import {
  HiOutlineIdentification, HiOutlineMail, HiOutlinePhone,
  HiOutlineLocationMarker, HiOutlineCalendar, HiOutlineBriefcase,
  HiOutlineOfficeBuilding, HiOutlineCreditCard, HiOutlineShieldCheck,
  HiOutlineUserGroup
} from 'react-icons/hi'

export default function MyProfile() {
  const [loading, setLoading] = useState(true)
  const [employee, setEmployee] = useState(null)

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/employee-self/profile')
      setEmployee(data)
    } catch (error) {
      console.error('Failed to fetch profile')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!employee) {
    return (
      <div className="text-center py-12">
        <HiOutlineIdentification className="w-16 h-16 mx-auto text-gray-300 mb-4" />
        <h2 className="text-xl font-semibold text-gray-600">Profile Not Found</h2>
        <p className="text-gray-500 mt-2">Your employee profile is not linked. Please contact HR.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Profile</h1>
          <p className="text-gray-500 mt-1">Your personal and employment details</p>
        </div>
      </div>

      {/* Profile Header Card */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-500 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center text-3xl font-bold">
            {employee.firstName?.charAt(0)}{employee.lastName?.charAt(0)}
          </div>
          <div>
            <h2 className="text-2xl font-bold">{employee.firstName} {employee.lastName}</h2>
            <p className="text-primary-100 mt-1">{employee.designation}</p>
            <div className="flex items-center gap-4 mt-2 text-primary-200 text-sm">
              <span>{employee.employeeCode}</span>
              <span>•</span>
              <span>{employee.department?.name}</span>
              <span>•</span>
              <span className="capitalize">{employee.status}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Information */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <HiOutlineIdentification className="w-5 h-5 text-primary-600" />
            Personal Information
          </h3>
          <div className="space-y-4">
            <InfoRow icon={HiOutlineMail} label="Email" value={employee.email} />
            <InfoRow icon={HiOutlinePhone} label="Phone" value={employee.phone} />
            <InfoRow icon={HiOutlineCalendar} label="Date of Birth" value={employee.dateOfBirth ? new Date(employee.dateOfBirth).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'N/A'} />
            <InfoRow icon={HiOutlineIdentification} label="Gender" value={employee.gender ? employee.gender.charAt(0).toUpperCase() + employee.gender.slice(1) : 'N/A'} />
            <InfoRow icon={HiOutlineLocationMarker} label="Address" value={employee.address ? `${employee.address.street || ''}, ${employee.address.city || ''}, ${employee.address.state || ''} - ${employee.address.pincode || ''}` : 'N/A'} />
          </div>
        </div>

        {/* Employment Details */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <HiOutlineBriefcase className="w-5 h-5 text-primary-600" />
            Employment Details
          </h3>
          <div className="space-y-4">
            <InfoRow icon={HiOutlineOfficeBuilding} label="Department" value={employee.department?.name || 'N/A'} />
            <InfoRow icon={HiOutlineBriefcase} label="Designation" value={employee.designation} />
            <InfoRow icon={HiOutlineIdentification} label="Employee Code" value={employee.employeeCode} />
            <InfoRow icon={HiOutlineCalendar} label="Joining Date" value={employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'N/A'} />
            <InfoRow icon={HiOutlineShieldCheck} label="Employment Type" value={employee.employmentType ? employee.employmentType.charAt(0).toUpperCase() + employee.employmentType.slice(1).replace('-', ' ') : 'N/A'} />
            <InfoRow icon={HiOutlineUserGroup} label="Reporting Manager" value={employee.reportingManager ? `${employee.reportingManager.firstName} ${employee.reportingManager.lastName}` : 'N/A'} />
            <InfoRow icon={HiOutlineBriefcase} label="Shift" value={employee.shift || 'General'} />
          </div>
        </div>

        {/* Bank Details */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <HiOutlineCreditCard className="w-5 h-5 text-primary-600" />
            Bank Details
          </h3>
          <div className="space-y-4">
            <InfoRow icon={HiOutlineCreditCard} label="Bank Name" value={employee.bankDetails?.bankName || 'N/A'} />
            <InfoRow icon={HiOutlineCreditCard} label="Account Number" value={employee.bankDetails?.accountNumber ? '••••' + employee.bankDetails.accountNumber.slice(-4) : 'N/A'} />
            <InfoRow icon={HiOutlineCreditCard} label="IFSC Code" value={employee.bankDetails?.ifscCode || 'N/A'} />
            <InfoRow icon={HiOutlineCreditCard} label="Branch" value={employee.bankDetails?.branch || 'N/A'} />
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <HiOutlinePhone className="w-5 h-5 text-red-600" />
            Emergency Contact
          </h3>
          <div className="space-y-4">
            <InfoRow icon={HiOutlineIdentification} label="Name" value={employee.emergencyContact?.name || 'N/A'} />
            <InfoRow icon={HiOutlineUserGroup} label="Relation" value={employee.emergencyContact?.relation || 'N/A'} />
            <InfoRow icon={HiOutlinePhone} label="Phone" value={employee.emergencyContact?.phone || 'N/A'} />
          </div>
        </div>

        {/* Leave Balance */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 lg:col-span-2">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <HiOutlineCalendar className="w-5 h-5 text-primary-600" />
            Leave Balance
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-blue-50 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-blue-700">{employee.leaveBalance?.casual || 0}</p>
              <p className="text-sm text-blue-600 mt-1">Casual Leave</p>
            </div>
            <div className="bg-green-50 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-green-700">{employee.leaveBalance?.sick || 0}</p>
              <p className="text-sm text-green-600 mt-1">Sick Leave</p>
            </div>
            <div className="bg-purple-50 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-purple-700">{employee.leaveBalance?.earned || 0}</p>
              <p className="text-sm text-purple-600 mt-1">Earned Leave</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-gray-700">{employee.leaveBalance?.unpaid || 0}</p>
              <p className="text-sm text-gray-600 mt-1">Unpaid Leave</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <Icon className="w-4 h-4 text-gray-400 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm font-medium text-gray-800 truncate">{value}</p>
      </div>
    </div>
  )
}
