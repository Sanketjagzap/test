import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function KPIManagement() {
  const [kpis, setKpis] = useState([]);
  const [formData, setFormData] = useState({
    employeeId: '',
    kpiName: '',
    targetValue: '',
    weight: '',
    period: 'monthly'
  });
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchKPIs();
  }, []);

  const fetchKPIs = async () => {
    try {
      const response = await api.get('/kpi');
      setKpis(response.data.kpis || []);
    } catch (error) {
      console.error('Error fetching KPIs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveKPI = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        targetValue: parseFloat(formData.targetValue),
        weight: parseFloat(formData.weight),
        startDate: new Date(),
        endDate: new Date(new Date().getTime() + 90 * 24 * 60 * 60 * 1000) // 90 days
      };

      if (editingId) {
        await api.put(`/kpi/${editingId}`, payload);
      } else {
        await api.post('/kpi', payload);
      }

      setFormData({
        employeeId: '',
        kpiName: '',
        targetValue: '',
        weight: '',
        period: 'monthly'
      });
      setEditingId(null);
      fetchKPIs();
    } catch (error) {
      console.error('Error saving KPI:', error);
      alert(error.response?.data?.message || 'Error saving KPI');
    }
  };

  const updateKPIActual = async (kpiId, actualValue) => {
    try {
      await api.put(`/kpi/${kpiId}/actual`, { actualValue: parseFloat(actualValue) });
      fetchKPIs();
    } catch (error) {
      console.error('Error updating KPI:', error);
    }
  };

  const deleteKPI = async (kpiId) => {
    if (window.confirm('Are you sure?')) {
      try {
        await api.delete(`/kpi/${kpiId}`);
        fetchKPIs();
      } catch (error) {
        console.error('Error deleting KPI:', error);
      }
    }
  };

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-3xl font-bold">Key Performance Indicators (KPI)</h2>

      {/* Form */}
      <form onSubmit={handleSaveKPI} className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">{editingId ? 'Edit KPI' : 'Create New KPI'}</h3>
        <div className="grid grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Employee ID"
            value={formData.employeeId}
            onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
            className="px-3 py-2 border rounded"
            required
          />
          <input
            type="text"
            placeholder="KPI Name (e.g., Sales Target)"
            value={formData.kpiName}
            onChange={(e) => setFormData({ ...formData, kpiName: e.target.value })}
            className="px-3 py-2 border rounded"
            required
          />
          <input
            type="number"
            placeholder="Target Value"
            value={formData.targetValue}
            onChange={(e) => setFormData({ ...formData, targetValue: e.target.value })}
            className="px-3 py-2 border rounded"
            required
          />
          <input
            type="number"
            placeholder="Weight (%)"
            min="0" max="100"
            value={formData.weight}
            onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
            className="px-3 py-2 border rounded"
            required
          />
          <select
            value={formData.period}
            onChange={(e) => setFormData({ ...formData, period: e.target.value })}
            className="px-3 py-2 border rounded"
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
        <div className="mt-4 flex gap-2">
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
            {editingId ? 'Update KPI' : 'Create KPI'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setFormData({
                  employeeId: '',
                  kpiName: '',
                  targetValue: '',
                  weight: '',
                  period: 'monthly'
                });
              }}
              className="px-4 py-2 bg-gray-400 text-white rounded hover:bg-gray-500"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* KPIs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {kpis.map(kpi => (
          <div key={kpi._id} className="bg-white p-6 rounded-lg shadow border-l-4 border-blue-600">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h4 className="font-bold text-lg">{kpi.kpiName}</h4>
                <p className="text-gray-600">{kpi.employee?.firstName} {kpi.employee?.lastName}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => alert('Edit functionality not yet implemented')}
                  className="text-blue-600 hover:text-blue-800"
                >
                  Edit
                </button>
                <button
                  onClick={() => deleteKPI(kpi._id)}
                  className="text-red-600 hover:text-red-800"
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium">Progress</span>
                  <span>{kpi.achievement?.toFixed(1) || 0}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${Math.min(kpi.achievement || 0, 100)}%` }}
                  ></div>
                </div>
              </div>

              <div className="grid grid-cols-2 text-sm">
                <div>
                  <p className="text-gray-600">Target</p>
                  <p className="font-semibold">{kpi.targetValue}</p>
                </div>
                <div>
                  <p className="text-gray-600">Actual</p>
                  <p className="font-semibold">{kpi.actualValue || '-'}</p>
                </div>
              </div>

              <div className="pt-3 border-t">
                <input
                  type="number"
                  placeholder="Update actual value"
                  defaultValue={kpi.actualValue || ''}
                  onBlur={(e) => {
                    if (e.target.value) {
                      updateKPIActual(kpi._id, e.target.value);
                    }
                  }}
                  className="w-full px-2 py-1 border rounded text-sm"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {loading && <p className="text-center text-gray-500">Loading...</p>}
      {!loading && kpis.length === 0 && (
        <p className="text-center text-gray-500">No KPIs created yet</p>
      )}
    </div>
  );
}
