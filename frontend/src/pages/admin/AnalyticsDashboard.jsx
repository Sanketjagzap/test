import React, { useState, useEffect } from 'react';
import { DataTable, TableCard } from '../../components/DataTable';
import { LineChart, BarChart, PieChart } from '../../components/Charts';
import api from '../../utils/api';

const HRAnalyticsDashboard = () => {
  const [workforceSummary, setWorkforceSummary] = useState(null);
  const [attritionMetrics, setAttritionMetrics] = useState(null);
  const [attendanceMetrics, setAttendanceMetrics] = useState(null);
  const [leaveAnalytics, setLeaveAnalytics] = useState(null);
  const [demographics, setDemographics] = useState(null);
  const [complianceMetrics, setComplianceMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMetric, setSelectedMetric] = useState('workforce');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const [wf, att, attend, lv, dem, comp] = await Promise.all([
          api.get('/analytics/hr/workforce-summary'),
          api.get('/analytics/hr/attrition-metrics'),
          api.get('/analytics/hr/attendance-metrics'),
          api.get('/analytics/hr/leave-analytics'),
          api.get('/analytics/hr/employee-demographics'),
          api.get('/analytics/hr/compliance-metrics'),
        ]);

        setWorkforceSummary(wf.data);
        setAttritionMetrics(att.data);
        setAttendanceMetrics(attend.data);
        setLeaveAnalytics(lv.data);
        setDemographics(dem.data);
        setComplianceMetrics(comp.data);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const metricsNav = [
    { id: 'workforce', label: 'Workforce', icon: '👥' },
    { id: 'attrition', label: 'Attrition', icon: '📉' },
    { id: 'attendance', label: 'Attendance', icon: '✓' },
    { id: 'leave', label: 'Leave', icon: '📅' },
    { id: 'demographics', label: 'Demographics', icon: '📊' },
    { id: 'compliance', label: 'Compliance', icon: '✅' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">HR Analytics</h1>
          <p className="text-gray-600 mt-2">Comprehensive workforce analytics and insights</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg border border-gray-200 p-2 mb-8 overflow-x-auto">
          <div className="flex gap-2">
            {metricsNav.map((metric) => (
              <button
                key={metric.id}
                onClick={() => setSelectedMetric(metric.id)}
                className={`px-4 py-2 rounded-lg whitespace-nowrap text-sm font-medium transition-colors ${
                  selectedMetric === metric.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {metric.icon} {metric.label}
              </button>
            ))}
          </div>
        </div>

        {/* Workforce Analytics */}
        {selectedMetric === 'workforce' && workforceSummary && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">Total Employees</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{workforceSummary.totalEmployees}</p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Active Employees</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{workforceSummary.activeEmployees}</p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">New Joiners (Month)</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{workforceSummary.newJoiners}</p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">On Probation</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{workforceSummary.onProbation}</p>
              </TableCard>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TableCard title="Workforce by Department">
                {workforceSummary.departmentDistribution?.length > 0 && (
                  <BarChart
                    data={workforceSummary.departmentDistribution.map(d => ({
                      name: d._id,
                      value: d.count
                    }))}
                    xKey="name"
                    yKey="value"
                    color="#2563eb"
                  />
                )}
              </TableCard>

              <TableCard title="Designation Distribution">
                {workforceSummary.designationDistribution?.length > 0 && (
                  <PieChart
                    data={workforceSummary.designationDistribution.map(d => ({
                      label: d._id,
                      value: d.count
                    }))}
                    xKey="label"
                    yKey="value"
                  />
                )}
              </TableCard>
            </div>
          </div>
        )}

        {/* Attrition Analytics */}
        {selectedMetric === 'attrition' && attritionMetrics && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">Attrition Rate</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{(attritionMetrics.attritionRate || 0).toFixed(2)}%</p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Total Exits (12 months)</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{attritionMetrics.totalExits}</p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Average Headcount</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{Math.round(attritionMetrics.avgHeadcount)}</p>
              </TableCard>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TableCard title="Monthly Exit Trend">
                {attritionMetrics.monthlyTrend?.length > 0 && (
                  <LineChart
                    data={attritionMetrics.monthlyTrend.map(d => ({
                      month: `${d.month} ${d.year}`,
                      value: d.exitCount
                    }))}
                    xKey="month"
                    yKey="value"
                    color="#ef4444"
                  />
                )}
              </TableCard>

              <TableCard title="Exits by Reason">
                {attritionMetrics.exitsByReason?.length > 0 && (
                  <PieChart
                    data={attritionMetrics.exitsByReason.map(d => ({
                      label: d.reason,
                      value: d.count
                    }))}
                    xKey="label"
                    yKey="value"
                  />
                )}
              </TableCard>
            </div>

            {attritionMetrics.exitsByDepartment?.length > 0 && (
              <TableCard title="Exits by Department">
                <BarChart
                  data={attritionMetrics.exitsByDepartment.map(d => ({
                    name: d._id,
                    value: d.exitCount
                  }))}
                  xKey="name"
                  yKey="value"
                  color="#f59e0b"
                />
              </TableCard>
            )}
          </div>
        )}

        {/* Attendance Analytics */}
        {selectedMetric === 'attendance' && attendanceMetrics && (
          <div className="space-y-6">
            <TableCard title="Department-wise Attendance">
              {attendanceMetrics.departmentAttendance?.length > 0 && (
                <BarChart
                  data={attendanceMetrics.departmentAttendance.map(d => ({
                    name: d.department,
                    value: parseFloat((d.attendancePercentage || 0).toFixed(2))
                  }))}
                  xKey="name"
                  yKey="value"
                  color="#10b981"
                />
              )}
            </TableCard>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TableCard title="Daily Attendance Trend">
                {attendanceMetrics.dailyTrend?.length > 0 && (
                  <LineChart
                    data={attendanceMetrics.dailyTrend.slice(-30).map(d => ({
                      date: new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
                      value: d.percentage
                    }))}
                    xKey="date"
                    yKey="value"
                    color="#0ea5e9"
                  />
                )}
              </TableCard>

              <TableCard title="Low Attendance Employees">
                {attendanceMetrics.lowAttendanceEmployees?.length > 0 && (
                  <div className="space-y-2">
                    {attendanceMetrics.lowAttendanceEmployees.slice(0, 5).map((emp, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                        <span className="font-medium">{emp.employeeName}</span>
                        <span className="text-sm text-red-600 font-semibold">{(emp.attendancePercentage || 0).toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                )}
              </TableCard>
            </div>
          </div>
        )}

        {/* Leave Analytics */}
        {selectedMetric === 'leave' && leaveAnalytics && (
          <div className="space-y-6">
            <TableCard title="Leave Usage by Type">
              {leaveAnalytics.leaveByType?.length > 0 && (
                <BarChart
                  data={leaveAnalytics.leaveByType.map(d => ({
                    name: d._id,
                    value: d.totalDays
                  }))}
                  xKey="name"
                  yKey="value"
                  color="#8b5cf6"
                />
              )}
            </TableCard>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TableCard title="Leave Approvals">
                {leaveAnalytics.approvalRate && (
                  <PieChart
                    data={[
                      { label: 'Approved', value: leaveAnalytics.approvalRate.approved },
                      { label: 'Rejected', value: leaveAnalytics.approvalRate.rejected },
                      { label: 'Pending', value: leaveAnalytics.approvalRate.pending }
                    ]}
                    xKey="label"
                    yKey="value"
                  />
                )}
              </TableCard>

              <TableCard title="Top Leave Users">
                {leaveAnalytics.topLeaveUsers?.length > 0 && (
                  <div className="space-y-2">
                    {leaveAnalytics.topLeaveUsers.slice(0, 5).map((emp, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                        <span className="font-medium">{emp.employeeName}</span>
                        <span className="text-sm bg-purple-100 text-purple-700 px-3 py-1 rounded">{emp.totalDays} days</span>
                      </div>
                    ))}
                  </div>
                )}
              </TableCard>
            </div>
          </div>
        )}

        {/* Demographics Analytics */}
        {selectedMetric === 'demographics' && demographics && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TableCard title="Age Distribution">
                {demographics.ageDistribution?.length > 0 && (
                  <BarChart
                    data={demographics.ageDistribution.map(d => ({
                      name: d.ageGroup,
                      value: d.count
                    }))}
                    xKey="name"
                    yKey="value"
                    color="#06b6d4"
                  />
                )}
              </TableCard>

              <TableCard title="Gender Distribution">
                {demographics.genderDistribution?.length > 0 && (
                  <PieChart
                    data={demographics.genderDistribution.map(d => ({
                      label: d._id,
                      value: d.count
                    }))}
                    xKey="label"
                    yKey="value"
                  />
                )}
              </TableCard>

              <TableCard title="Location Distribution">
                {demographics.locationDistribution?.length > 0 && (
                  <BarChart
                    data={demographics.locationDistribution.slice(0, 8).map(d => ({
                      name: d._id,
                      value: d.count
                    }))}
                    xKey="name"
                    yKey="value"
                    color="#14b8a6"
                  />
                )}
              </TableCard>

              <TableCard title="Qualification Distribution">
                {demographics.qualificationDistribution?.length > 0 && (
                  <PieChart
                    data={demographics.qualificationDistribution.map(d => ({
                      label: d._id,
                      value: d.count
                    }))}
                    xKey="label"
                    yKey="value"
                  />
                )}
              </TableCard>
            </div>
          </div>
        )}

        {/* Compliance Analytics */}
        {selectedMetric === 'compliance' && complianceMetrics && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">Incomplete Profiles</p>
                <p className="text-3xl font-bold text-red-600 mt-2">{complianceMetrics.incompleteProfiles}</p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Documents Expiring (30 days)</p>
                <p className="text-3xl font-bold text-yellow-600 mt-2">{complianceMetrics.expiringDocuments}</p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Compliance Score</p>
                <p className="text-3xl font-bold text-green-600 mt-2">{(complianceMetrics.complianceScore || 0).toFixed(1)}%</p>
              </TableCard>
            </div>

            {complianceMetrics.missingDocuments?.length > 0 && (
              <TableCard title="Most Common Missing Documents">
                <div className="space-y-2">
                  {complianceMetrics.missingDocuments.slice(0, 5).map((doc, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                      <span className="font-medium">{doc.documentType}</span>
                      <span className="text-sm bg-red-100 text-red-700 px-3 py-1 rounded">{doc.count} missing</span>
                    </div>
                  ))}
                </div>
              </TableCard>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default HRAnalyticsDashboard;
