import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import Modal from '../../components/Modal'
import {
  HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlineEye,
  HiOutlineSearch, HiOutlineDesktopComputer, HiOutlineDeviceMobile,
  HiOutlineIdentification, HiOutlineClipboardCheck, HiOutlineExclamation,
  HiOutlineRefresh, HiOutlineUserAdd, HiOutlineArrowLeft
} from 'react-icons/hi'

const CATEGORIES = [
  { value: 'laptop', label: 'Laptop', icon: '💻' },
  { value: 'desktop', label: 'Desktop', icon: '🖥️' },
  { value: 'phone', label: 'Phone', icon: '📱' },
  { value: 'tablet', label: 'Tablet', icon: '📲' },
  { value: 'id-card', label: 'ID Card', icon: '🪪' },
  { value: 'access-card', label: 'Access Card', icon: '💳' },
  { value: 'monitor', label: 'Monitor', icon: '🖥️' },
  { value: 'keyboard', label: 'Keyboard', icon: '⌨️' },
  { value: 'mouse', label: 'Mouse', icon: '🖱️' },
  { value: 'headset', label: 'Headset', icon: '🎧' },
  { value: 'charger', label: 'Charger', icon: '🔌' },
  { value: 'bag', label: 'Bag', icon: '🎒' },
  { value: 'furniture', label: 'Furniture', icon: '🪑' },
  { value: 'vehicle', label: 'Vehicle', icon: '🚗' },
  { value: 'other', label: 'Other', icon: '📦' }
]

const STATUS_COLORS = {
  available: 'bg-green-100 text-green-700',
  allocated: 'bg-blue-100 text-blue-700',
  'in-repair': 'bg-yellow-100 text-yellow-700',
  disposed: 'bg-gray-100 text-gray-500',
  lost: 'bg-red-100 text-red-700'
}

const CONDITION_COLORS = {
  new: 'bg-emerald-100 text-emerald-700',
  good: 'bg-green-100 text-green-700',
  fair: 'bg-yellow-100 text-yellow-700',
  poor: 'bg-orange-100 text-orange-700',
  damaged: 'bg-red-100 text-red-700'
}

const initialFormData = {
  name: '', category: 'laptop', brand: '', model: '', serialNumber: '',
  description: '', purchaseDate: '', purchasePrice: '', vendor: '', invoiceNumber: '',
  warrantyExpiry: '', amcExpiry: '', amcVendor: '', condition: 'new', location: '', notes: ''
}

