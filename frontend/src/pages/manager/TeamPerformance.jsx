import { useState, useEffect } from 'react'
import api from '../../utils/api'
import {
  HiOutlineStar, HiOutlineUserGroup, HiOutlinePlusCircle,
  HiOutlinePencil, HiOutlineTrash, HiOutlineEye,
  HiOutlineX, HiOutlineFilter, HiOutlineCheck,
  HiOutlineClipboardList
} from 'react-icons/hi'
import toast from 'react-hot-toast'

const RATING_CATEGORIES = [
  { key: 'productivity', label: 'Productivity', desc: 'Output quality and quantity' },
  { key: 'quality', label: 'Quality', desc: 'Accuracy and attention to detail' },
  { key: 'communication', label: 'Communication', desc: 'Clear and effective communication' },
  { key: 'teamwork', label: 'Teamwork', desc: 'Collaboration and team spirit' },
  { key: 'initiative', label: 'Initiative', desc: 'Proactiveness and self-driven work' },
  { key: 'punctuality', label: 'Punctuality', desc: 'Timeliness and reliability' },
  { key: 'leadership', label: 'Leadership', desc: 'Guiding and motivating others' },
  { key: 'technicalSkills', label: 'Technical Skills', desc: 'Domain expertise and learning' }
]

const PERIODS = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'half-yearly', label: 'Half-Yearly' },
  { value: 'annual', label: 'Annual' },
  { value: 'ad-hoc', label: 'Ad-hoc' }
]

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export default function TeamPerformance() {
  const [feedbacks, setFeedbacks] = useState([])
  const [teamMembers, setTeamMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [detailModal, setDetailModal] = useState(null)
  const [saving, setSaving] = useState(false)

  const currentMonth = new Date().getMonth() + 1
  const currentYear = new Date().getFullYear()

  const [form, setForm] = useState({
    employeeId: '',
    period: 'monthly',
    periodLabel: '',
    reviewMonth: currentMonth,
    reviewYear: currentYear,
    ratings: {
      productivity: 3, quality: 3, communication: 3, teamwork: 3,
      initiative: 3, punctuality: 3, leadership: 3, technicalSkills: 3
    },
    strengths: '',
    areasOfImprovement: '',
    goals: '',
    managerComments: '',
    status: 'draft'
  })

  useEffect(() => {
    fetchData()
  }, [statusFilter])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [fbRes, teamRes] = await Promise.all([
        api.get('/manager/performance', { params: { status: statusFilter } }),
        api.get('/manager/team')
      ])
      setFeedbacks(fbRes.data || [])
      setTeamMembers(teamRes.data || [])
    } catch {
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setForm({
      employeeId: '', period: 'monthly', periodLabel: '',
      reviewMonth: currentMonth, reviewYear: currentYear,
      ratings: { productivity: 3, quality: 3, communication: 3, teamwork: 3, initiative: 3, punctuality: 3, leadership: 3, technicalSkills: 3 },
      strengths: '', areasOfImprovement: '', goals: '', managerComments: '', status: 'draft'
    })
    setEditId(null)
  }

  const openNew = () => {
    resetForm()
    setShowForm(true)
  }

  const openEdit = (fb) => {
    setForm({
      employeeId: fb.employee?._id || '',
      period: fb.period,
      periodLabel: fb.periodLabel || '',
      reviewMonth: fb.reviewMonth,
      reviewYear: fb.reviewYear,
      ratings: fb.ratings || {},
      strengths: fb.strengths || '',
      areasOfImprovement: fb.areasOfImprovement || '',
      goals: fb.goals || '',
      managerComments: fb.managerComments || '',
      status: fb.status
    })
    setEditId(fb._id)
    setShowForm(true)
  }

  const handleRatingChange = (key, value) => {
    setForm(prev => ({ ...prev, ratings: { ...prev.ratings, [key]: value } }))
  }

  const handleSave = async (submitStatus) => {
    if (!form.employeeId) return toast.error('Select a team member')
    try {
      setSaving(true)
      const payload = { ...form, status: submitStatus || form.status }
      if (!payload.periodLabel) {
        payload.periodLabel = `${months[payload.reviewMonth - 1]} ${payload.reviewYear}`
      }

      if (editId) {
        await api.put(`/manager/performance/${editId}`, payload)
        toast.success(submitStatus === 'submitted' ? 'Feedback submitted' : 'Feedback saved')
      } else {
        await api.post('/manager/performance', payload)
        toast.success(submitStatus === 'submitted' ? 'Feedback submitted' : 'Draft saved')
      }
      setShowForm(false)
      resetForm()
      await fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this draft feedback?')) return
    try {
      await api.delete(`/manager/performance/${id}`)
      toast.success('Feedback deleted')
      await fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete')
    }
  }

  const getOverall = (ratings) => {
    const vals = Object.values(ratings || {}).filter(v => v > 0)
    return vals.length > 0 ? (vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(1) : '0.0'
  }

  const getRatingColor = (val) => {
    if (val >= 4) return 'text-green-600'
    if (val >= 3) return 'text-yellow-600'
    if (val >= 2) return 'text-orange-600'
    return 'text-red-600'
  }

  const getRatingBg = (val) => {
    if (val >= 4) return 'bg-green-500'
    if (val >= 3) return 'bg-yellow-500'
    if (val >= 2) return 'bg-orange-500'
    return 'bg-red-500'
  }

  const StarRating = ({ value, onChange, size = 'md' }) => {
    const sizeClass = size === 'lg' ? 'w-8 h-8' : 'w-6 h-6'
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map(star => (
          <button key={star} type="button" onClick={() => onChange?.(star)}
            className={`${sizeClass} transition-all ${star <= value ? 'text-yellow-400' : 'text-gray-300 dark:text-gray-600'} ${onChange ? 'cursor-pointer hover:scale-110' : 'cursor-default'}`}>
            <svg fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </button>
        ))}
        <span className={`ml-2 font-semibold ${getRatingColor(value)}`}>{value}/5</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Team Performance</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Review and provide performance feedback for your team members</p>
        </div>
        <button onClick={openNew} className="btn btn-primary flex items-center gap-2">
          <HiOutlinePlusCircle className="w-5 h-5" /> New Feedback
        </button>
      </div>

      {/* Status Filters */}
      <div className="flex flex-wrap gap-2">
        {[{ key: 'all', label: 'All' }, { key: 'draft', label: 'Drafts' }, { key: 'submitted', label: 'Submitted' }, { key: 'acknowledged', label: 'Acknowledged' }].map(f => (
          <button key={f.key} onClick={() => setStatusFilter(f.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all
              ${statusFilter === f.key
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}>
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
        </div>
      ) : !showForm && feedbacks.length === 0 ? (
        <div className="card p-12 text-center">
          <HiOutlineClipboardList className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">No Feedback Yet</h3>
          <p className="text-gray-500 mt-1">Start by creating performance feedback for your team members.</p>
          <button onClick={openNew} className="btn btn-primary mt-4">Create Feedback</button>
        </div>
      ) : null}

      {/* Feedback Form */}
      {showForm && (
        <div className="card p-6 border-2 border-primary-200 dark:border-primary-800">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {editId ? 'Edit Feedback' : 'New Performance Feedback'}
            </h2>
            <button onClick={() => { setShowForm(false); resetForm() }}
              className="text-gray-500 hover:text-gray-700"><HiOutlineX className="w-5 h-5" /></button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Team Member *</label>
              <select value={form.employeeId} onChange={e => setForm(p => ({ ...p, employeeId: e.target.value }))}
                className="input w-full" disabled={!!editId}>
                <option value="">Select member...</option>
                {teamMembers.map(m => (
                  <option key={m._id} value={m._id}>
                    {m.firstName} {m.lastName} — {m.designation}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Period</label>
              <select value={form.period} onChange={e => setForm(p => ({ ...p, period: e.target.value }))}
                className="input w-full">
                {PERIODS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Month</label>
                <select value={form.reviewMonth} onChange={e => setForm(p => ({ ...p, reviewMonth: parseInt(e.target.value) }))}
                  className="input w-full">
                  {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
              </div>
              <div className="w-24">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Year</label>
                <input type="number" value={form.reviewYear} onChange={e => setForm(p => ({ ...p, reviewYear: parseInt(e.target.value) }))}
                  className="input w-full" min={2020} max={2030} />
              </div>
            </div>
          </div>

          {/* Ratings */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 uppercase tracking-wider">Ratings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {RATING_CATEGORIES.map(cat => (
                <div key={cat.key} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">{cat.label}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 block">{cat.desc}</span>
                  </div>
                  <StarRating value={form.ratings[cat.key] || 3} onChange={v => handleRatingChange(cat.key, v)} />
                </div>
              ))}
            </div>
            <div className="mt-3 p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg flex items-center justify-between">
              <span className="font-semibold text-gray-900 dark:text-white">Overall Rating</span>
              <span className={`text-2xl font-bold ${getRatingColor(parseFloat(getOverall(form.ratings)))}`}>
                {getOverall(form.ratings)}/5
              </span>
            </div>
          </div>

          {/* Text Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Strengths</label>
              <textarea value={form.strengths} onChange={e => setForm(p => ({ ...p, strengths: e.target.value }))}
                className="input w-full h-28" placeholder="Key strengths observed..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Areas of Improvement</label>
              <textarea value={form.areasOfImprovement} onChange={e => setForm(p => ({ ...p, areasOfImprovement: e.target.value }))}
                className="input w-full h-28" placeholder="Areas that need improvement..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Goals</label>
              <textarea value={form.goals} onChange={e => setForm(p => ({ ...p, goals: e.target.value }))}
                className="input w-full h-28" placeholder="Goals for next period..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Manager Comments</label>
              <textarea value={form.managerComments} onChange={e => setForm(p => ({ ...p, managerComments: e.target.value }))}
                className="input w-full h-28" placeholder="Additional comments..." />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <button onClick={() => { setShowForm(false); resetForm() }}
              className="btn bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200">Cancel</button>
            <button onClick={() => handleSave('draft')} disabled={saving}
              className="btn bg-gray-600 text-white hover:bg-gray-700 disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Draft'}
            </button>
            <button onClick={() => handleSave('submitted')} disabled={saving}
              className="btn btn-primary disabled:opacity-50">
              {saving ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </div>
        </div>
      )}

      {/* Feedback List */}
      {!showForm && feedbacks.length > 0 && (
        <div className="space-y-4">
          {feedbacks.map(fb => (
            <div key={fb._id} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                {/* Employee */}
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 font-semibold text-sm">
                    {fb.employee?.firstName?.[0]}{fb.employee?.lastName?.[0]}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-medium text-gray-900 dark:text-white truncate">
                      {fb.employee?.firstName} {fb.employee?.lastName}
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {fb.employee?.designation} • {fb.employee?.department?.name}
                    </p>
                  </div>
                </div>

                {/* Period */}
                <div className="text-sm text-gray-600 dark:text-gray-300 flex-1">
                  <span className="capitalize">{fb.period}</span>
                  <span className="text-gray-400 mx-1">•</span>
                  <span>{fb.periodLabel || `${months[fb.reviewMonth - 1]} ${fb.reviewYear}`}</span>
                </div>

                {/* Rating */}
                <div className="flex items-center gap-2">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm ${getRatingBg(fb.overallRating)}`}>
                    {fb.overallRating?.toFixed(1)}
                  </div>
                </div>

                {/* Status */}
                <div>
                  <span className={`badge ${fb.status === 'draft' ? 'badge-warning' : fb.status === 'submitted' ? 'badge-success' : 'badge-info'}`}>
                    {fb.status}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button onClick={() => setDetailModal(fb)}
                    className="p-2 text-gray-500 hover:text-primary-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
                    <HiOutlineEye className="w-5 h-5" />
                  </button>
                  {fb.status === 'draft' && (
                    <>
                      <button onClick={() => openEdit(fb)}
                        className="p-2 text-gray-500 hover:text-blue-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
                        <HiOutlinePencil className="w-5 h-5" />
                      </button>
                      <button onClick={() => handleDelete(fb._id)}
                        className="p-2 text-gray-500 hover:text-red-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
                        <HiOutlineTrash className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Rating Bars Preview */}
              {fb.ratings && (
                <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 grid grid-cols-4 md:grid-cols-8 gap-2">
                  {RATING_CATEGORIES.map(cat => (
                    <div key={cat.key} className="text-center">
                      <div className="text-xs text-gray-500 dark:text-gray-400 truncate">{cat.label}</div>
                      <div className={`text-sm font-semibold ${getRatingColor(fb.ratings[cat.key])}`}>
                        {fb.ratings[cat.key] || 0}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-2xl mx-4 p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Performance Feedback Details</h3>
              <button onClick={() => setDetailModal(null)} className="text-gray-500 hover:text-gray-700">
                <HiOutlineX className="w-5 h-5" />
              </button>
            </div>

            {/* Employee header */}
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 font-bold text-lg">
                {detailModal.employee?.firstName?.[0]}{detailModal.employee?.lastName?.[0]}
              </div>
              <div>
                <h4 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {detailModal.employee?.firstName} {detailModal.employee?.lastName}
                </h4>
                <p className="text-sm text-gray-500">{detailModal.employee?.designation} • {detailModal.employee?.department?.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="capitalize text-sm text-gray-600 dark:text-gray-300">{detailModal.period}</span>
                  <span className="text-gray-400">•</span>
                  <span className="text-sm text-gray-600 dark:text-gray-300">{detailModal.periodLabel}</span>
                  <span className={`badge ${detailModal.status === 'draft' ? 'badge-warning' : detailModal.status === 'submitted' ? 'badge-success' : 'badge-info'}`}>
                    {detailModal.status}
                  </span>
                </div>
              </div>
              <div className={`ml-auto w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-xl ${getRatingBg(detailModal.overallRating)}`}>
                {detailModal.overallRating?.toFixed(1)}
              </div>
            </div>

            {/* Ratings Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
              {RATING_CATEGORIES.map(cat => (
                <div key={cat.key} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">{cat.label}</span>
                    <span className="text-xs text-gray-500 block">{cat.desc}</span>
                  </div>
                  <StarRating value={detailModal.ratings?.[cat.key] || 0} size="md" />
                </div>
              ))}
            </div>

            {/* Text Sections */}
            <div className="space-y-4">
              {[
                { label: 'Strengths', value: detailModal.strengths },
                { label: 'Areas of Improvement', value: detailModal.areasOfImprovement },
                { label: 'Goals', value: detailModal.goals },
                { label: 'Manager Comments', value: detailModal.managerComments }
              ].filter(s => s.value).map(section => (
                <div key={section.label}>
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">{section.label}</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{section.value}</p>
                </div>
              ))}
            </div>

            <div className="flex justify-end mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button onClick={() => setDetailModal(null)} className="btn bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
