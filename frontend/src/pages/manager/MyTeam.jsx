import { useState, useEffect } from 'react'
import api from '../../utils/api'
import { 
  HiOutlineUsers, HiOutlineSearch, HiOutlineMail, HiOutlinePhone,
  HiOutlineCalendar, HiOutlineClipboardCheck, HiOutlineClock,
  HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineExclamation,
  HiOutlineChevronDown, HiOutlineChevronUp, HiOutlineIdentification
} from 'react-icons/hi'

export default function MyTeam() {
  const [teamMembers, setTeamMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedMember, setExpandedMember] = useState(null)
  const [memberProfile, setMemberProfile] = useState(null)
  const [loadingProfile, setLoadingProfile] = useState(false)

  useEffect(() => {
    fetchTeam()
  }, [])

  const fetchTeam = async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/manager/team')
      setTeamMembers(data)
      setError(null)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load team')
    } finally {
      setLoading(false)
    }
  }

  const viewMemberProfile = async (memberId) => {
    if (expandedMember === memberId) {
      setExpandedMember(null)
      setMemberProfile(null)
      return
    }
    try {
      setLoadingProfile(true)
      setExpandedMember(memberId)
      const { data } = await api.get(`/manager/team/${memberId}`)
      setMemberProfile(data)
    } catch (err) {
      console.error('Failed to load profile', err)
    } finally {
      setLoadingProfile(false)
    }
  }

  const filtered = teamMembers.filter(m =>
    `${m.firstName} ${m.lastName} ${m.employeeCode} ${m.designation}`.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-700'
      case 'probation': return 'bg-yellow-100 text-yellow-700'
      case 'on-notice': return 'bg-orange-100 text-orange-700'
      case 'exited': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getAttendanceStatus = (att) => {
    if (!att) return { label: 'Not Marked', color: 'bg-gray-100 text-gray-500' }
    switch (att.status) {
      case 'present': return { label: 'Present', color: 'bg-green-100 text-green-700' }
      case 'late': return { label: 'Late', color: 'bg-yellow-100 text-yellow-700' }
      case 'absent': return { label: 'Absent', color: 'bg-red-100 text-red-700' }
      case 'on-leave': return { label: 'On Leave', color: 'bg-purple-100 text-purple-700' }
      case 'wfh': return { label: 'WFH', color: 'bg-blue-100 text-blue-700' }
      case 'half-day': return { label: 'Half Day', color: 'bg-orange-100 text-orange-700' }
      default: return { label: att.status, color: 'bg-gray-100 text-gray-700' }
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
        <HiOutlineExclamation className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-red-800 mb-2">Error</h3>
        <p className="text-red-600">{error}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Team</h1>
          <p className="text-gray-500">{teamMembers.length} team member{teamMembers.length !== 1 ? 's' : ''} reporting to you</p>
        </div>
        <div className="relative">
          <HiOutlineSearch className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search team members..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl w-64 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
              <HiOutlineUsers className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{teamMembers.length}</p>
              <p className="text-xs text-gray-500">Total Members</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
              <HiOutlineCheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-green-600">{teamMembers.filter(m => m.status === 'active').length}</p>
              <p className="text-xs text-gray-500">Active</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
              <HiOutlineClipboardCheck className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-green-600">
                {teamMembers.filter(m => m.todayAttendance && ['present', 'late'].includes(m.todayAttendance.status)).length}
              </p>
              <p className="text-xs text-gray-500">Present Today</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center">
              <HiOutlineCalendar className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-yellow-600">
                {teamMembers.reduce((sum, m) => sum + (m.pendingLeaves || 0), 0)}
              </p>
              <p className="text-xs text-gray-500">Pending Leaves</p>
            </div>
          </div>
        </div>
      </div>

      {/* Team List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <HiOutlineUsers className="w-12 h-12 mx-auto mb-3" />
            <p>{searchTerm ? 'No matching team members' : 'No team members found'}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map(member => {
              const attStatus = getAttendanceStatus(member.todayAttendance)
              const isExpanded = expandedMember === member._id

              return (
                <div key={member._id}>
                  <div 
                    className={`p-5 hover:bg-gray-50 transition-colors cursor-pointer ${isExpanded ? 'bg-gray-50' : ''}`}
                    onClick={() => viewMemberProfile(member._id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-md">
                          <span className="text-lg font-bold text-white">
                            {member.firstName?.charAt(0)}{member.lastName?.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-800">{member.firstName} {member.lastName}</h3>
                          <p className="text-sm text-gray-500">{member.designation} • {member.department?.name}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{member.employeeCode}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-2.5 py-1 text-xs font-medium rounded-lg ${attStatus.color}`}>
                          {attStatus.label}
                        </span>
                        <span className={`px-2.5 py-1 text-xs font-medium rounded-lg ${getStatusColor(member.status)}`}>
                          {member.status}
                        </span>
                        {member.pendingLeaves > 0 && (
                          <span className="px-2 py-0.5 text-xs font-bold bg-red-100 text-red-600 rounded-full">
                            {member.pendingLeaves} leave{member.pendingLeaves > 1 ? 's' : ''}
                          </span>
                        )}
                        {isExpanded ? (
                          <HiOutlineChevronUp className="w-5 h-5 text-gray-400" />
                        ) : (
                          <HiOutlineChevronDown className="w-5 h-5 text-gray-400" />
                        )}
                      </div>
                    </div>

                    {/* Quick info row */}
                    <div className="flex items-center gap-6 mt-3 ml-16">
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <HiOutlineMail className="w-3.5 h-3.5" />
                        {member.email}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <HiOutlinePhone className="w-3.5 h-3.5" />
                        {member.phone}
                      </div>
                      {member.todayAttendance?.checkIn && (
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <HiOutlineClock className="w-3.5 h-3.5" />
                          In: {new Date(member.todayAttendance.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          {member.todayAttendance.checkOut && (
                            <> | Out: {new Date(member.todayAttendance.checkOut).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Expanded Profile */}
                  {isExpanded && (
                    <div className="px-5 pb-5 bg-gray-50 border-t border-gray-100">
                      {loadingProfile ? (
                        <div className="flex items-center justify-center py-8">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                        </div>
                      ) : memberProfile ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                          {/* Personal */}
                          <div className="bg-white rounded-xl p-4 border border-gray-100">
                            <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                              <HiOutlineIdentification className="w-4 h-4" /> Personal Info
                            </h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-500">Gender</span>
                                <span className="text-gray-800 capitalize">{memberProfile.gender || '-'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">DOB</span>
                                <span className="text-gray-800">{memberProfile.dateOfBirth ? new Date(memberProfile.dateOfBirth).toLocaleDateString('en-IN') : '-'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Phone</span>
                                <span className="text-gray-800">{memberProfile.phone}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">City</span>
                                <span className="text-gray-800">{memberProfile.address?.city || '-'}</span>
                              </div>
                            </div>
                          </div>

                          {/* Employment */}
                          <div className="bg-white rounded-xl p-4 border border-gray-100">
                            <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                              <HiOutlineClipboardCheck className="w-4 h-4" /> Employment
                            </h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-500">Joining</span>
                                <span className="text-gray-800">{new Date(memberProfile.joiningDate).toLocaleDateString('en-IN')}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Type</span>
                                <span className="text-gray-800 capitalize">{memberProfile.employmentType || '-'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Shift</span>
                                <span className="text-gray-800">{memberProfile.shift || '-'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Grade</span>
                                <span className="text-gray-800">{memberProfile.grade || '-'}</span>
                              </div>
                            </div>
                          </div>

                          {/* Leave Balance */}
                          <div className="bg-white rounded-xl p-4 border border-gray-100">
                            <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                              <HiOutlineCalendar className="w-4 h-4" /> Leave Balance
                            </h4>
                            <div className="space-y-2 text-sm">
                              {memberProfile.leaveBalance && Object.entries(memberProfile.leaveBalance).map(([type, balance]) => (
                                <div key={type} className="flex justify-between">
                                  <span className="text-gray-500 capitalize">{type}</span>
                                  <span className="text-gray-800 font-medium">{balance}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
