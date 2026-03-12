import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function SelfieAttendance() {
  const [selfies, setSelfies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchSelfies();
  }, [filter]);

  const fetchSelfies = async () => {
    try {
      const response = await api.get(`/selfie-attendance?type=${filter === 'all' ? '' : filter}`);
      setSelfies(response.data.selfies || []);
    } catch (error) {
      console.error('Error fetching selfies:', error);
    } finally {
      setLoading(false);
    }
  };

  const verifySelfie = async (selfieId) => {
    try {
      await api.put(`/selfie-attendance/${selfieId}/verify`);
      fetchSelfies();
      alert('Selfie verified successfully');
    } catch (error) {
      console.error('Error verifying selfie:', error);
    }
  };

  const rejectSelfie = async (selfieId) => {
    try {
      await api.put(`/selfie-attendance/${selfieId}/reject`);
      fetchSelfies();
    } catch (error) {
      console.error('Error rejecting selfie:', error);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-3xl font-bold">Selfie-Based Attendance Verification</h2>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {['all', 'check-in', 'check-out'].map(type => (
          <button
            key={type}
            onClick={() => setFilter(type)}
            className={`px-4 py-2 rounded font-medium ${
              filter === type
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {type.charAt(0).toUpperCase() + type.slice(1).replace('-', ' ')}
          </button>
        ))}
      </div>

      {/* Selfie cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {selfies.map(selfie => (
          <div key={selfie._id} className="bg-white rounded-lg shadow overflow-hidden">
            {/* Selfie image placeholder */}
            <div className="h-48 bg-gray-200 flex items-center justify-center">
              {selfie.selfieImagePath ? (
                <img
                  src={selfie.selfieImagePath}
                  alt="Selfie"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-gray-500">📸 Image</span>
              )}
            </div>

            {/* Details */}
            <div className="p-4">
              <div className="mb-4">
                <p className="font-bold text-lg">
                  {selfie.employee?.firstName} {selfie.employee?.lastName}
                </p>
                <p className="text-sm text-gray-600">{selfie.employee?.employeeCode}</p>
              </div>

              <div className="space-y-2 text-sm mb-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Type:</span>
                  <span className="font-medium">
                    {selfie.type === 'check-in' ? '📥 Check-In' : '📤 Check-Out'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Time:</span>
                  <span className="font-medium">
                    {new Date(selfie.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Verified:</span>
                  <span className={`font-medium ${
                    selfie.verified ? 'text-green-600' : 'text-yellow-600'
                  }`}>
                    {selfie.verified ? '✓ Yes' : '⏳ Pending'}
                  </span>
                </div>
                {selfie.geofenceVerified && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Location:</span>
                    <span className="font-medium text-green-600">✓ Verified</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              {!selfie.verified && (
                <div className="flex gap-2">
                  <button
                    onClick={() => verifySelfie(selfie._id)}
                    className="flex-1 px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm font-medium"
                  >
                    Verify
                  </button>
                  <button
                    onClick={() => rejectSelfie(selfie._id)}
                    className="flex-1 px-3 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm font-medium"
                  >
                    Reject
                  </button>
                </div>
              )}
              {selfie.verified && (
                <div className="px-3 py-2 bg-green-50 text-green-700 rounded text-sm font-medium text-center">
                  ✓ Verified
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {loading && <p className="text-center text-gray-500">Loading...</p>}
      {!loading && selfies.length === 0 && (
        <p className="text-center text-gray-500 py-8">No selfie records found</p>
      )}
    </div>
  );
}
