import { useState, useEffect } from 'react'
import api from '../../utils/api'

const proficiencyColors = {
  'beginner': 'bg-gray-200',
  'intermediate': 'bg-blue-200',
  'advanced': 'bg-green-200',
  'expert': 'bg-purple-200'
}

const proficiencyWidth = { 'beginner': '25%', 'intermediate': '50%', 'advanced': '75%', 'expert': '100%' }

const categories = ['technical', 'soft-skills', 'management', 'domain', 'tools', 'language', 'certification']

export default function MySkills() {
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    skillName: '', category: 'technical', proficiencyLevel: 'beginner',
    proficiencyScore: 3, yearsOfExperience: 0, certificationName: '', certificationDate: ''
  })

  useEffect(() => { fetchSkills() }, [])

  const fetchSkills = async () => {
    try {
      const { data } = await api.get('/skills/my-skills')
      setSkills(data.skills || [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/skills/my-skills', {
        ...form,
        proficiencyScore: Number(form.proficiencyScore),
        yearsOfExperience: Number(form.yearsOfExperience)
      })
      setShowForm(false)
      setForm({ skillName: '', category: 'technical', proficiencyLevel: 'beginner', proficiencyScore: 3, yearsOfExperience: 0, certificationName: '', certificationDate: '' })
      fetchSkills()
    } catch (error) {
      alert(error.response?.data?.message || 'Error adding skill')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this skill?')) return
    try {
      await api.delete(`/skills/${id}`)
      fetchSkills()
    } catch (error) {
      alert(error.response?.data?.message || 'Error removing skill')
    }
  }

  const grouped = skills.reduce((acc, s) => {
    const cat = s.category || 'other'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(s)
    return acc
  }, {})

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  )

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">My Skills</h2>
          <p className="text-gray-500 mt-1">Manage your skills profile and track your expertise</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium">
          + Add Skill
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Total Skills</p>
          <p className="text-2xl font-bold text-gray-900">{skills.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Expert Level</p>
          <p className="text-2xl font-bold text-purple-600">{skills.filter(s => s.proficiencyLevel === 'expert').length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Verified</p>
          <p className="text-2xl font-bold text-green-600">{skills.filter(s => s.isVerified).length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-4">
          <p className="text-sm text-gray-500">Categories</p>
          <p className="text-2xl font-bold text-blue-600">{Object.keys(grouped).length}</p>
        </div>
      </div>

      {/* Skills by Category */}
      {Object.entries(grouped).map(([category, catSkills]) => (
        <div key={category} className="bg-white rounded-xl shadow-sm border p-5">
          <h3 className="text-lg font-semibold mb-4 capitalize">{category.replace(/-/g, ' ')}</h3>
          <div className="space-y-3">
            {catSkills.map(skill => (
              <div key={skill._id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{skill.skillName}</span>
                    {skill.isVerified && <span className="text-green-600 text-xs font-medium bg-green-50 px-1.5 py-0.5 rounded">✓ Verified</span>}
                    <span className="text-xs text-gray-500 capitalize">{skill.proficiencyLevel}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${proficiencyColors[skill.proficiencyLevel]}`} style={{ width: proficiencyWidth[skill.proficiencyLevel] }} />
                    </div>
                    <span className="text-xs text-gray-500 w-12">{skill.proficiencyScore}/10</span>
                  </div>
                  {skill.yearsOfExperience > 0 && <p className="text-xs text-gray-500 mt-1">{skill.yearsOfExperience} years experience</p>}
                </div>
                <button onClick={() => handleDelete(skill._id)} className="text-gray-400 hover:text-red-500 text-sm">Remove</button>
              </div>
            ))}
          </div>
        </div>
      ))}

      {skills.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
          <p className="text-gray-500 text-lg">No skills added yet</p>
          <p className="text-gray-400 mt-1">Start building your skills profile by adding your competencies</p>
          <button onClick={() => setShowForm(true)} className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Add Your First Skill</button>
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Skill Name</label>
                <input type="text" required value={form.skillName} onChange={(e) => setForm({ ...form, skillName: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="e.g., React.js, Project Management" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    {categories.map(c => <option key={c} value={c}>{c.replace(/-/g, ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Proficiency Level</label>
                  <select value={form.proficiencyLevel} onChange={(e) => setForm({ ...form, proficiencyLevel: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                    <option value="expert">Expert</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Score (1-10)</label>
                  <input type="number" min="1" max="10" value={form.proficiencyScore} onChange={(e) => setForm({ ...form, proficiencyScore: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Years of Experience</label>
                  <input type="number" min="0" step="0.5" value={form.yearsOfExperience} onChange={(e) => setForm({ ...form, yearsOfExperience: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Certification (optional)</label>
                  <input type="text" value={form.certificationName} onChange={(e) => setForm({ ...form, certificationName: e.target.value })} className="w-full border rounded-lg px-3 py-2" placeholder="Certification name" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cert. Date (optional)</label>
                  <input type="date" value={form.certificationDate} onChange={(e) => setForm({ ...form, certificationDate: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                </div>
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
