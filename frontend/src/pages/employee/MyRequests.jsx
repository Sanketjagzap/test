import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import Modal from '../../components/Modal'
import {
  HiOutlinePlus, HiOutlineHome, HiOutlineClipboardCheck,
  HiOutlineDocumentText, HiOutlineX, HiOutlineFilter
} from 'react-icons/hi'

const typeLabels = { wfh: 'Work From Home', 'attendance-correction': 'Attendance Correction', document: 'Document Request' }
const typeColors = { wfh: 'bg-blue-100 text-blue-700', 'attendance-correction': 'bg-amber-100 text-amber-700', document: 'bg-violet-100 text-violet-700' }
const statusBadge = { pending: 'badge-warning', approved: 'badge-success', rejected: 'badge-danger' }

const docTypeOptions = [
  { value: 'experience-letter', label: 'Experience Letter' },
  { value: 'employment-certificate', label: 'Employment Certificate' },
  { value: 'salary-certificate', label: 'Salary Certificate' },
  { value: 'bonafide-letter', label: 'Bonafide Letter' },
  { value: 'noc', label: 'NOC (No Objection Certificate)' },
  { value: 'other', label: 'Other' }
]

export default function MyRequests() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [requestType, setRequestType] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  // WFH form
  const [wfhDate, setWfhDate] = useState('')
  const [wfhEndDate, setWfhEndDate] = useState('')
  const [wfhReason, setWfhReason] = useState('')

  // Attendance correction form
  const [correctionDate, setCorrectionDate] = useState('')
  const [correctClockIn, setCorrectClockIn] = useState('')
  const [correctClockOut, setCorrectClockOut] = useState('')
  const [correctionReason, setCorrectionReason] = useState('')

  // Document request form
  const [documentType, setDocumentType] = useState('experience-letter')
  const [documentDescription, setDocumentDescription] = useState('')

  const [remarks, setRemarks] = useState('')

  useEffect(() => { fetchRequests() }, [filterType, filterStatus])

  const fetchRequests = async () => {
    try {
      let url = '/employee-self/requests?'
      if (filterType) url += `type=${filterType}&`
      if (filterStatus) url += `status=${filterStatus}&`
      const { data } = await api.get(url)
      setRequests(data || [])
    } catch { setRequests([]) }
    setLoading(false)
  }

  const resetForm = () => {
    setRequestType(''); setWfhDate(''); setWfhEndDate(''); setWfhReason('')
    setCorrectionDate(''); setCorrectClockIn(''); setCorrectClockOut(''); setCorrectionReason('')
    setDocumentType('experience-letter'); setDocumentDescription(''); setRemarks('')
  }

  const openNewRequest = (type) => {
    resetForm()
    setRequestType(type)
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    let body = { type: requestType, remarks }

    if (requestType === 'wfh') {
      if (!wfhDate) { toast.error('Select WFH date'); return }
      body.wfhDate = wfhDate
      body.wfhEndDate = wfhEndDate || wfhDate
      body.wfhReason = wfhReason
    } else if (requestType === 'attendance-correction') {
      if (!correctionDate) { toast.error('Select correction date'); return }
      if (!correctClockIn && !correctClockOut) { toast.error('Enter correct time'); return }
      body.correctionDate = correctionDate
      body.correctClockIn = correctClockIn
      body.correctClockOut = correctClockOut
      body.correctionReason = correctionReason
    } else if (requestType === 'document') {
      if (!documentType) { toast.error('Select document type'); return }
      body.documentType = documentType
      body.documentDescription = documentDescription
    }

    try {
      await api.post('/employee-self/requests', body)
      toast.success('Request submitted successfully')
      setShowModal(false); resetForm(); fetchRequests()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit')
    }
  }

  const handleCancel = async (id) => {
    if (!confirm('Cancel this request?')) return
    try {
      await api.put(`/employee-self/requests/${id}/cancel`)
      toast.success('Request cancelled')
      fetchRequests()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const pendingCount = requests.filter(r => r.status === 'pending').length
  const approvedCount = requests.filter(r => r.status === 'approved').length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Requests</h1>
          <p className="text-gray-500 mt-1">WFH, Attendance Correction & Document Requests</p>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button onClick={() => openNewRequest('wfh')}
          className="card p-5 text-left hover:shadow-lg transition-shadow border-2 border-transparent hover:border-blue-200 group">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center group-hover:bg-blue-200 transition-colors">
              <HiOutlineHome className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">Work From Home</h3>
              <p className="text-xs text-gray-500">Request WFH for a day or period</p>
            </div>
          </div>
        </button>

        <button onClick={() => openNewRequest('attendance-correction')}
          className="card p-5 text-left hover:shadow-lg transition-shadow border-2 border-transparent hover:border-amber-200 group">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center group-hover:bg-amber-200 transition-colors">
              <HiOutlineClipboardCheck className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">Attendance Correction</h3>
              <p className="text-xs text-gray-500">Correct clock-in/ clock-out time</p>
            </div>
          </div>
        </button>

        <button onClick={() => openNewRequest('document')}
          className="card p-5 text-left hover:shadow-lg transition-shadow border-2 border-transparent hover:border-violet-200 group">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-violet-100 rounded-xl flex items-center justify-center group-hover:bg-violet-200 transition-colors">
              <HiOutlineDocumentText className="w-6 h-6 text-violet-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">Document Request</h3>
              <p className="text-xs text-gray-500">Request letters & certificates</p>
            </div>
          </div>
        </button>
      </div>

      {/* Stats row */}
      <div className="flex gap-4 text-sm">
        <div className="bg-gray-50 px-4 py-2 rounded-lg">Total: <span className="font-bold">{requests.length}</span></div>
        <div className="bg-yellow-50 px-4 py-2 rounded-lg text-yellow-700">Pending: <span className="font-bold">{pendingCount}</span></div>
        <div className="bg-green-50 px-4 py-2 rounded-lg text-green-700">Approved: <span className="font-bold">{approvedCount}</span></div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-col sm:flex-row gap-4">
        <select value={filterType} onChange={e => setFilterType(e.target.value)} className="input w-auto">
          <option value="">All Types</option>
          <option value="wfh">WFH</option>
          <option value="attendance-correction">Attendance Correction</option>
          <option value="document">Document</option>
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input w-auto">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Requests List */}
      <div className="space-y-3">
        {requests.length > 0 ? requests.map(req => (
          <div key={req._id} className="card p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeColors[req.type]}`}>
                    {typeLabels[req.type]}
                  </span>
                  <span className={`${statusBadge[req.status]}`}>{req.status}</span>
                  <span className="text-xs text-gray-400">{new Date(req.createdAt).toLocaleDateString('en-IN')}</span>
                </div>

                {/* WFH details */}
                {req.type === 'wfh' && (
                  <div className="mt-2 text-sm text-gray-600">
                    <p><span className="font-medium">Date:</span> {new Date(req.wfhDate).toLocaleDateString('en-IN')}
                      {req.wfhEndDate && req.wfhEndDate !== req.wfhDate && ` — ${new Date(req.wfhEndDate).toLocaleDateString('en-IN')}`}
                    </p>
                    {req.wfhReason && <p><span className="font-medium">Reason:</span> {req.wfhReason}</p>}
                  </div>
                )}

                {/* Attendance Correction details */}
                {req.type === 'attendance-correction' && (
                  <div className="mt-2 text-sm text-gray-600">
                    <p><span className="font-medium">Date:</span> {new Date(req.correctionDate).toLocaleDateString('en-IN')}</p>
                    <p>
                      <span className="font-medium">Correct Time:</span>{' '}
                      {req.correctClockIn && `In: ${req.correctClockIn}`}
                      {req.correctClockOut && ` | Out: ${req.correctClockOut}`}
                    </p>
                    {req.correctionReason && <p><span className="font-medium">Reason:</span> {req.correctionReason}</p>}
                  </div>
                )}

                {/* Document details */}
                {req.type === 'document' && (
                  <div className="mt-2 text-sm text-gray-600">
                    <p><span className="font-medium">Document:</span> {docTypeOptions.find(d => d.value === req.documentType)?.label || req.documentType}</p>
                    {req.documentDescription && <p><span className="font-medium">Details:</span> {req.documentDescription}</p>}
                  </div>
                )}

                {req.remarks && <p className="text-xs text-gray-400 mt-1">Note: {req.remarks}</p>}
                {req.adminRemarks && (
                  <p className="text-xs mt-1 text-primary-600">HR Remarks: {req.adminRemarks}</p>
                )}
              </div>

              {/* Actions */}
              {req.status === 'pending' && (
                <button onClick={() => handleCancel(req._id)}
                  className="text-xs text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors">
                  Cancel
                </button>
              )}
            </div>
          </div>
        )) : (
          <div className="card p-12 text-center text-gray-400">
            <HiOutlineDocumentText className="w-10 h-10 mx-auto mb-2" />
            <p>No requests found</p>
          </div>
        )}
      </div>

      {/* ─── New Request Modal ─── */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); resetForm() }}
        title={requestType ? `New ${typeLabels[requestType]}` : 'New Request'} size="md">
        <form onSubmit={handleSubmit} className="space-y-4">

          {/* WFH Form */}
          {requestType === 'wfh' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="input-label">From Date *</label>
                  <input type="date" value={wfhDate} onChange={e => setWfhDate(e.target.value)} className="input" required />
                </div>
                <div>
                  <label className="input-label">To Date (optional)</label>
                  <input type="date" value={wfhEndDate} onChange={e => setWfhEndDate(e.target.value)} className="input" min={wfhDate} />
                </div>
              </div>
              <div>
                <label className="input-label">Reason *</label>
                <textarea value={wfhReason} onChange={e => setWfhReason(e.target.value)} className="input" rows="3" required placeholder="Why do you need WFH?" />
              </div>
            </>
          )}

          {/* Attendance Correction Form */}
          {requestType === 'attendance-correction' && (
            <>
              <div>
                <label className="input-label">Date *</label>
                <input type="date" value={correctionDate} onChange={e => setCorrectionDate(e.target.value)} className="input" required />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Correct Clock-In Time</label>
                  <input type="time" value={correctClockIn} onChange={e => setCorrectClockIn(e.target.value)} className="input" />
                </div>
                <div>
                  <label className="input-label">Correct Clock-Out Time</label>
                  <input type="time" value={correctClockOut} onChange={e => setCorrectClockOut(e.target.value)} className="input" />
                </div>
              </div>
              <div>
                <label className="input-label">Reason *</label>
                <textarea value={correctionReason} onChange={e => setCorrectionReason(e.target.value)} className="input" rows="3" required placeholder="Explain why correction is needed" />
              </div>
            </>
          )}

          {/* Document Request Form */}
          {requestType === 'document' && (
            <>
              <div>
                <label className="input-label">Document Type *</label>
                <select value={documentType} onChange={e => setDocumentType(e.target.value)} className="input" required>
                  {docTypeOptions.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Description / Details</label>
                <textarea value={documentDescription} onChange={e => setDocumentDescription(e.target.value)} className="input" rows="3" placeholder="Any specific details or purpose..." />
              </div>
            </>
          )}

          {/* Common remarks */}
          <div>
            <label className="input-label">Additional Remarks (optional)</label>
            <input type="text" value={remarks} onChange={e => setRemarks(e.target.value)} className="input" placeholder="Any extra note..." />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => { setShowModal(false); resetForm() }} className="btn btn-secondary">Cancel</button>
            <button type="submit" className="btn btn-primary">Submit Request</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
