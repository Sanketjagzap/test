import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import {
  HiOutlinePlus, HiOutlineX, HiOutlinePencil, HiOutlineTrash,
  HiOutlineShieldCheck, HiOutlineUsers, HiOutlineCheckCircle,
  HiOutlineEye, HiOutlineCurrencyRupee
} from 'react-icons/hi'

const benefitTypes = [
  { value: 'health-insurance', label: 'Health Insurance' },
  { value: 'life-insurance', label: 'Life Insurance' },
  { value: 'dental', label: 'Dental Insurance' },
  { value: 'vision', label: 'Vision Insurance' },
  { value: 'provident-fund', label: 'Provident Fund' },
  { value: 'gratuity', label: 'Gratuity' },
  { value: 'meal-allowance', label: 'Meal Allowance' },
  { value: 'transport-allowance', label: 'Transport Allowance' },
  { value: 'mobile-allowance', label: 'Mobile Allowance' },
  { value: 'internet-allowance', label: 'Internet Allowance' },
  { value: 'gym-membership', label: 'Gym Membership' },
  { value: 'education-allowance', label: 'Education Allowance' },
  { value: 'other', label: 'Other' },
]

const benefitTypeIcons = {
  'health-insurance': '🏥',
  'life-insurance': '🛡️',
  'dental': '🦷',
  'vision': '👓',
  'provident-fund': '🏦',
  'gratuity': '💰',
  'meal-allowance': '🍽️',
  'transport-allowance': '🚗',
  'mobile-allowance': '📱',
  'internet-allowance': '🌐',
  'gym-membership': '🏋️',
  'education-allowance': '📚',
  'other': '📋'
}

