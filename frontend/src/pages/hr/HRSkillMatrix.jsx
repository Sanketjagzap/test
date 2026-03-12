import { useState, useEffect } from 'react'
import api from '../../utils/api'

const proficiencyColors = {
  'beginner': 'bg-red-100 text-red-800',
  'intermediate': 'bg-yellow-100 text-yellow-800',
  'advanced': 'bg-blue-100 text-blue-800',
  'expert': 'bg-green-100 text-green-800'
}

const categoryColors = {
  'technical': 'bg-blue-50 text-blue-700',
  'soft-skill': 'bg-purple-50 text-purple-700',
  'domain': 'bg-green-50 text-green-700',
  'leadership': 'bg-orange-50 text-orange-700',
  'certification': 'bg-yellow-50 text-yellow-700',
  'language': 'bg-pink-50 text-pink-700',
  'tool': 'bg-gray-50 text-gray-700'
}

export default function HRSkillMatrix() {
  const [skills, setSkills] = useState([])
  const [employees, setEmployees] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [activeTab, setActiveTab] = useState('skills')
  const [filters, setFilters] = useState({ employeeId: '', category: '', proficiencyLevel: '' })

  const [form, setForm] = useState({
    employee: '', skillName: '', category: 'technical', proficiencyLevel: 'beginner',
    proficiencyScore: 1, yearsOfExperience: 0, notes: '', status: 'active'
  })

  useEffect(() => { fetchData() }, [filters])

  const fetchData = async () => {
    try {
      const params = {}
      if (filters.employeeId) params.employeeId = filters.employeeId
      if (filters.category) params.category = filters.category
      if (filters.proficiencyLevel) params.proficiencyLevel = filters.proficiencyLevel

      const [skillsRes, empRes] = await Promise.all([
        api.get('/skills', { params }),
        api.get('/employees')
      ])
      setSkills(skillsRes.data.skills || [])
      setEmployees(empRes.data.employees || empRes.data || [])

      try {
        const analyticsRes = await api.get('/skills/analytics/gap')
        setAnalytics(analyticsRes.data.analytics)
      } catch {}
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/skills', { ...form, proficiencyScore: Number(form.proficiencyScore), yearsOfExperience: Number(form.yearsOfExperience) })
      setShowForm(false)
      setForm({ employee: '', skillName: '', category: 'technical', proficiencyLevel: 'beginner', proficiencyScore: 1, yearsOfExperience: 0, notes: '', status: 'active' })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error adding skill')
    }
  }

  const handleVerify = async (id) => {
    try {
      await api.put(`/skills/${id}/verify`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error verifying')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this skill entry?')) return
    try {
      await api.delete(`/skills/${id}`)
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Error deleting')
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  )

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Skill Matrix</h2>
          <p className="text-gray-500 mt-1">Track employee skills, proficiency levels, and identify gaps</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">
          + Add Skill
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {['skills', 'analytics'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-5 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${activeTab === tab ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}>
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'skills' && (
        <>
          {/* Filters */}
          <div className="flex gap-3 flex-wrap">
            <select value={filters.employeeId} onChange={(e) => setFilters({ ...filters, employeeId: e.target.value })} className="px-3 py-2 border rounded-lg text-sm">
              <option value="">All Employees</option>
              {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName}</option>)}
            </select>
            <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })} className="px-3 py-2 border rounded-lg text-sm">
              <option value="">All Categories</option>
              {['technical', 'soft-skill', 'domain', 'leadership', 'certification', 'language', 'tool'].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={filters.proficiencyLevel} onChange={(e) => setFilters({ ...filters, proficiencyLevel: e.target.value })} className="px-3 py-2 border rounded-lg text-sm">
              <option value="">All Levels</option>
              {['beginner', 'intermediate', 'advanced', 'expert'].map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>

          {/* Skills Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {skills.map(skill => (
              <div key={skill._id} className="bg-white rounded-xl shadow-sm border p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-gray-900">{skill.skillName}</h4>
                    <p className="text-sm text-gray-500">{skill.employee?.firstName} {skill.employee?.lastName}</p>
                  </div>
                  <div className="flex gap-1">
                    {skill.isVerified && <span className="text-green-500 text-xs">✓ Verified</span>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${categoryColors[skill.category]}`}>{skill.category}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${proficiencyColors[skill.proficiencyLevel]}`}>{skill.proficiencyLevel}</span>
                </div>
                <div className="mb-3">
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                    <span>Proficiency Score</span>
                    <span>{skill.proficiencyScore}/10</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-primary-600 h-2 rounded-full" style={{ width: `${skill.proficiencyScore * 10}%` }}></div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">{skill.yearsOfExperience} yrs exp</span>
                  <div className="flex gap-2">
                    {!skill.isVerified && (
                      <button onClick={() => handleVerify(skill._id)} className="text-green-600 hover:text-green-800 text-xs font-medium">Verify</button>
                    )}
                    <button onClick={() => handleDelete(skill._id)} className="text-red-600 hover:text-red-800 text-xs font-medium">Delete</button>
                  </div>
                </div>
              </div>
            ))}
            {skills.length === 0 && <p className="text-gray-500 col-span-3 text-center py-12">No skills found. Add skills to build the matrix.</p>}
          </div>
        </>
      )}

      {activeTab === 'analytics' && analytics && (
        <div className="space-y-6">
          {/* Category Distribution */}
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <h3 className="font-semibold text-lg mb-4">Skills by Category</h3>
            <div className="space-y-3">
              {analytics.byCategory?.map(cat => (
                <div key={cat._id} className="flex items-center gap-4">
                  <span className="w-28 text-sm font-medium capitalize">{cat._id}</span>
                  <div className="flex-1 bg-gray-200 rounded-full h-6 relative">
                    <div className="bg-primary-500 h-6 rounded-full flex items-center justify-end pr-2" style={{ width: `${Math.min(cat.count * 5, 100)}%` }}>
                      <span className="text-xs text-white font-medium">{cat.count}</span>
                    </div>
                  </div>
                  <span className="text-sm text-gray-500 w-24">Avg: {cat.avgScore?.toFixed(1)}/10</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Skills */}
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <h3 className="font-semibold text-lg mb-4">Top Skills in Organization</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {analytics.topSkills?.map(skill => (
                <div key={skill._id} className="bg-gray-50 rounded-lg p-3">
                  <p className="font-medium text-sm">{skill._id}</p>
                  <p className="text-xs text-gray-500">{skill.count} employees &bull; Avg {skill.avgScore?.toFixed(1)}/10</p>
                </div>
              ))}
            </div>
          </div>

          {/* Proficiency Distribution */}
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <h3 className="font-semibold text-lg mb-4">Proficiency Distribution</h3>
            <div className="flex gap-4 flex-wrap">
              {analytics.byProficiency?.map(prof => (
                <div key={prof._id} className={`rounded-xl p-4 min-w-[120px] text-center ${proficiencyColors[prof._id] || 'bg-gray-100'}`}>
                  <p className="text-2xl font-bold">{prof.count}</p>
                  <p className="text-xs font-medium capitalize">{prof._id}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add Skill Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg">
            <div className="p-6 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Add Skill</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                <select required value={form.employee} onChange={(e) => setForm({ ...form, employee: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                  <option value="">Select Employee</option>
                  {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Skill Name</label>
                <input type="text" required value={form.skillName} onChange={(e) => setForm({ ...form, skillName: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="e.g., React, Python, Leadership" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    {['technical', 'soft-skill', 'domain', 'leadership', 'certification', 'language', 'tool'].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Proficiency Level</label>
                  <select value={form.proficiencyLevel} onChange={(e) => setForm({ ...form, proficiencyLevel: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    {['beginner', 'intermediate', 'advanced', 'expert'].map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Proficiency Score (1-10)</label>
                  <input type="number" min="1" max="10" value={form.proficiencyScore} onChange={(e) => setForm({ ...form, proficiencyScore: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Years of Experience</label>
                  <input type="number" min="0" step="0.5" value={form.yearsOfExperience} onChange={(e) => setForm({ ...form, yearsOfExperience: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full border rounded-lg px-3 py-2" rows="2" />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Add Skill</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