export default function Assets() {
  const [assets, setAssets] = useState([])
  const [stats, setStats] = useState(null)
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [showAllocateModal, setShowAllocateModal] = useState(false)
  const [showReturnModal, setShowReturnModal] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [selectedAsset, setSelectedAsset] = useState(null)
  const [formData, setFormData] = useState(initialFormData)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [allocateData, setAllocateData] = useState({ employeeId: '', expectedReturnDate: '', remarks: '' })
  const [returnData, setReturnData] = useState({ condition: 'good', remarks: '' })

  useEffect(() => {
    fetchAssets()
    fetchStats()
    fetchEmployees()
  }, [filterStatus, filterCategory, search])

  const fetchAssets = async () => {
    try {
      const params = new URLSearchParams()
      if (filterStatus) params.append('status', filterStatus)
      if (filterCategory) params.append('category', filterCategory)
      if (search) params.append('search', search)
      const { data } = await api.get(`/assets?${params}`)
      setAssets(data.assets)
    } catch (error) {
      toast.error('Failed to fetch assets')
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/assets/stats')
      setStats(data)
    } catch (error) {
      console.error('Stats error:', error)
    }
  }

  const fetchEmployees = async () => {
    try {
      const { data } = await api.get('/employees?limit=500')
      setEmployees(data.employees || [])
    } catch (error) {
      console.error('Employees error:', error)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (isEditing) {
        await api.put(`/assets/${selectedAsset._id}`, formData)
        toast.success('Asset updated successfully')
      } else {
        await api.post('/assets', formData)
        toast.success('Asset added successfully')
      }
      setShowModal(false)
      setFormData(initialFormData)
      setIsEditing(false)
      fetchAssets()
      fetchStats()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    }
  }

  const handleEdit = (asset) => {
    setSelectedAsset(asset)
    setFormData({
      ...asset,
      purchaseDate: asset.purchaseDate?.split('T')[0] || '',
      warrantyExpiry: asset.warrantyExpiry?.split('T')[0] || '',
      amcExpiry: asset.amcExpiry?.split('T')[0] || ''
    })
    setIsEditing(true)
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this asset?')) return
    try {
      await api.delete(`/assets/${id}`)
      toast.success('Asset deleted successfully')
      fetchAssets()
      fetchStats()
    } catch (error) {
      toast.error('Failed to delete asset')
    }
  }

  const handleView = async (asset) => {
    try {
      const { data } = await api.get(`/assets/${asset._id}`)
      setSelectedAsset(data)
      setShowViewModal(true)
    } catch (error) {
      toast.error('Failed to fetch asset details')
    }
  }

  const openAllocate = (asset) => {
    setSelectedAsset(asset)
    setAllocateData({ employeeId: '', expectedReturnDate: '', remarks: '' })
    setShowAllocateModal(true)
  }

  const handleAllocate = async (e) => {
    e.preventDefault()
    if (!allocateData.employeeId) {
      toast.error('Please select an employee')
      return
    }
    try {
      await api.post(`/assets/${selectedAsset._id}/allocate`, allocateData)
      toast.success('Asset allocated successfully')
      setShowAllocateModal(false)
      fetchAssets()
      fetchStats()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Allocation failed')
    }
  }

  const openReturn = (asset) => {
    setSelectedAsset(asset)
    setReturnData({ condition: 'good', remarks: '' })
    setShowReturnModal(true)
  }

  const handleReturn = async (e) => {
    e.preventDefault()
    try {
      await api.post(`/assets/${selectedAsset._id}/return`, returnData)
      toast.success('Asset returned successfully')
      setShowReturnModal(false)
      fetchAssets()
      fetchStats()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Return failed')
    }
  }

  const getCategoryIcon = (cat) => CATEGORIES.find(c => c.value === cat)?.icon || '📦'

  if (loading) return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Assets & IT Tracking</h1>
          <p className="text-gray-500 text-sm">Manage company assets, allocations and inventory</p>
        </div>
        <button onClick={() => { setFormData(initialFormData); setIsEditing(false); setShowModal(true) }} className="btn-primary flex items-center gap-2">
          <HiOutlinePlus className="w-5 h-5" /> Add Asset
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
            <p className="text-sm text-gray-500">Total Assets</p>
          </div>
          <div className="card p-4 text-center bg-green-50">
            <p className="text-2xl font-bold text-green-600">{stats.available}</p>
            <p className="text-sm text-gray-500">Available</p>
          </div>
          <div className="card p-4 text-center bg-blue-50">
            <p className="text-2xl font-bold text-blue-600">{stats.allocated}</p>
            <p className="text-sm text-gray-500">Allocated</p>
          </div>
          <div className="card p-4 text-center bg-yellow-50">
            <p className="text-2xl font-bold text-yellow-600">{stats.inRepair}</p>
            <p className="text-sm text-gray-500">In Repair</p>
          </div>
          <div className="card p-4 text-center bg-orange-50">
            <p className="text-2xl font-bold text-orange-600">{stats.warrantyExpiringSoon}</p>
            <p className="text-sm text-gray-500">Warranty Expiring</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-gray-800">₹{(stats.totalValue / 1000).toFixed(0)}K</p>
            <p className="text-sm text-gray-500">Total Value</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input type="text" placeholder="Search assets..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10 w-full" />
          </div>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input w-full md:w-40">
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="allocated">Allocated</option>
            <option value="in-repair">In Repair</option>
            <option value="disposed">Disposed</option>
            <option value="lost">Lost</option>
          </select>
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="input w-full md:w-40">
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.icon} {c.label}</option>)}
          </select>
        </div>
      </div>

      {/* Assets Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Asset</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Category</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Status</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Allocated To</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Condition</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Warranty</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {assets.map(asset => (
                <tr key={asset._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-gray-800">{getCategoryIcon(asset.category)} {asset.name}</p>
                      <p className="text-xs text-gray-500">{asset.assetCode} {asset.serialNumber && `• ${asset.serialNumber}`}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 capitalize text-sm">{asset.category.replace('-', ' ')}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium capitalize ${STATUS_COLORS[asset.status]}`}>
                      {asset.status.replace('-', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {asset.allocatedTo ? (
                      <span>{asset.allocatedTo.firstName} {asset.allocatedTo.lastName}</span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium capitalize ${CONDITION_COLORS[asset.condition]}`}>
                      {asset.condition}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {asset.warrantyExpiry ? (
                      <span className={new Date(asset.warrantyExpiry) < new Date() ? 'text-red-600' : ''}>
                        {new Date(asset.warrantyExpiry).toLocaleDateString('en-IN')}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => handleView(asset)} className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg" title="View">
                        <HiOutlineEye className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleEdit(asset)} className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Edit">
                        <HiOutlinePencil className="w-4 h-4" />
                      </button>
                      {asset.status === 'available' && (
                        <button onClick={() => openAllocate(asset)} className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg" title="Allocate">
                          <HiOutlineUserAdd className="w-4 h-4" />
                        </button>
                      )}
                      {asset.status === 'allocated' && (
                        <button onClick={() => openReturn(asset)} className="p-1.5 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg" title="Return">
                          <HiOutlineArrowLeft className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => handleDelete(asset._id)} className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Delete">
                        <HiOutlineTrash className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {assets.length === 0 && (
                <tr><td colSpan="7" className="px-4 py-12 text-center text-gray-500">No assets found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setFormData(initialFormData); setIsEditing(false) }} title={isEditing ? 'Edit Asset' : 'Add New Asset'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="input-label">Asset Name *</label>
              <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="input" placeholder="e.g., MacBook Pro 14" />
            </div>
            <div>
              <label className="input-label">Category *</label>
              <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="input" required>
                {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.icon} {c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Brand</label>
              <input type="text" value={formData.brand} onChange={(e) => setFormData({ ...formData, brand: e.target.value })} className="input" placeholder="e.g., Apple" />
            </div>
            <div>
              <label className="input-label">Model</label>
              <input type="text" value={formData.model} onChange={(e) => setFormData({ ...formData, model: e.target.value })} className="input" placeholder="e.g., M3 Pro" />
            </div>
            <div>
              <label className="input-label">Serial Number</label>
              <input type="text" value={formData.serialNumber} onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })} className="input" placeholder="Enter serial number" />
            </div>
            <div>
              <label className="input-label">Condition</label>
              <select value={formData.condition} onChange={(e) => setFormData({ ...formData, condition: e.target.value })} className="input">
                <option value="new">New</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="poor">Poor</option>
                <option value="damaged">Damaged</option>
              </select>
            </div>
          </div>

          <div className="border-t pt-4 mt-4">
            <h4 className="font-medium text-gray-700 mb-3">Purchase Details</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="input-label">Purchase Date</label>
                <input type="date" value={formData.purchaseDate} onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })} className="input" />
              </div>
              <div>
                <label className="input-label">Purchase Price (₹)</label>
                <input type="number" value={formData.purchasePrice} onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })} className="input" placeholder="0" />
              </div>
              <div>
                <label className="input-label">Vendor</label>
                <input type="text" value={formData.vendor} onChange={(e) => setFormData({ ...formData, vendor: e.target.value })} className="input" placeholder="Vendor name" />
              </div>
            </div>
          </div>

          <div className="border-t pt-4 mt-4">
            <h4 className="font-medium text-gray-700 mb-3">Warranty / AMC</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="input-label">Warranty Expiry</label>
                <input type="date" value={formData.warrantyExpiry} onChange={(e) => setFormData({ ...formData, warrantyExpiry: e.target.value })} className="input" />
              </div>
              <div>
                <label className="input-label">AMC Expiry</label>
                <input type="date" value={formData.amcExpiry} onChange={(e) => setFormData({ ...formData, amcExpiry: e.target.value })} className="input" />
              </div>
              <div>
                <label className="input-label">AMC Vendor</label>
                <input type="text" value={formData.amcVendor} onChange={(e) => setFormData({ ...formData, amcVendor: e.target.value })} className="input" placeholder="AMC provider" />
              </div>
            </div>
          </div>

          <div>
            <label className="input-label">Location</label>
            <input type="text" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} className="input" placeholder="e.g., Office - Floor 2" />
          </div>

          <div>
            <label className="input-label">Notes</label>
            <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="input" rows="2" placeholder="Additional notes..." />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{isEditing ? 'Update Asset' : 'Add Asset'}</button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="Asset Details" size="lg">
        {selectedAsset && (
          <div className="space-y-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-800">{getCategoryIcon(selectedAsset.category)} {selectedAsset.name}</h3>
                <p className="text-gray-500">{selectedAsset.assetCode}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${STATUS_COLORS[selectedAsset.status]}`}>
                {selectedAsset.status.replace('-', ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-xl">
              <div><p className="text-xs text-gray-500">Category</p><p className="font-medium capitalize">{selectedAsset.category.replace('-', ' ')}</p></div>
              <div><p className="text-xs text-gray-500">Brand</p><p className="font-medium">{selectedAsset.brand || '—'}</p></div>
              <div><p className="text-xs text-gray-500">Model</p><p className="font-medium">{selectedAsset.model || '—'}</p></div>
              <div><p className="text-xs text-gray-500">Serial Number</p><p className="font-medium">{selectedAsset.serialNumber || '—'}</p></div>
              <div><p className="text-xs text-gray-500">Condition</p><p className="font-medium capitalize">{selectedAsset.condition}</p></div>
              <div><p className="text-xs text-gray-500">Location</p><p className="font-medium">{selectedAsset.location || '—'}</p></div>
            </div>

            {selectedAsset.allocatedTo && (
              <div className="p-4 bg-blue-50 rounded-xl">
                <p className="text-xs text-gray-500 mb-1">Currently Allocated To</p>
                <p className="font-medium">{selectedAsset.allocatedTo.firstName} {selectedAsset.allocatedTo.lastName}</p>
                <p className="text-sm text-gray-600">{selectedAsset.allocatedTo.employeeCode}</p>
                {selectedAsset.allocatedDate && <p className="text-xs text-gray-500 mt-1">Since: {new Date(selectedAsset.allocatedDate).toLocaleDateString('en-IN')}</p>}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-500">Purchase Price</p>
                <p className="font-medium">₹{selectedAsset.purchasePrice?.toLocaleString() || 0}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-500">Warranty Expiry</p>
                <p className="font-medium">{selectedAsset.warrantyExpiry ? new Date(selectedAsset.warrantyExpiry).toLocaleDateString('en-IN') : '—'}</p>
              </div>
            </div>

            {selectedAsset.allocationHistory?.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-700 mb-3">Allocation History</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {selectedAsset.allocationHistory.map((h, i) => (
                    <div key={i} className="p-3 bg-gray-50 rounded-lg text-sm">
                      <div className="flex justify-between">
                        <span className="font-medium">{h.employeeName}</span>
                        <span className={`px-2 py-0.5 rounded text-xs ${h.returnedDate ? 'bg-gray-200' : 'bg-blue-100 text-blue-700'}`}>
                          {h.returnedDate ? 'Returned' : 'Current'}
                        </span>
                      </div>
                      <p className="text-gray-500 text-xs mt-1">
                        {new Date(h.allocatedDate).toLocaleDateString('en-IN')}
                        {h.returnedDate && ` — ${new Date(h.returnedDate).toLocaleDateString('en-IN')}`}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Allocate Modal */}
      <Modal isOpen={showAllocateModal} onClose={() => setShowAllocateModal(false)} title="Allocate Asset">
        <form onSubmit={handleAllocate} className="space-y-4">
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="font-medium">{selectedAsset?.name}</p>
            <p className="text-sm text-gray-500">{selectedAsset?.assetCode}</p>
          </div>
          <div>
            <label className="input-label">Select Employee *</label>
            <select value={allocateData.employeeId} onChange={(e) => setAllocateData({ ...allocateData, employeeId: e.target.value })} className="input" required>
              <option value="">Choose employee...</option>
              {employees.map(emp => (
                <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName} ({emp.employeeCode})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="input-label">Expected Return Date</label>
            <input type="date" value={allocateData.expectedReturnDate} onChange={(e) => setAllocateData({ ...allocateData, expectedReturnDate: e.target.value })} className="input" />
          </div>
          <div>
            <label className="input-label">Remarks</label>
            <textarea value={allocateData.remarks} onChange={(e) => setAllocateData({ ...allocateData, remarks: e.target.value })} className="input" rows="2" placeholder="Any notes..." />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={() => setShowAllocateModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Allocate Asset</button>
          </div>
        </form>
      </Modal>

      {/* Return Modal */}
      <Modal isOpen={showReturnModal} onClose={() => setShowReturnModal(false)} title="Return Asset">
        <form onSubmit={handleReturn} className="space-y-4">
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="font-medium">{selectedAsset?.name}</p>
            <p className="text-sm text-gray-500">{selectedAsset?.assetCode} • Currently with {selectedAsset?.allocatedTo?.firstName} {selectedAsset?.allocatedTo?.lastName}</p>
          </div>
          <div>
            <label className="input-label">Condition at Return *</label>
            <select value={returnData.condition} onChange={(e) => setReturnData({ ...returnData, condition: e.target.value })} className="input" required>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
              <option value="damaged">Damaged</option>
            </select>
          </div>
          <div>
            <label className="input-label">Remarks</label>
            <textarea value={returnData.remarks} onChange={(e) => setReturnData({ ...returnData, remarks: e.target.value })} className="input" rows="2" placeholder="Any issues or notes..." />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={() => setShowReturnModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Mark as Returned</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
