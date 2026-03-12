import React, { useState, useEffect } from 'react';
import { TableCard, DataTable } from '../../components/DataTable';
import { LineChart, BarChart, PieChart } from '../../components/Charts';
import api from '../../utils/api';

const AttendanceAnalyticsDashboard = () => {
  const [absenteeism, setAbsenteeism] = useState(null);
  const [punctuality, setPunctuality] = useState(null);
  const [shifts, setShifts] = useState(null);
  const [wfh, setWfh] = useState(null);
  const [overtime, setOvertime] = useState(null);
  const [compliance, setCompliance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTab, setSelectedTab] = useState('overview');

  useEffect(() => {
    const fetchAttendanceAnalytics = async () => {
      try {
        setLoading(true);
        const [abs, punc, sh, w, ot, comp] = await Promise.all([
          api.get('/analytics/attendance/absenteeism'),
          api.get('/analytics/attendance/on-time-arrival'),
          api.get('/analytics/attendance/shift-utilization'),
          api.get('/analytics/attendance/wfh-analysis'),
          api.get('/analytics/attendance/overtime-analysis'),
          api.get('/analytics/attendance/compliance'),
        ]);

        setAbsenteeism(abs.data);
        setPunctuality(punc.data);
        setShifts(sh.data);
        setWfh(w.data);
        setOvertime(ot.data);
        setCompliance(comp.data);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAttendanceAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'absenteeism', label: 'Absenteeism', icon: '❌' },
    { id: 'punctuality', label: 'Punctuality', icon: '✓' },
    { id: 'shifts', label: 'Shift Util.', icon: '⏰' },
    { id: 'wfh', label: 'WFH', icon: '🏠' },
    { id: 'overtime', label: 'Overtime', icon: '⏱️' },
    { id: 'compliance', label: 'Compliance', icon: '✅' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Attendance Analytics</h1>
          <p className="text-gray-600 mt-2">Attendance patterns and shift analysis</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-lg border border-gray-200 p-2 mb-8 overflow-x-auto">
          <div className="flex gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedTab(tab.id)}
                className={`px-4 py-2 rounded-lg whitespace-nowrap text-sm font-medium transition-colors ${
                  selectedTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Overview */}
        {selectedTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">Absenteeism Rate</p>
                <p className="text-3xl font-bold text-red-600 mt-2">
                  {(absenteeism?.absenteeismRate || 0).toFixed(2)}%
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">On-Time Percentage</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {(punctuality?.onTimePercentage || 0).toFixed(2)}%
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Total WFH Days</p>
                <p className="text-3xl font-bold text-blue-600 mt-2">
                  {Math.round(wfh?.totalWFHDays || 0)}
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Compliance Score</p>
                <p className="text-3xl font-bold text-purple-600 mt-2">
                  {(compliance?.complianceScore || 0).toFixed(1)}%
                </p>
              </TableCard>
            </div>
          </div>
        )}

        {/* Absenteeism */}
        {selectedTab === 'absenteeism' && absenteeism && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">Overall Absenteeism Rate</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {(absenteeism.absenteeismRate || 0).toFixed(2)}%
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Total Absent Days</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {Math.round(absenteeism.totalAbsentDays)}
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Habitual Absentees</p>
                <p className="text-3xl font-bold text-red-600 mt-2">
                  {absenteeism.habitualAbsentees?.length || 0}
                </p>
              </TableCard>
            </div>

            {absenteeism.departmentWiseAbsenteeism?.length > 0 && (
              <TableCard title="Absenteeism by Department">
                <BarChart
                  data={absenteeism.departmentWiseAbsenteeism.map(d => ({
                    name: d.department,
                    value: parseFloat((d.absenteeismRate || 0).toFixed(2))
                  }))}
                  xKey="name"
                  yKey="value"
                  color="#ef4444"
                />
              </TableCard>
            )}

            {absenteeism.habitualAbsentees?.length > 0 && (
              <TableCard title="Habitual Absentees (≥3 Absences)">
                <div className="space-y-2">
                  {absenteeism.habitualAbsentees.slice(0, 10).map((emp, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium">{emp.employeeName}</span>
                      <span className="text-sm bg-red-100 text-red-700 px-3 py-1 rounded">
                        {emp.absentCount} absences
                      </span>
                    </div>
                  ))}
                </div>
              </TableCard>
            )}
          </div>
        )}

        {/* Punctuality */}
        {selectedTab === 'punctuality' && punctuality && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">On-Time Percentage</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {(punctuality.onTimePercentage || 0).toFixed(2)}%
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Total Late Arrivals</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {punctuality.totalLateArrivals || 0}
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Avg Lateness (mins)</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {Math.round(punctuality.avgLatenessInMinutes || 0)}
                </p>
              </TableCard>
            </div>

            {punctuality.frequentLateComer?.length > 0 && (
              <TableCard title="Frequent Late Comers">
                <div className="space-y-2">
                  {punctuality.frequentLateComer.slice(0, 8).map((emp, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium">{emp.employeeName}</span>
                      <span className="text-sm text-yellow-700">
                        {emp.lateCount} times, {Math.round(emp.avgLateness)} min avg
                      </span>
                    </div>
                  ))}
                </div>
              </TableCard>
            )}
          </div>
        )}

        {/* Shift Utilization */}
        {selectedTab === 'shifts' && shifts && (
          <div className="space-y-6">
            {shifts.shiftWiseUtilization?.length > 0 && (
              <TableCard title="Shift Utilization">
                <BarChart
                  data={shifts.shiftWiseUtilization.map(s => ({
                    name: s.shiftName,
                    value: parseFloat((s.utilizationPercent || 0).toFixed(2))
                  }))}
                  xKey="name"
                  yKey="value"
                  color="#0ea5e9"
                />
              </TableCard>
            )}

            {shifts.shiftWiseBreakdown?.length > 0 && (
              <TableCard title="Shift-wise Breakdown">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-6 py-3 text-left text-sm font-semibold">Shift</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold">Present</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold">Absent</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold">WFH</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold">Utilization %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shifts.shiftWiseBreakdown.map((shift, idx) => (
                        <tr key={idx} className="border-b hover:bg-gray-50">
                          <td className="px-6 py-4 font-medium">{shift.shiftName}</td>
                          <td className="px-6 py-4">{shift.present}</td>
                          <td className="px-6 py-4">{shift.absent}</td>
                          <td className="px-6 py-4">{shift.wfh}</td>
                          <td className="px-6 py-4">
                            <span className="text-green-600 font-semibold">{(shift.utilizationPercent || 0).toFixed(2)}%</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </TableCard>
            )}
          </div>
        )}

        {/* WFH Analysis */}
        {selectedTab === 'wfh' && wfh && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">Total WFH Days</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {Math.round(wfh.totalWFHDays)}
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Avg WFH per Employee</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {(wfh.avgWFHPerEmployee || 0).toFixed(1)}
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Employees with WFH</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {wfh.employeesWithWFH || 0}
                </p>
              </TableCard>
            </div>

            {wfh.departmentWiseWFH?.length > 0 && (
              <TableCard title="WFH Distribution by Department">
                <BarChart
                  data={wfh.departmentWiseWFH.map(d => ({
                    name: d.department,
                    value: d.totalWFHDays
                  }))}
                  xKey="name"
                  yKey="value"
                  color="#06b6d4"
                />
              </TableCard>
            )}

            {wfh.topWFHUsers?.length > 0 && (
              <TableCard title="Top WFH Users">
                <div className="space-y-2">
                  {wfh.topWFHUsers.slice(0, 8).map((emp, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium">{emp.employeeName}</span>
                      <span className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded">
                        {emp.wfhDays} days
                      </span>
                    </div>
                  ))}
                </div>
              </TableCard>
            )}
          </div>
        )}

        {/* Overtime */}
        {selectedTab === 'overtime' && overtime && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">Total Overtime Days</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {Math.round(overtime.totalOvertimeDays || 0)}
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Total Overtime Hours</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {Math.round(overtime.totalOvertimeHours || 0)}
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Avg Hours per Employee</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {(overtime.avgOvertimeHours || 0).toFixed(1)}
                </p>
              </TableCard>
            </div>

            {overtime.highOvertimeWorkers?.length > 0 && (
              <TableCard title="High Overtime Workers">
                <div className="space-y-2">
                  {overtime.highOvertimeWorkers.slice(0, 10).map((emp, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border-l-4 border-orange-400">
                      <span className="font-medium">{emp.employeeName}</span>
                      <span className="text-sm text-orange-700">
                        {emp.totalHours} hours, {emp.avgHours.toFixed(1)} hrs avg
                      </span>
                    </div>
                  ))}
                </div>
              </TableCard>
            )}
          </div>
        )}

        {/* Compliance */}
        {selectedTab === 'compliance' && compliance && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">Compliance Score</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {(compliance.complianceScore || 0).toFixed(1)}%
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Absenteeism Rate</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {(compliance.absenteeismRate || 0).toFixed(2)}%
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Late Records</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {compliance.lateRecords || 0}
                </p>
              </TableCard>
            </div>

            {compliance.policyCoverage && (
              <TableCard title="Policy Coverage">
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                    <span className="font-medium">Data Accuracy</span>
                    <span className="text-lg font-bold text-green-600">
                      {(compliance.policyCoverage.dataAccuracy || 0).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                    <span className="font-medium">Policy Adherence</span>
                    <span className="text-lg font-bold text-green-600">
                      {(compliance.policyCoverage.policyAdherence || 0).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </TableCard>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendanceAnalyticsDashboard;
