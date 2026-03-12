import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { DashboardCard, StatsGrid } from '../../components/DashboardCard';
import { DataTable, TableCard } from '../../components/DataTable';
import { LineChart, BarChart, PieChart } from '../../components/Charts';
import api from '../../utils/api';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [workforceSummary, setWorkforceSummary] = useState(null);
  const [attritionMetrics, setAttritionMetrics] = useState(null);
  const [payrollSummary, setPayrollSummary] = useState(null);
  const [attendanceMetrics, setAttendanceMetrics] = useState(null);
  const [recentEmployees, setRecentEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [wf, att, pr, attend, emp] = await Promise.all([
          api.get('/analytics/hr/workforce-summary'),
          api.get('/analytics/hr/attrition-metrics'),
          api.get('/analytics/hr/payroll-analysis'),
          api.get('/analytics/hr/attendance-metrics'),
          api.get('/employees?limit=5&sort=-createdAt'),
        ]);

        setWorkforceSummary(wf.data);
        setAttritionMetrics(att.data);
        setPayrollSummary(pr.data);
        setAttendanceMetrics(attend.data);
        setRecentEmployees(emp.data);
        setError(null);
      } catch (err) {
        setError(err.message);
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const dashboardStats = [
    {
      title: 'Total Employees',
      value: workforceSummary?.totalEmployees || 0,
      subtitle: 'Active headcount',
      color: 'blue',
      trend: { direction: 'up', value: 5 },
    },
    {
      title: 'New Joiners',
      value: workforceSummary?.newJoiners || 0,
      subtitle: 'This month',
      color: 'green',
    },
    {
      title: 'On Probation',
      value: workforceSummary?.onProbation || 0,
      subtitle: 'Pending confirmation',
      color: 'yellow',
    },
    {
      title: 'Attrition Rate',
      value: `${(attritionMetrics?.attritionRate || 0).toFixed(2)}%`,
      subtitle: 'Last 12 months',
      color: 'red',
    },
  ];

  const deptDistribution = workforceSummary?.departmentDistribution?.map(d => ({
    label: d._id,
    value: d.count
  })) || [];

  const empColumns = [
    { header: 'Employee ID', accessor: 'employeeId' },
    { header: 'Name', accessor: 'personalDetails', render: (_, row) => row.personalDetails?.fullName },
    { header: 'Department', accessor: 'department', render: (_, row) => row.department?.name },
    { header: 'Designation', accessor: 'designation' },
    { header: 'Email', accessor: 'emailAddress' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.personalDetails?.fullName}
          </h1>
          <p className="text-gray-600 mt-2">Here's your organization's performance overview</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Key Stats */}
        <StatsGrid>
          {dashboardStats.map((stat, idx) => (
            <DashboardCard key={idx} {...stat} />
          ))}
        </StatsGrid>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          {/* Attrition Trend */}
          <TableCard title="Attrition Trend" subtitle="Last 12 months">
            {attritionMetrics?.monthlyTrend ? (
              <LineChart
                data={attritionMetrics.monthlyTrend}
                xKey="month"
                yKey="exitCount"
                color="#ef4444"
              />
            ) : (
              <div className="text-center py-8 text-gray-500">No data</div>
            )}
          </TableCard>

          {/* Department Distribution */}
          <TableCard title="Workforce by Department" subtitle="Headcount distribution">
            {deptDistribution.length > 0 ? (
              <BarChart
                data={deptDistribution}
                xKey="label"
                yKey="value"
                color="#2563eb"
              />
            ) : (
              <div className="text-center py-8 text-gray-500">No data</div>
            )}
          </TableCard>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          {/* Designation Distribution */}
          <TableCard title="Workforce by Designation" subtitle="Employee distribution">
            {workforceSummary?.designationDistribution?.length > 0 ? (
              <PieChart
                data={workforceSummary.designationDistribution.map(d => ({
                  label: d._id,
                  value: d.count
                }))}
                xKey="label"
                yKey="value"
              />
            ) : (
              <div className="text-center py-8 text-gray-500">No data</div>
            )}
          </TableCard>

          {/* Attendance Overview */}
          <TableCard title="Attendance Overview" subtitle="Current month">
            {attendanceMetrics?.departmentAttendance ? (
              <BarChart
                data={attendanceMetrics.departmentAttendance.map(d => ({
                  name: d.department,
                  value: parseFloat((d.attendancePercentage || 0).toFixed(2))
                }))}
                xKey="name"
                yKey="value"
                color="#10b981"
              />
            ) : (
              <div className="text-center py-8 text-gray-500">No data</div>
            )}
          </TableCard>
        </div>

        {/* Payroll Summary */}
        <TableCard title="Payroll Summary" subtitle="Current month" className="mt-8">
          {payrollSummary ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Total Gross Salary</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  ₹{(payrollSummary.totalGrossSalary / 100000).toFixed(2)}L
                </p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Total Net Salary</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  ₹{(payrollSummary.totalNetSalary / 100000).toFixed(2)}L
                </p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Total Deductions</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  ₹{((payrollSummary.totalGrossSalary - payrollSummary.totalNetSalary) / 100000).toFixed(2)}L
                </p>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Avg Salary</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  ₹{(payrollSummary.avgSalary / 1000).toFixed(0)}K
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">No data</div>
          )}
        </TableCard>

        {/* Recent Employees */}
        <TableCard title="Recently Joined Employees" subtitle="Last 5 employees" className="mt-8">
          <DataTable
            columns={empColumns}
            data={recentEmployees}
            loading={loading}
          />
        </TableCard>
      </div>
    </div>
  );
};

export default AdminDashboard;
