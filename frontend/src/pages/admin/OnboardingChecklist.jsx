import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function OnboardingChecklistView() {
  const [checklists, setChecklists] = useState([]);
  const [selectedChecklist, setSelectedChecklist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ employeeId: '', targetCompletionDate: '' });

  useEffect(() => {
    fetchChecklists();
  }, []);

  const fetchChecklists = async () => {
    try {
      const response = await api.get('/onboarding?status=pending');
      setChecklists(response.data.checklists || []);
    } catch (error) {
      console.error('Error fetching checklists:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateChecklist = async (e) => {
    e.preventDefault();
    try {
      await api.post('/onboarding', {
        employeeId: formData.employeeId,
        targetCompletionDate: formData.targetCompletionDate,
        checklistItems: [
          { task: 'Complete orientation', category: 'training', status: 'pending' },
          { task: 'IT setup and access', category: 'access', status: 'pending' },
          { task: 'Collect documents', category: 'documents', status: 'pending' },
          { task: 'Issue ID card', category: 'documentation', status: 'pending' }
        ]
      });
      setFormData({ employeeId: '', targetCompletionDate: '' });
      fetchChecklists();
    } catch (error) {
      console.error('Error creating checklist:', error);
    }
  };

  const updateChecklistItem = async (checklistId, itemIndex, status) => {
    try {
      await api.put(`/onboarding/${checklistId}/items/${itemIndex}`, { status });
      fetchChecklists();
    } catch (error) {
      console.error('Error updating item:', error);
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      <h2 className="text-2xl font-bold mb-6">Employee Onboarding Checklists</h2>

      {/* Create new checklist form */}
      <form onSubmit={handleCreateChecklist} className="mb-8 p-4 bg-gray-50 rounded">
        <h3 className="text-lg font-semibold mb-4">Create New Checklist</h3>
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
            type="date"
            value={formData.targetCompletionDate}
            onChange={(e) => setFormData({ ...formData, targetCompletionDate: e.target.value })}
            className="px-3 py-2 border rounded"
          />
        </div>
        <button type="submit" className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
          Create Checklist
        </button>
      </form>

      {/* Checklists list */}
      <div className="space-y-4">
        {checklists.map((checklist) => (
          <div key={checklist._id} className="p-4 border rounded-lg">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold">{checklist.employee?.firstName} {checklist.employee?.lastName}</h3>
              <span className={`px-3 py-1 rounded text-sm font-medium ${
                checklist.overallStatus === 'completed' ? 'bg-green-100 text-green-800' :
                checklist.overallStatus === 'in-progress' ? 'bg-yellow-100 text-yellow-800' :
                'bg-blue-100 text-blue-800'
              }`}>
                {checklist.overallStatus}
              </span>
            </div>

            {checklist.checklistItems.map((item, idx) => (
              <div key={idx} className="flex items-center gap-4 mb-3 p-2 bg-gray-50 rounded">
                <select
                  value={item.status}
                  onChange={(e) => updateChecklistItem(checklist._id, idx, e.target.value)}
                  className="px-2 py-1 border rounded"
                >
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="skipped">Skipped</option>
                </select>
                <span className="flex-1">{item.task}</span>
                <span className="text-sm text-gray-500">{item.category}</span>
              </div>
            ))}
          </div>
        ))}
      </div>

      {loading && <p className="text-center text-gray-500 mt-4">Loading...</p>}
      {!loading && checklists.length === 0 && (
        <p className="text-center text-gray-500 mt-4">No pending checklists</p>
      )}
    </div>
  );
}
