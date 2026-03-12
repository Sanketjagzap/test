import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function PunchExceptionManagement() {
  const [exceptions, setExceptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');

  useEffect(() => {
    fetchExceptions();
  }, [filter]);

  const fetchExceptions = async () => {
    try {
      const response = await api.get(`/punch-exceptions?status=${filter}`);
      setExceptions(response.data.exceptions || []);
    } catch (error) {
      console.error('Error fetching exceptions:', error);
    } finally {
      setLoading(false);
    }
  };

  const approveException = async (exceptionId) => {
    try {
      await api.put(`/punch-exceptions/${exceptionId}/approve`);
      fetchExceptions();
      alert('Exception approved and attendance auto-corrected');
    } catch (error) {
      console.error('Error approving exception:', error);
      alert(error.response?.data?.message || 'Error approving exception');
    }
  };

  const rejectException = async (exceptionId) => {
    try {
      await api.put(`/punch-exceptions/${exceptionId}/reject`, { remarks: 'Rejected by HR' });
      fetchExceptions();
    } catch (error) {
      console.error('Error rejecting exception:', error);
    }
  };

  const getExceptionColor = (type) => {
    const colors = {
      'missed-punch': 'bg-red-100 text-red-800',
      'duplicate-punch': 'bg-yellow-100 text-yellow-800',
      'late-checkin': 'bg-orange-100 text-orange-800',
      'early-checkout': 'bg-blue-100 text-blue-800',
      'mismatch': 'bg-purple-100 text-purple-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-3xl font-bold">Punch Exception Management</h2>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {['pending', 'approved', 'rejected', 'auto-corrected'].map(status => (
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

      {/* Exceptions table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left">Employee</th>
              <th className="px-6 py-3 text-left">Date</th>
              <th className="px-6 py-3 text-left">Type</th>
              <th className="px-6 py-3 text-left">Details</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {exceptions.map(exception => (
              <tr key={exception._id} className="border-t hover:bg-gray-50">
                <td className="px-6 py-3 font-medium">
                  {exception.employee?.firstName} {exception.employee?.lastName}
                </td>
                <td className="px-6 py-3">{new Date(exception.date).toLocaleDateString()}</td>
                <td className="px-6 py-3">
                  <span className={`px-2 py-1 rounded text-sm font-medium ${getExceptionColor(exception.type)}`}>
                    {exception.type.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                  </span>
                </td>
                <td className="px-6 py-3">
                  <div className="text-sm text-gray-600">
                    {exception.actualCheckIn && (
                      <p>Check-in: {new Date(exception.actualCheckIn).toLocaleTimeString()}</p>
                    )}
                    {exception.actualCheckOut && (
                      <p>Check-out: {new Date(exception.actualCheckOut).toLocaleTimeString()}</p>
                    )}
                    {exception.description && <p>{exception.description}</p>}
                  </div>
                </td>
                <td className="px-6 py-3">
                  <span className={`px-2 py-1 rounded text-sm font-medium ${
                    exception.status === 'approved' ? 'bg-green-100 text-green-800' :
                    exception.status === 'auto-corrected' ? 'bg-blue-100 text-blue-800' :
                    exception.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {exception.status.charAt(0).toUpperCase() + exception.status.slice(1)}
                  </span>
                </td>
                <td className="px-6 py-3 space-x-2">
                  {exception.status === 'pending' && (
                    <>
                      <button
                        onClick={() => approveException(exception._id)}
                        className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => rejectException(exception._id)}
                        className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {loading && <p className="text-center text-gray-500">Loading...</p>}
      {!loading && exceptions.length === 0 && (
        <p className="text-center text-gray-500 py-8">No exceptions found</p>
      )}
    </div>
  );
}