export default function HRBenefits() {
  const [benefits, setBenefits] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [viewBenefit, setViewBenefit] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    benefitType: 'health-insurance',
    description: '',
    eligibleGrades: '',
    provider: { name: '', policyNumber: '', contactInfo: '', website: '' },
    coverage: {
      type: 'individual',
      sumInsured: '',
      premium: '',
      premiumFrequency: 'annually',
      employeeContribution: '',
      employerContribution: ''
    },
    amount: '',
    frequency: 'monthly',
    isActive: true
  })

  useEffect(() => {
    fetchBenefits()
  }, [])

  const fetchBenefits = async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/expenses/benefits')
      setBenefits(data || [])
    } catch (error) {
      console.error('Failed to fetch benefits')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      benefitType: 'health-insurance',
      description: '',
      eligibleGrades: '',
      provider: { name: '', policyNumber: '', contactInfo: '', website: '' },
      coverage: {
        type: 'individual',
        sumInsured: '',
        premium: '',
        premiumFrequency: 'annually',
        employeeContribution: '',
        employerContribution: ''
      },
      amount: '',
      frequency: 'monthly',
      isActive: true
    })
    setEditId(null)
  }

  const openEdit = (benefit) => {
    setFormData({
      name: benefit.name,
      benefitType: benefit.benefitType,
      description: benefit.description || '',
      eligibleGrades: (benefit.eligibleGrades || []).join(', '),
      provider: benefit.provider || { name: '', policyNumber: '', contactInfo: '', website: '' },
      coverage: {
        type: benefit.coverage?.type || 'individual',
        sumInsured: benefit.coverage?.sumInsured || '',
        premium: benefit.coverage?.premium || '',
        premiumFrequency: benefit.coverage?.premiumFrequency || 'annually',
        employeeContribution: benefit.coverage?.employeeContribution || '',
        employerContribution: benefit.coverage?.employerContribution || ''
      },
      amount: benefit.amount || '',
      frequency: benefit.frequency || 'monthly',
      isActive: benefit.isActive
    })
    setEditId(benefit._id)
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name) {
      toast.error('Please enter benefit name')
      return
    }
    try {
      setSubmitting(true)
      const payload = {
        ...formData,
        eligibleGrades: formData.eligibleGrades
          ? formData.eligibleGrades.split(',').map(g => g.trim()).filter(Boolean)
          : [],
        coverage: {
          ...formData.coverage,
          sumInsured: formData.coverage.sumInsured ? parseFloat(formData.coverage.sumInsured) : 0,
          premium: formData.coverage.premium ? parseFloat(formData.coverage.premium) : 0,
          employeeContribution: formData.coverage.employeeContribution ? parseFloat(formData.coverage.employeeContribution) : 0,
          employerContribution: formData.coverage.employerContribution ? parseFloat(formData.coverage.employerContribution) : 0,
        },
        amount: formData.amount ? parseFloat(formData.amount) : 0
      }

      if (editId) {
        await api.put(`/expenses/benefits/${editId}`, payload)
        toast.success('Benefit updated!')
      } else {
        await api.post('/expenses/benefits', payload)
        toast.success('Benefit created!')
      }
      setShowModal(false)
      resetForm()
      fetchBenefits()
    } catch (error) {
      // handled by interceptor
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this benefit?')) return
    try {
      await api.delete(`/expenses/benefits/${id}`)
      toast.success('Benefit deleted')
      fetchBenefits()
    } catch (error) {
      // handled by interceptor
    }
  }

  const getTypeLabel = (type) => {
    return benefitTypes.find(t => t.value === type)?.label || type
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Benefits Management</h1>
          <p className="text-gray-500 mt-1">Manage employee benefits, insurance, and allowances</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowModal(true) }}
          className="flex items-center gap-2 px-5 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors shadow-md"
        >
          <HiOutlinePlus className="w-5 h-5" />
          Add Benefit
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-blue-50 rounded-2xl p-4 text-center border border-blue-100">
          <p className="text-3xl font-bold text-blue-700">{benefits.length}</p>
          <p className="text-sm text-blue-600 font-medium mt-1">Total Benefits</p>
        </div>
        <div className="bg-green-50 rounded-2xl p-4 text-center border border-green-100">
          <p className="text-3xl font-bold text-green-700">{benefits.filter(b => b.isActive).length}</p>
          <p className="text-sm text-green-600 font-medium mt-1">Active</p>
        </div>
        <div className="bg-purple-50 rounded-2xl p-4 text-center border border-purple-100">
          <p className="text-3xl font-bold text-purple-700">
            {benefits.filter(b => ['health-insurance', 'life-insurance', 'dental', 'vision'].includes(b.benefitType)).length}
          </p>
          <p className="text-sm text-purple-600 font-medium mt-1">Insurance Plans</p>
        </div>
        <div className="bg-orange-50 rounded-2xl p-4 text-center border border-orange-100">
          <p className="text-3xl font-bold text-orange-700">
            {benefits.reduce((s, b) => s + (b.enrollmentCount || 0), 0)}
          </p>
          <p className="text-sm text-orange-600 font-medium mt-1">Total Enrollments</p>
        </div>
      </div>

      {/* Benefits Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : benefits.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <HiOutlineShieldCheck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No benefits configured yet</p>
          <button onClick={() => { resetForm(); setShowModal(true) }} className="mt-4 text-primary-600 hover:text-primary-700 font-medium text-sm">
            + Add your first benefit
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {benefits.map(benefit => (
            <div key={benefit._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{benefitTypeIcons[benefit.benefitType] || '📋'}</span>
                    <div>
                      <h3 className="font-semibold text-gray-800">{benefit.name}</h3>
                      <p className="text-xs text-gray-500 capitalize">{getTypeLabel(benefit.benefitType)}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${benefit.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {benefit.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                {benefit.description && (
                  <p className="text-sm text-gray-600 mt-3 line-clamp-2">{benefit.description}</p>
                )}

                <div className="mt-4 space-y-2 text-sm">
                  {benefit.coverage?.sumInsured > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Sum Insured</span>
                      <span className="font-medium text-gray-800">₹{benefit.coverage.sumInsured.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  {benefit.amount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Amount</span>
                      <span className="font-medium text-gray-800">₹{benefit.amount.toLocaleString('en-IN')} / {benefit.frequency}</span>
                    </div>
                  )}
                  {benefit.eligibleGrades?.length > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Eligible Grades</span>
                      <span className="font-medium text-gray-800">{benefit.eligibleGrades.join(', ')}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-gray-500">Enrollments</span>
                    <span className="font-medium text-gray-800">{benefit.enrollmentCount || 0}</span>
                  </div>
                </div>

                {benefit.provider?.name && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-xs text-gray-500">Provider: <span className="font-medium text-gray-700">{benefit.provider.name}</span></p>
                    {benefit.provider.policyNumber && (
                      <p className="text-xs text-gray-400 mt-0.5">Policy: {benefit.provider.policyNumber}</p>
                    )}
                  </div>
                )}
              </div>

              <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  onClick={() => setViewBenefit(benefit)}
                  className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                  title="View details"
                >
                  <HiOutlineEye className="w-4 h-4" />
                </button>
                <button
                  onClick={() => openEdit(benefit)}
                  className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  title="Edit"
                >
                  <HiOutlinePencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(benefit._id)}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Delete"
                >
                  <HiOutlineTrash className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl z-10">
              <h2 className="text-xl font-bold text-gray-800">{editId ? 'Edit Benefit' : 'Add Benefit'}</h2>
              <button onClick={() => { setShowModal(false); resetForm() }} className="p-2 hover:bg-gray-100 rounded-lg">
                <HiOutlineX className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Benefit Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Group Health Insurance"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
                  <select
                    value={formData.benefitType}
                    onChange={(e) => setFormData({ ...formData, benefitType: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    {benefitTypes.map(bt => (
                      <option key={bt.value} value={bt.value}>{bt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  placeholder="Describe the benefit..."
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Eligible Grades (comma-separated)</label>
                <input
                  type="text"
                  value={formData.eligibleGrades}
                  onChange={(e) => setFormData({ ...formData, eligibleGrades: e.target.value })}
                  placeholder="e.g., L1, L2, L3, Senior, Manager"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <p className="text-xs text-gray-400 mt-1">Leave empty to make available to all grades</p>
              </div>

              {/* Provider Info */}
              <div className="border-t border-gray-100 pt-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Provider Details</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Provider Name</label>
                    <input
                      type="text"
                      value={formData.provider.name}
                      onChange={(e) => setFormData({ ...formData, provider: { ...formData.provider, name: e.target.value } })}
                      placeholder="e.g., ICICI Lombard"
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Policy Number</label>
                    <input
                      type="text"
                      value={formData.provider.policyNumber}
                      onChange={(e) => setFormData({ ...formData, provider: { ...formData.provider, policyNumber: e.target.value } })}
                      placeholder="Policy #"
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Coverage / Amount */}
              <div className="border-t border-gray-100 pt-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Coverage & Amount</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Coverage Type</label>
                    <select
                      value={formData.coverage.type}
                      onChange={(e) => setFormData({ ...formData, coverage: { ...formData.coverage, type: e.target.value } })}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                    >
                      <option value="individual">Individual</option>
                      <option value="family">Family</option>
                      <option value="individual+spouse">Individual + Spouse</option>
                      <option value="individual+children">Individual + Children</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Sum Insured (₹)</label>
                    <input
                      type="number"
                      value={formData.coverage.sumInsured}
                      onChange={(e) => setFormData({ ...formData, coverage: { ...formData.coverage, sumInsured: e.target.value } })}
                      placeholder="500000"
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Premium (₹)</label>
                    <input
                      type="number"
                      value={formData.coverage.premium}
                      onChange={(e) => setFormData({ ...formData, coverage: { ...formData.coverage, premium: e.target.value } })}
                      placeholder="12000"
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Premium Frequency</label>
                    <select
                      value={formData.coverage.premiumFrequency}
                      onChange={(e) => setFormData({ ...formData, coverage: { ...formData.coverage, premiumFrequency: e.target.value } })}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="annually">Annually</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Employee Contribution (₹)</label>
                    <input
                      type="number"
                      value={formData.coverage.employeeContribution}
                      onChange={(e) => setFormData({ ...formData, coverage: { ...formData.coverage, employeeContribution: e.target.value } })}
                      placeholder="0"
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Employer Contribution (₹)</label>
                    <input
                      type="number"
                      value={formData.coverage.employerContribution}
                      onChange={(e) => setFormData({ ...formData, coverage: { ...formData.coverage, employerContribution: e.target.value } })}
                      placeholder="12000"
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Allowance amount */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Allowance Amount (₹)</label>
                  <input
                    type="number"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="0"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Frequency</label>
                  <select
                    value={formData.frequency}
                    onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="one-time">One-time</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="annually">Annually</option>
                  </select>
                </div>
              </div>

              {/* Active toggle */}
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 text-primary-600 rounded"
                />
                <label htmlFor="isActive" className="text-sm text-gray-700">Active</label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); resetForm() }}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors font-medium disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editId ? 'Update Benefit' : 'Create Benefit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Detail Modal */}
      {viewBenefit && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white rounded-t-2xl">
              <h2 className="text-xl font-bold text-gray-800">Benefit Details</h2>
              <button onClick={() => setViewBenefit(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <HiOutlineX className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-4xl">{benefitTypeIcons[viewBenefit.benefitType] || '📋'}</span>
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">{viewBenefit.name}</h3>
                  <p className="text-sm text-gray-500 capitalize">{getTypeLabel(viewBenefit.benefitType)}</p>
                </div>
              </div>
              {viewBenefit.description && (
                <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">{viewBenefit.description}</p>
              )}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Status</p>
                  <p className={`font-medium ${viewBenefit.isActive ? 'text-green-600' : 'text-gray-500'}`}>
                    {viewBenefit.isActive ? 'Active' : 'Inactive'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Enrollments</p>
                  <p className="font-medium">{viewBenefit.enrollmentCount || 0} employees</p>
                </div>
                {viewBenefit.eligibleGrades?.length > 0 && (
                  <div className="col-span-2">
                    <p className="text-gray-500">Eligible Grades</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {viewBenefit.eligibleGrades.map((g, i) => (
                        <span key={i} className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded-full text-xs font-medium">{g}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              {viewBenefit.provider?.name && (
                <div className="border-t border-gray-100 pt-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Provider</h4>
                  <div className="text-sm space-y-1">
                    <p><span className="text-gray-500">Name:</span> {viewBenefit.provider.name}</p>
                    {viewBenefit.provider.policyNumber && <p><span className="text-gray-500">Policy:</span> {viewBenefit.provider.policyNumber}</p>}
                    {viewBenefit.provider.contactInfo && <p><span className="text-gray-500">Contact:</span> {viewBenefit.provider.contactInfo}</p>}
                  </div>
                </div>
              )}
              {(viewBenefit.coverage?.sumInsured > 0 || viewBenefit.coverage?.premium > 0) && (
                <div className="border-t border-gray-100 pt-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Coverage</h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-gray-500">Type</p>
                      <p className="font-medium capitalize">{viewBenefit.coverage.type}</p>
                    </div>
                    {viewBenefit.coverage.sumInsured > 0 && (
                      <div>
                        <p className="text-gray-500">Sum Insured</p>
                        <p className="font-medium">₹{viewBenefit.coverage.sumInsured.toLocaleString('en-IN')}</p>
                      </div>
                    )}
                    {viewBenefit.coverage.premium > 0 && (
                      <div>
                        <p className="text-gray-500">Premium</p>
                        <p className="font-medium">₹{viewBenefit.coverage.premium.toLocaleString('en-IN')} / {viewBenefit.coverage.premiumFrequency}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
