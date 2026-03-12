import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function LeaveManagement() {
  const [leaves, setLeaves] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [appliedLeaves, setAppliedLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');

  useEffect(() => {
    fetchLeaves();
    fetchPolicies();
  }, [filter]);

  const fetchLeaves = async () => {
    try {
      const response = await api.get(`/leaves?status=${filter}`);
      setLeaves(response.data.leaves || []);
    } catch (error) {
      console.error('Error fetching leaves:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPolicies = async () => {
    try {
      const response = await api.get('/leave-policies');
      setPolicies(response.data.policies || []);
    } catch (error) {
      console.error('Error fetching policies:', error);
    }
  };

  const approveLeave = async (leaveId, level) => {
    try {
      const endpoint = level === 'manager' ? '/approve-manager' : '/approve-hr';
      await api.put(`/leaves/${leaveId}${endpoint}`);
      fetchLeaves();
    } catch (error) {
      console.error('Error approving leave:', error);
      alert(error.response?.data?.message || 'Error approving leave');
    }
  };

  const rejectLeave = async (leaveId) => {
    const reason = prompt('Enter rejection reason:');
    if (!reason) return;
    
    try {
      await api.put(`/leaves/${leaveId}/reject`, { rejectionReason: reason });
      fetchLeaves();
    } catch (error) {
      console.error('Error rejecting leave:', error);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-3xl font-bold">Leave Management</h2>

      {/* Filter buttons */}
      <div className="flex gap-2">
        {['pending', 'manager-approved', 'approved', 'rejected'].map(status => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded font-medium ${
              filter === status 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {/* Leaves table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left">Employee</th>
              <th className="px-6 py-3 text-left">Leave Type</th>
              <th className="px-6 py-3 text-left">From Date</th>
              <th className="px-6 py-3 text-left">To Date</th>
              <th className="px-6 py-3 text-left">Days</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {leaves.map(leave => (
              <tr key={leave._id} className="border-t hover:bg-gray-50">
                <td className="px-6 py-3">{leave.employee?.firstName} {leave.employee?.lastName}</td>
                <td className="px-6 py-3">
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                    {leave.leaveType}
                  </span>
                </td>
                <td className="px-6 py-3">{new Date(leave.fromDate).toLocaleDateString()}</td>
                <td className="px-6 py-3">{new Date(leave.toDate).toLocaleDateString()}</td>
                <td className="px-6 py-3">{leave.totalDays}</td>
                <td className="px-6 py-3">
                  <span className={`px-2 py-1 rounded text-sm font-medium ${
                    leave.status === 'approved' ? 'bg-green-100 text-green-800' :
                    leave.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    leave.status === 'manager-approved' ? 'bg-blue-100 text-blue-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {leave.status}
                  </span>
                </td>
                <td className="px-6 py-3 space-x-2">
                  {leave.status === 'pending' && (
                    <>
                      <button
                        onClick={() => approveLeave(leave._id, 'manager')}
                        className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                      >
                        Manager Approve
                      </button>
                      <button
                        onClick={() => rejectLeave(leave._id)}
                        className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {leave.status === 'manager-approved' && (
                    <button
                      onClick={() => approveLeave(leave._id, 'hr')}
                      className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                    >
                      Final Approve
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Leave policies section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-xl font-bold mb-4">Leave Policies</h3>
        <div className="space-y-3">
          {policies.slice(0, 5).map(policy => (
            <div key={policy._id} className="p-3 border rounded bg-gray-50">
              <div className="font-semibold text-blue-700">{policy.leaveType.toUpperCase()}</div>
              <p className="text-sm text-gray-600">Max days: {policy.maxDaysPerYear} | Encashment: {policy.encashmentAllowed ? 'Yes' : 'No'}</p>
            </div>
          ))}
        </div>
      </div>

      {loading && <p className="text-center text-gray-500">Loading...</p>}
    </div>
  );
}
