import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import Modal from '../../components/Modal'
import {
  HiOutlineOfficeBuilding, HiOutlinePlus, HiOutlinePencil,
  HiOutlineTrash, HiOutlineUsers
} from 'react-icons/hi'

export default function HRDepartments() {
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [selectedDept, setSelectedDept] = useState(null)
  const [formData, setFormData] = useState({ name: '', code: '', description: '' })

  useEffect(() => { fetchDepartments() }, [])

  const fetchDepartments = async () => {
    try {
      const { data } = await api.get('/hr/departments')
      setDepartments(data || [])
    } catch (error) {
      setDepartments([])
    }
    setLoading(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (isEditing) {
        await api.put(`/hr/departments/${selectedDept._id}`, formData)
        toast.success('Department updated')
      } else {
        await api.post('/hr/departments', formData)
        toast.success('Department added')
      }
      setShowModal(false)
      setFormData({ name: '', code: '', description: '' })
      setIsEditing(false)
      fetchDepartments()
    } catch (error) {}
  }

  const handleEdit = (dept) => {
    setSelectedDept(dept)
    setFormData({ name: dept.name, code: dept.code || '', description: dept.description || '' })
    setIsEditing(true)
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this department?')) return
    try {
      await api.delete(`/hr/departments/${id}`)
      toast.success('Department deleted')
      fetchDepartments()
    } catch (error) {}
  }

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Department Management</h1>
          <p className="text-gray-500 mt-1">Manage organizational departments</p>
        </div>
        <button onClick={() => { setFormData({ name: '', code: '', description: '' }); setIsEditing(false); setShowModal(true) }} className="btn btn-primary flex items-center gap-2">
          <HiOutlinePlus className="w-5 h-5" /> Add Department
        </button>
      </div>

      {/* Department Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.length > 0 ? departments.map((dept) => (
          <div key={dept._id} className="card p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
                <HiOutlineOfficeBuilding className="w-6 h-6 text-primary-600" />
              </div>
              <div className="flex gap-1">
                <button onClick={() => handleEdit(dept)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                  <HiOutlinePencil className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(dept._id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                  <HiOutlineTrash className="w-4 h-4" />
                </button>
              </div>
            </div>
            <h3 className="font-semibold text-gray-800 text-lg">{dept.name}</h3>
            {dept.code && <p className="text-sm text-primary-600 font-medium">{dept.code}</p>}
            {dept.description && <p className="text-sm text-gray-500 mt-1">{dept.description}</p>}
            <div className="flex items-center gap-2 mt-4 pt-4 border-t">
              <HiOutlineUsers className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600"><span className="font-semibold">{dept.employeeCount || 0}</span> employees</span>
            </div>
          </div>
        )) : (
          <div className="col-span-3 text-center py-12 text-gray-400">
            <HiOutlineOfficeBuilding className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No departments found. Add your first department.</p>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setFormData({ name: '', code: '', description: '' }); setIsEditing(false) }} title={isEditing ? 'Edit Department' : 'Add Department'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="input-label">Department Name *</label>
            <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="input" required placeholder="e.g. Engineering" />
          </div>
          <div>
            <label className="input-label">Department Code</label>
            <input type="text" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} className="input" placeholder="e.g. ENG" />
          </div>
          <div>
            <label className="input-label">Description</label>
            <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="input" rows={3} placeholder="Brief description..." />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => { setShowModal(false); setIsEditing(false) }} className="btn btn-secondary">Cancel</button>
            <button type="submit" className="btn btn-primary">{isEditing ? 'Update' : 'Add Department'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
